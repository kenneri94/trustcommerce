import mimetypes
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from urllib.parse import urlparse

import requests

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils.text import slugify

from store.models import Category, Product, ProductImage

DUMMYJSON_API = "https://dummyjson.com/products"


def generate_unique_slug(model, value, max_length, instance=None):
    """Generate a unique slug for a Category or Product."""
    base_slug = slugify(value)[:max_length].strip("-")

    if not base_slug:
        base_slug = "product"

    candidate = base_slug
    counter = 1

    while (
        model.objects.filter(slug=candidate)
        .exclude(pk=instance.pk if instance else None)
        .exists()
    ):
        suffix = f"-{counter}"
        candidate = f"{base_slug[:max_length - len(suffix)]}{suffix}"
        counter += 1

    return candidate


def download_product_image(image_url):
    """Download an image from an HTTPS URL."""
    parsed_url = urlparse(image_url)

    if parsed_url.scheme != "https":
        raise ValueError("Only HTTPS image URLs are allowed.")

    response = requests.get(image_url, timeout=20)
    response.raise_for_status()

    content_type = response.headers.get("Content-Type", "")

    if not content_type.startswith("image/"):
        raise ValueError("The downloaded file is not an image.")

    if len(response.content) > 8 * 1024 * 1024:
        raise ValueError("Image exceeds the 8 MB import limit.")

    extension = Path(parsed_url.path).suffix

    if not extension:
        extension = mimetypes.guess_extension(content_type.split(";")[0]) or ".jpg"

    filename = Path(parsed_url.path).name

    if not filename:
        filename = f"product-image{extension}"

    return filename, response.content


class Command(BaseCommand):
    help = "Import sample products and images from DummyJSON."

    def add_arguments(self, parser):
        parser.add_argument(
            "--limit",
            type=int,
            default=100,
            help="Number of products to import (maximum 100).",
        )

        parser.add_argument(
            "--update-existing-prices",
            action="store_true",
            help="Update prices of existing DummyJSON products.",
        )

    def convert_usd_to_kes(self, usd_price):
        exchange_rate = settings.DUMMYJSON_USD_TO_KES_RATE

        kes_price = Decimal(str(usd_price)) * exchange_rate

        return kes_price.quantize(
            Decimal("1"),
            rounding=ROUND_HALF_UP,
        )

    def handle(self, *args, **options):
        limit = options["limit"]

        if limit < 1 or limit > 100:
            raise CommandError("Limit must be between 1 and 100.")

        self.stdout.write("Connecting to DummyJSON...")

        try:
            response = requests.get(
                DUMMYJSON_API,
                params={"limit": limit},
                timeout=30,
            )
            response.raise_for_status()
            data = response.json()

        except requests.RequestException as exc:
            raise CommandError(f"Unable to retrieve DummyJSON products: {exc}")

        products = data.get("products", [])

        if not products:
            raise CommandError("No products were returned.")

        created_count = 0
        updated_count = 0
        skipped_count = 0
        image_count = 0

        for item in products:
            product_id = item["id"]
            name = item["title"]
            category_name = item["category"]

            sku = f"DUMMYJSON-{product_id}"

            with transaction.atomic():
                category_slug = generate_unique_slug(
                    Category,
                    category_name,
                    170,
                )

                category, _ = Category.objects.get_or_create(
                    name=category_name,
                    defaults={
                        "slug": category_slug,
                        "description": f"Sample category: {category_name}",
                    },
                )

                product, created = Product.objects.get_or_create(
                    sku=sku,
                    defaults={
                        "category": category,
                        "name": name,
                        "slug": generate_unique_slug(
                            Product,
                            name,
                            220,
                        ),
                        "brand": item.get("brand") or "",
                        "description": item.get("description", ""),
                        "price": self.convert_usd_to_kes(item["price"]),
                        "stock_quantity": item.get("stock", 0),
                        "is_active": True,
                    },
                )

                if created:
                    created_count += 1
                else:
                    skipped_count += 1

                    if options["update_existing_prices"]:
                        product.price = self.convert_usd_to_kes(item["price"])
                        product.save(update_fields=["price"])
                        updated_count += 1

                # Do not download the same images again.
                if product.images.exists():
                    continue

                image_urls = []

                thumbnail = item.get("thumbnail")

                if thumbnail:
                    image_urls.append(thumbnail)

                image_urls.extend(item.get("images", []))

                # Keep at most five unique images per product.
                image_urls = list(dict.fromkeys(image_urls))[:5]

                for image_url in image_urls:
                    try:
                        filename, image_content = download_product_image(image_url)

                        is_primary = not product.images.filter(is_primary=True).exists()

                        product_image = ProductImage(
                            product=product,
                            alt_text=name,
                            is_primary=is_primary,
                            sort_order=product.images.count(),
                        )

                        product_image.image.save(
                            filename,
                            ContentFile(image_content),
                            save=True,
                        )

                        image_count += 1

                    except (
                        requests.RequestException,
                        ValueError,
                    ) as exc:
                        self.stdout.write(
                            self.style.WARNING(f"Image skipped for {name}: {exc}")
                        )

        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS("DummyJSON import completed."))
        self.stdout.write(f"Products created: {created_count}")
        self.stdout.write(f"Products already existing: {skipped_count}")
        self.stdout.write(f"Existing prices updated: {updated_count}")
        self.stdout.write(f"Images downloaded: {image_count}")
