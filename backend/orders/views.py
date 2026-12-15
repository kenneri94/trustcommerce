import logging

import requests
from datetime import timedelta
from decimal import Decimal, InvalidOperation
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from django.db.models import Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from django.db import transaction


from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser
from rest_framework.permissions import AllowAny
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import Order, OrderItem, Payment
from .services.mpesa import initiate_stk_push, query_stk_push
from store.models import Product
from .serializers import (
    OrderCreateSerializer,
    OrderSerializer,
    AdminOrderStatusUpdateSerializer,
)

logger = logging.getLogger(__name__)


class CreateOrderView(generics.CreateAPIView):
    serializer_class = OrderCreateSerializer
    permission_classes = [IsAuthenticated]


class MyOrdersView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(customer=self.request.user).prefetch_related(
            "items"
        )


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    lookup_field = "order_number"
    lookup_url_kwarg = "order_number"

    def get_queryset(self):
        return Order.objects.filter(customer=self.request.user).prefetch_related(
            "items"
        )


class AdminOrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAdminUser]

    queryset = Order.objects.all().prefetch_related("items").order_by("-created_at")


class AdminOrderStatusUpdateView(generics.UpdateAPIView):
    serializer_class = AdminOrderStatusUpdateSerializer
    permission_classes = [IsAdminUser]

    queryset = Order.objects.all()
    lookup_field = "order_number"
    lookup_url_kwarg = "order_number"


class AdminDashboardAnalyticsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        User = get_user_model()

        today = timezone.localdate()
        start_date = today - timedelta(days=6)

        paid_orders = Order.objects.filter(payment_status="paid").exclude(
            status="cancelled"
        )

        total_revenue = paid_orders.aggregate(total=Sum("total_amount"))[
            "total"
        ] or Decimal("0.00")

        total_orders = Order.objects.count()

        total_customers = User.objects.filter(
            is_staff=False,
            is_superuser=False,
        ).count()

        low_stock_products = Product.objects.filter(
            is_active=True,
            stock_quantity__lte=5,
        ).count()

        daily_sales = (
            paid_orders.filter(created_at__date__gte=start_date)
            .annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(revenue=Sum("total_amount"))
            .order_by("day")
        )

        sales_map = {item["day"]: item["revenue"] for item in daily_sales}

        sales_last_7_days = []

        for day_offset in range(7):
            current_day = start_date + timedelta(days=day_offset)

            sales_last_7_days.append(
                {
                    "date": current_day.isoformat(),
                    "revenue": str(sales_map.get(current_day, Decimal("0.00"))),
                }
            )

        best_selling_products = (
            OrderItem.objects.filter(
                order__payment_status="paid",
            )
            .exclude(order__status="cancelled")
            .values("product_name")
            .annotate(
                units_sold=Sum("quantity"),
                revenue=Sum("line_total"),
            )
            .order_by("-units_sold")[:5]
        )

        return Response(
            {
                "total_revenue": str(total_revenue),
                "total_orders": total_orders,
                "total_customers": total_customers,
                "low_stock_products": low_stock_products,
                "sales_last_7_days": sales_last_7_days,
                "best_selling_products": list(best_selling_products),
            }
        )


class InitiateMpesaPaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, order_number):
        order = get_object_or_404(
            Order,
            order_number=order_number,
            customer=request.user,
        )

        if order.payment_status == "paid":
            return Response(
                {"detail": "This order has already been paid."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if order.payment_status not in ["pending", "failed"]:
            return Response(
                {"detail": "This order cannot currently be paid."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Prevent another attempt while a previous payment is unresolved.
        if Payment.objects.filter(
            order=order,
            status="pending",
        ).exists():
            return Response(
                {"detail": ("A payment request is already pending " "or unresolved.")},
                status=status.HTTP_409_CONFLICT,
            )

        if order.total_amount != order.total_amount.to_integral_value():
            return Response(
                {"detail": "Order total must be a whole KES amount."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        phone = order.phone_number.strip()

        if phone.startswith("0") and len(phone) == 10:
            phone = "254" + phone[1:]
        elif phone.startswith("+254"):
            phone = phone[1:]

        payment = Payment.objects.create(
            order=order,
            phone_number=phone,
            amount=order.total_amount,
            status="pending",
            initiation_status="initiating",
        )

        try:
            mpesa_response = initiate_stk_push(
                phone_number=phone,
                amount=int(order.total_amount),
                account_reference=str(order.order_number),
                transaction_desc="TrustCommerce",
            )

            response_code = mpesa_response.get("ResponseCode")

            # No response code means the outcome is uncertain.
            if response_code is None:
                payment.initiation_status = "unknown"
                payment.result_description = (
                    "Daraja returned an incomplete response. "
                    "Payment outcome requires reconciliation."
                )
                payment.save()

                return Response(
                    {
                        "detail": (
                            "Payment outcome could not be confirmed. "
                            "Check its status before retrying."
                        )
                    },
                    status=status.HTTP_502_BAD_GATEWAY,
                )

            # Daraja explicitly rejected the request.
            if str(response_code) != "0":
                payment.status = "failed"
                payment.initiation_status = "rejected"
                payment.result_description = mpesa_response.get(
                    "ResponseDescription",
                    "Daraja rejected the payment request.",
                )
                payment.save()

                return Response(
                    {"detail": "Daraja did not accept the payment request."},
                    status=status.HTTP_502_BAD_GATEWAY,
                )

            merchant_id = mpesa_response.get("MerchantRequestID")
            checkout_id = mpesa_response.get("CheckoutRequestID")

            # An accepted response must contain both references.
            if not merchant_id or not checkout_id:
                payment.initiation_status = "unknown"
                payment.result_description = (
                    "Daraja response was incomplete. "
                    "Payment outcome requires reconciliation."
                )
                payment.save()

                return Response(
                    {
                        "detail": (
                            "Payment outcome could not be confirmed. "
                            "Check its status before retrying."
                        )
                    },
                    status=status.HTTP_502_BAD_GATEWAY,
                )

            payment.merchant_request_id = merchant_id
            payment.checkout_request_id = checkout_id
            payment.initiation_status = "submitted"
            payment.result_description = mpesa_response.get(
                "ResponseDescription",
                "",
            )
            payment.save()

            return Response(
                {
                    "message": "STK Push request accepted.",
                    "payment_id": payment.id,
                    "checkout_request_id": payment.checkout_request_id,
                    "status": payment.status,
                    "initiation_status": payment.initiation_status,
                },
                status=status.HTTP_200_OK,
            )

        except Exception:
            logger.exception("M-Pesa STK Push initiation failed.")

            # An exception does not prove that Daraja rejected the request.
            payment.initiation_status = "unknown"
            payment.result_description = (
                "Could not confirm the STK Push response. "
                "Payment outcome requires reconciliation before retrying."
            )
            payment.save()

            return Response(
                {
                    "detail": (
                        "Payment outcome is unknown. "
                        "Check its status before retrying."
                    ),
                    "status": payment.status,
                    "initiation_status": payment.initiation_status,
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )


class MpesaCallbackView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):

        # 1. Extract callback information.
        try:
            callback = request.data["Body"]["stkCallback"]

            checkout_id = callback["CheckoutRequestID"]
            merchant_id = callback.get("MerchantRequestID")
            callback_code = int(callback["ResultCode"])
            description = callback.get("ResultDesc", "")

        except (KeyError, TypeError, ValueError):
            return Response(
                {"detail": "Invalid callback payload."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # 2. Find the corresponding payment.
        payment = Payment.objects.filter(checkout_request_id=checkout_id).first()

        if payment is None:
            logger.warning("Received callback for an unknown checkout reference.")

            return Response(
                {
                    "ResultCode": 0,
                    "ResultDesc": "Unknown payment reference.",
                },
                status=status.HTTP_200_OK,
            )

        # 3. Check whether payment was already processed.
        if payment.status == "successful":
            return Response(
                {
                    "ResultCode": 0,
                    "ResultDesc": "Already processed.",
                },
                status=status.HTTP_200_OK,
            )

        # 4. Validate merchant request ID.
        if (
            merchant_id
            and payment.merchant_request_id
            and merchant_id != payment.merchant_request_id
        ):
            return Response(
                {"detail": "Merchant request ID mismatch."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # 5. Verify the callback with Daraja.
        try:
            verification = query_stk_push(checkout_id)

        except requests.RequestException:
            logger.warning("Payment verification temporarily unavailable.")

            return Response(
                {
                    "ResultCode": 0,
                    "ResultDesc": "Payment verification is pending.",
                },
                status=status.HTTP_200_OK,
            )

        if verification.get("CheckoutRequestID") != checkout_id:
            return Response(
                {"detail": "Checkout reference mismatch."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        verified_code = verification.get("ResultCode")

        if verified_code is None:
            return Response(
                {
                    "ResultCode": 0,
                    "ResultDesc": "Verification is pending.",
                },
                status=status.HTTP_200_OK,
            )

        try:
            verified_code = int(verified_code)

        except (TypeError, ValueError):
            return Response(
                {"detail": "Invalid verification response."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        # 6. Ensure callback and verification results match.
        if verified_code != callback_code:
            logger.warning("Callback and verification results do not match.")

            return Response(
                {
                    "ResultCode": 0,
                    "ResultDesc": "Payment results do not match.",
                },
                status=status.HTTP_200_OK,
            )

        # 7. Process payment atomically.
        with transaction.atomic():

            payment = (
                Payment.objects.select_for_update()
                .select_related("order")
                .get(pk=payment.pk)
            )

            if payment.status == "successful":
                return Response(
                    {
                        "ResultCode": 0,
                        "ResultDesc": "Already processed.",
                    },
                    status=status.HTTP_200_OK,
                )

            payment.result_description = description

            # A matching checkout callback confirms submission.
            payment.initiation_status = "submitted"

            # Recover merchant reference if it was not saved earlier.
            if merchant_id and not payment.merchant_request_id:
                payment.merchant_request_id = merchant_id

            # 8. Handle successful payment.
            if verified_code == 0:

                try:
                    items = callback["CallbackMetadata"]["Item"]

                    metadata = {item["Name"]: item.get("Value") for item in items}

                    receipt = metadata["MpesaReceiptNumber"]
                    received_amount = Decimal(str(metadata["Amount"]))
                    received_phone = str(metadata["PhoneNumber"])

                except (
                    KeyError,
                    TypeError,
                    InvalidOperation,
                    ValueError,
                ):
                    return Response(
                        {"detail": "Incomplete payment metadata."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                # Verify transaction details.
                if (
                    received_amount != payment.amount
                    or received_phone != payment.phone_number
                    or not receipt
                ):
                    return Response(
                        {"detail": "Payment details did not match."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                payment.status = "successful"
                payment.mpesa_receipt_number = str(receipt)

                payment.order.payment_status = "paid"

                payment.order.save(update_fields=["payment_status", "updated_at"])

            # 9. Handle unsuccessful payment.
            else:
                payment.status = "failed"

            # 10. Save payment changes.
            payment.save(
                update_fields=[
                    "status",
                    "initiation_status",
                    "merchant_request_id",
                    "result_description",
                    "mpesa_receipt_number",
                    "updated_at",
                ]
            )

        # 11. Acknowledge callback.
        return Response(
            {
                "ResultCode": 0,
                "ResultDesc": "Callback processed.",
            },
            status=status.HTTP_200_OK,
        )


class CheckMpesaPaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, order_number):
        order = get_object_or_404(
            Order,
            order_number=order_number,
            customer=request.user,
        )

        payment = Payment.objects.filter(order=order).order_by("-created_at").first()

        if payment is None:
            return Response(
                {"detail": "No payment record found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if payment.status == "successful":
            return Response(
                {
                    "order_number": str(order.order_number),
                    "payment_status": order.payment_status,
                    "status": payment.status,
                }
            )

        if not payment.checkout_request_id:
            return Response(
                {
                    "order_number": str(order.order_number),
                    "payment_status": order.payment_status,
                    "status": payment.status,
                    "initiation_status": payment.initiation_status,
                    "message": (
                        "Payment outcome is awaiting reconciliation. "
                        "Do not submit another payment request."
                    ),
                },
                status=status.HTTP_200_OK,
            )

        try:
            result = query_stk_push(payment.checkout_request_id)
            print("DARAJA QUERY RESPONSE:", result)

        except requests.RequestException:
            return Response(
                {"detail": "Unable to verify payment at this time."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        if result.get("CheckoutRequestID") != payment.checkout_request_id:
            return Response(
                {"detail": "Payment reference mismatch."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        result_code = result.get("ResultCode")

        if result_code is None:
            return Response(
                {
                    "order_number": str(order.order_number),
                    "payment_status": order.payment_status,
                    "status": payment.status,
                    "initiation_status": payment.initiation_status,
                    "message": "Payment is still being confirmed.",
                }
            )

        try:
            result_code = int(result_code)
        except (TypeError, ValueError):
            return Response(
                {"detail": "Invalid payment verification response."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

            # Do not interpret an unexpected result code as payment failure.
        if result_code != 0 and result_code not in {
            1032,
            1037,
        }:
            return Response(
                {
                    "order_number": str(order.order_number),
                    "payment_status": order.payment_status,
                    "status": payment.status,
                    "initiation_status": payment.initiation_status,
                    "message": ("Payment result requires further verification."),
                },
                status=status.HTTP_200_OK,
            )

        with transaction.atomic():
            payment = (
                Payment.objects.select_for_update()
                .select_related("order")
                .get(pk=payment.pk)
            )

            if payment.status != "successful":
                if result_code == 0:
                    payment.status = "successful"
                    payment.order.payment_status = "paid"
                else:
                    payment.status = "failed"
                    payment.order.payment_status = "failed"

                payment.result_description = result.get(
                    "ResultDesc",
                    payment.result_description,
                )

                payment.order.save(update_fields=["payment_status"])
                payment.save()

        return Response(
            {
                "order_number": str(order.order_number),
                "payment_status": payment.order.payment_status,
                "status": payment.status,
                "message": payment.result_description,
            }
        )
