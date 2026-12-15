import uuid

from django.conf import settings
from django.db import models


class Order(models.Model):

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("processing", "Processing"),
        ("shipped", "Shipped"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
    ]

    PAYMENT_STATUS_CHOICES = [
        ("pending", "Pending"),
        ("paid", "Paid"),
        ("failed", "Failed"),
    ]

    order_number = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="orders"
    )

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")

    payment_status = models.CharField(
        max_length=20, choices=PAYMENT_STATUS_CHOICES, default="pending"
    )

    # Delivery information
    full_name = models.CharField(max_length=150)
    phone_number = models.CharField(max_length=20)
    county = models.CharField(max_length=100)
    town = models.CharField(max_length=100)
    delivery_address = models.TextField()

    # Financial information
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)

    delivery_fee = models.DecimalField(max_digits=12, decimal_places=2)

    total_amount = models.DecimalField(max_digits=12, decimal_places=2)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return str(self.order_number)


class OrderItem(models.Model):

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")

    product = models.ForeignKey(
        "store.Product", on_delete=models.PROTECT, related_name="order_items"
    )

    product_name = models.CharField(max_length=200)
    sku = models.CharField(max_length=100)

    unit_price = models.DecimalField(max_digits=12, decimal_places=2)

    quantity = models.PositiveIntegerField()

    line_total = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.product_name} x {self.quantity}"


class Payment(models.Model):

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("successful", "Successful"),
        ("failed", "Failed"),
    ]

    INITIATION_STATUS_CHOICES = [
        ("initiating", "Initiating"),
        ("submitted", "Submitted"),
        ("rejected", "Rejected"),
        ("unknown", "Unknown"),
    ]

    initiation_status = models.CharField(
        max_length=20,
        choices=INITIATION_STATUS_CHOICES,
        default="initiating",
    )

    order = models.ForeignKey(
        Order,
        on_delete=models.PROTECT,
        related_name="payments",
    )

    phone_number = models.CharField(max_length=20)

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending",
    )

    merchant_request_id = models.CharField(
        max_length=100,
        blank=True,
    )

    checkout_request_id = models.CharField(
        max_length=100,
        unique=True,
        null=True,
        blank=True,
    )

    mpesa_receipt_number = models.CharField(
        max_length=50,
        unique=True,
        null=True,
        blank=True,
    )

    result_description = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Payment for {self.order.order_number}"
