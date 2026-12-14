from decimal import Decimal

from django.conf import settings
from django.db import transaction
from rest_framework import serializers

from store.models import Product
from .models import Order, OrderItem


class OrderItemInputSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.ModelSerializer):

    items = OrderItemInputSerializer(many=True)

    class Meta:
        model = Order
        fields = [
            "full_name",
            "phone_number",
            "county",
            "town",
            "delivery_address",
            "items",
        ]

    def validate_items(self, items):
        product_ids = [item["product_id"] for item in items]

        if not product_ids:
            raise serializers.ValidationError(
                "Your order must contain at least one product."
            )

        if len(product_ids) != len(set(product_ids)):
            raise serializers.ValidationError(
                "A product should appear only once in the order."
            )

        return items

    @transaction.atomic
    def create(self, validated_data):

        items_data = validated_data.pop("items")
        product_ids = [item["product_id"] for item in items_data]

        products = Product.objects.select_for_update().filter(
            id__in=product_ids, is_active=True
        )

        product_map = {product.id: product for product in products}

        if len(product_map) != len(product_ids):
            raise serializers.ValidationError("One or more products are unavailable.")

        subtotal = Decimal("0.00")

        for item in items_data:
            product = product_map[item["product_id"]]
            quantity = item["quantity"]

            if product.stock_quantity < quantity:
                raise serializers.ValidationError(
                    f"Insufficient stock for {product.name}."
                )

            subtotal += product.price * quantity

        delivery_fee = Decimal(str(settings.ORDER_DELIVERY_FEE_KES))

        total_amount = subtotal + delivery_fee

        order = Order.objects.create(
            customer=self.context["request"].user,
            subtotal=subtotal,
            delivery_fee=delivery_fee,
            total_amount=total_amount,
            **validated_data,
        )

        order_items = []

        for item in items_data:
            product = product_map[item["product_id"]]
            quantity = item["quantity"]

            order_items.append(
                OrderItem(
                    order=order,
                    product=product,
                    product_name=product.name,
                    sku=product.sku,
                    unit_price=product.price,
                    quantity=quantity,
                    line_total=product.price * quantity,
                )
            )

            product.stock_quantity -= quantity
            product.save(update_fields=["stock_quantity"])

        OrderItem.objects.bulk_create(order_items)

        return order

    def to_representation(self, instance):
        return OrderSerializer(instance, context=self.context).data


class OrderItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "product_name",
            "sku",
            "unit_price",
            "quantity",
            "line_total",
        ]


class OrderSerializer(serializers.ModelSerializer):

    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "status",
            "payment_status",
            "full_name",
            "phone_number",
            "county",
            "town",
            "delivery_address",
            "subtotal",
            "delivery_fee",
            "total_amount",
            "items",
            "created_at",
        ]


class AdminOrderStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ["status"]
