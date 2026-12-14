from django.contrib import admin
from django.utils import timezone

from .models import Order, OrderItem, Payment

class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0

    readonly_fields = (
        "product",
        "product_name",
        "sku",
        "unit_price",
        "quantity",
        "line_total",
    )


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):

    list_display = (
        "order_number",
        "customer",
        "status",
        "payment_status",
        "total_amount",
        "created_at",
    )

    list_filter = (
        "status",
        "payment_status",
        "created_at",
    )

    search_fields = (
        "order_number",
        "customer__username",
        "customer__email",
        "phone_number",
    )

    readonly_fields = (
        "order_number",
        "customer",
        "subtotal",
        "delivery_fee",
        "total_amount",
        "created_at",
        "updated_at",
    )

    inlines = [OrderItemInline]

    actions = [
        "mark_confirmed",
        "mark_processing",
        "mark_shipped",
        "mark_delivered",
        "mark_cancelled",
    ]

    def get_readonly_fields(self, request, obj=None):
        readonly = list(super().get_readonly_fields(request, obj))

        # Only superusers can manually edit payment status.
        if not request.user.is_superuser:
            readonly.append("payment_status")

        return readonly

    def update_order_status(self, request, queryset, status):
        queryset.update(
            status=status,
            updated_at=timezone.now(),
        )

    @admin.action(description="Mark selected orders as Confirmed")
    def mark_confirmed(self, request, queryset):
        self.update_order_status(request, queryset, "confirmed")

    @admin.action(description="Mark selected orders as Processing")
    def mark_processing(self, request, queryset):
        self.update_order_status(request, queryset, "processing")

    @admin.action(description="Mark selected orders as Shipped")
    def mark_shipped(self, request, queryset):
        self.update_order_status(request, queryset, "shipped")

    @admin.action(description="Mark selected orders as Delivered")
    def mark_delivered(self, request, queryset):
        self.update_order_status(request, queryset, "delivered")

    @admin.action(description="Mark selected orders as Cancelled")
    def mark_cancelled(self, request, queryset):
        self.update_order_status(request, queryset, "cancelled")


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):

    list_display = (
        "order",
        "product_name",
        "quantity",
        "unit_price",
        "line_total",
    )

    readonly_fields = (
        "order",
        "product",
        "product_name",
        "sku",
        "unit_price",
        "quantity",
        "line_total",
    )


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):

    list_display = (
        "order",
        "phone_number",
        "amount",
        "status",
        "mpesa_receipt_number",
        "created_at",
    )

    list_filter = ("status", "created_at")

    search_fields = (
        "order__order_number",
        "phone_number",
        "mpesa_receipt_number",
        "checkout_request_id",
    )

    readonly_fields = (
        "order",
        "phone_number",
        "amount",
        "status",
        "merchant_request_id",
        "checkout_request_id",
        "mpesa_receipt_number",
        "result_description",
        "created_at",
        "updated_at",
    )
