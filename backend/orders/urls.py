from django.urls import path

from .views import (
    CreateOrderView,
    MyOrdersView,
    OrderDetailView,
    AdminOrderListView,
    AdminOrderStatusUpdateView,
    InitiateMpesaPaymentView,
    MpesaCallbackView,
    CheckMpesaPaymentView,
    AdminDashboardAnalyticsView,
)

urlpatterns = [
    path("", CreateOrderView.as_view(), name="create_order"),
    path("my-orders/", MyOrdersView.as_view(), name="my_orders"),
    path(
        "<uuid:order_number>/pay/",
        InitiateMpesaPaymentView.as_view(),
        name="initiate-mpesa-payment",
    ),
    path("<uuid:order_number>/", OrderDetailView.as_view(), name="order_detail"),
    path(
        "admin/orders/",
        AdminOrderListView.as_view(),
        name="admin_orders",
    ),
    path(
        "admin/orders/<uuid:order_number>/status/",
        AdminOrderStatusUpdateView.as_view(),
        name="admin_order_status_update",
    ),
    path(
        "mpesa/callback/",
        MpesaCallbackView.as_view(),
        name="mpesa-callback",
    ),
    path(
        "<uuid:order_number>/payment-status/",
        CheckMpesaPaymentView.as_view(),
        name="check-mpesa-payment",
    ),
    path(
        "admin/analytics/",
        AdminDashboardAnalyticsView.as_view(),
        name="admin_analytics",
    ),
]
