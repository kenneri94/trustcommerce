from requests.exceptions import ReadTimeout
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .models import Order, Payment

User = get_user_model()


class MpesaCallbackTests(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.user = User.objects.create_user(
            username="paymenttester",
            password="TestPassword123!",
        )

        self.order = Order.objects.create(
            customer=self.user,
            full_name="Test Customer",
            phone_number="254712345678",
            county="Nairobi",
            town="Nairobi",
            delivery_address="Test Address",
            subtotal=Decimal("1000.00"),
            delivery_fee=Decimal("0.00"),
            total_amount=Decimal("1000.00"),
        )

        self.payment = Payment.objects.create(
            order=self.order,
            phone_number="254712345678",
            amount=Decimal("1000.00"),
            status="pending",
            merchant_request_id="merchant-test-001",
            checkout_request_id="checkout-test-001",
        )

        self.callback_url = reverse("mpesa-callback")

    def successful_callback(self):
        return {
            "Body": {
                "stkCallback": {
                    "MerchantRequestID": "merchant-test-001",
                    "CheckoutRequestID": "checkout-test-001",
                    "ResultCode": 0,
                    "ResultDesc": ("The service request is processed successfully."),
                    "CallbackMetadata": {
                        "Item": [
                            {"Name": "Amount", "Value": 1000},
                            {
                                "Name": "MpesaReceiptNumber",
                                "Value": "TEST123456",
                            },
                            {
                                "Name": "PhoneNumber",
                                "Value": 254712345678,
                            },
                        ]
                    },
                }
            }
        }

    @patch("orders.views.query_stk_push")
    def test_successful_callback_marks_order_paid(self, mock_query):
        mock_query.return_value = {
            "CheckoutRequestID": "checkout-test-001",
            "ResultCode": "0",
        }

        response = self.client.post(
            self.callback_url,
            self.successful_callback(),
            format="json",
        )

        self.payment.refresh_from_db()
        self.order.refresh_from_db()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.payment.status, "successful")
        self.assertEqual(
            self.payment.mpesa_receipt_number,
            "TEST123456",
        )
        self.assertEqual(self.order.payment_status, "paid")

        mock_query.assert_called_once_with("checkout-test-001")

    @patch("orders.views.query_stk_push")
    def test_failed_callback_does_not_mark_order_paid(self, mock_query):
        mock_query.return_value = {
            "CheckoutRequestID": "checkout-test-001",
            "ResultCode": "1032",
        }

        payload = {
            "Body": {
                "stkCallback": {
                    "MerchantRequestID": "merchant-test-001",
                    "CheckoutRequestID": "checkout-test-001",
                    "ResultCode": 1032,
                    "ResultDesc": "Request cancelled by user.",
                }
            }
        }

        response = self.client.post(
            self.callback_url,
            payload,
            format="json",
        )

        self.payment.refresh_from_db()
        self.order.refresh_from_db()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.payment.status, "failed")
        self.assertEqual(self.order.payment_status, "pending")

    @patch("orders.views.query_stk_push")
    def test_duplicate_successful_callback_is_not_processed_twice(
        self,
        mock_query,
    ):
        mock_query.return_value = {
            "CheckoutRequestID": "checkout-test-001",
            "ResultCode": "0",
        }

        payload = self.successful_callback()

        first_response = self.client.post(
            self.callback_url,
            payload,
            format="json",
        )

        second_response = self.client.post(
            self.callback_url,
            payload,
            format="json",
        )

        self.payment.refresh_from_db()

        self.assertEqual(first_response.status_code, 200)
        self.assertEqual(second_response.status_code, 200)
        self.assertEqual(self.payment.status, "successful")

        mock_query.assert_called_once_with("checkout-test-001")


class MpesaPaymentStatusTests(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.user = User.objects.create_user(
            username="statuscustomer",
            password="TestPassword123!",
        )

        self.other_user = User.objects.create_user(
            username="anothercustomer",
            password="TestPassword123!",
        )

        self.order = Order.objects.create(
            customer=self.user,
            full_name="Test Customer",
            phone_number="254712345678",
            county="Nairobi",
            town="Nairobi",
            delivery_address="Test Address",
            subtotal=Decimal("1000.00"),
            delivery_fee=Decimal("0.00"),
            total_amount=Decimal("1000.00"),
        )

        self.payment = Payment.objects.create(
            order=self.order,
            phone_number="254712345678",
            amount=Decimal("1000.00"),
            status="pending",
            merchant_request_id="merchant-test-001",
            checkout_request_id="checkout-test-001",
        )

        self.status_url = reverse(
            "check-mpesa-payment",
            kwargs={"order_number": self.order.order_number},
        )

        self.client.force_authenticate(user=self.user)

    @patch("orders.views.query_stk_push")
    def test_customer_can_check_payment_status(self, mock_query):
        mock_query.return_value = {
            "CheckoutRequestID": "checkout-test-001",
        }

        response = self.client.get(self.status_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "pending")
        self.assertEqual(
            response.data["payment_status"],
            "pending",
        )

        mock_query.assert_called_once_with("checkout-test-001")

        response = self.client.get(self.status_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "pending")

    def test_another_customer_cannot_check_payment_status(self):
        self.client.force_authenticate(user=self.other_user)

        response = self.client.get(self.status_url)

        self.assertEqual(response.status_code, 404)

    @patch("orders.views.query_stk_push")
    def test_pending_daraja_response_keeps_payment_pending(self, mock_query):
        mock_query.return_value = {
            "CheckoutRequestID": "checkout-test-001",
        }

        response = self.client.get(self.status_url)

        self.payment.refresh_from_db()
        self.order.refresh_from_db()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.payment.status, "pending")
        self.assertEqual(self.order.payment_status, "pending")

    @patch("orders.views.query_stk_push")
    def test_successful_daraja_response_marks_order_paid(self, mock_query):
        mock_query.return_value = {
            "CheckoutRequestID": "checkout-test-001",
            "ResultCode": "0",
            "ResultDesc": "The transaction was successful.",
        }

        response = self.client.get(self.status_url)

        self.payment.refresh_from_db()
        self.order.refresh_from_db()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.payment.status, "successful")
        self.assertEqual(self.order.payment_status, "paid")

    @patch("orders.views.query_stk_push")
    def test_failed_daraja_response_marks_payment_failed(self, mock_query):
        mock_query.return_value = {
            "CheckoutRequestID": "checkout-test-001",
            "ResultCode": "1032",
            "ResultDesc": "Request cancelled by user.",
        }

        response = self.client.get(self.status_url)

        self.payment.refresh_from_db()
        self.order.refresh_from_db()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.payment.status, "failed")
        self.assertEqual(self.order.payment_status, "failed")

    @patch("orders.views.query_stk_push")
    def test_mismatched_checkout_reference_is_rejected(self, mock_query):
        mock_query.return_value = {
            "CheckoutRequestID": "different-checkout-reference",
            "ResultCode": "0",
        }

        response = self.client.get(self.status_url)

        self.payment.refresh_from_db()
        self.order.refresh_from_db()

        self.assertEqual(response.status_code, 502)
        self.assertEqual(self.payment.status, "pending")
        self.assertEqual(self.order.payment_status, "pending")


class MpesaPaymentInitiationTests(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.user = User.objects.create_user(
            username="initiationcustomer",
            password="TestPassword123!",
        )

        self.other_user = User.objects.create_user(
            username="otherinitiationcustomer",
            password="TestPassword123!",
        )

        self.order = Order.objects.create(
            customer=self.user,
            full_name="Test Customer",
            phone_number="0712345678",
            county="Nairobi",
            town="Nairobi",
            delivery_address="Test Address",
            subtotal=Decimal("1000.00"),
            delivery_fee=Decimal("0.00"),
            total_amount=Decimal("1000.00"),
        )

        self.payment_url = reverse(
            "initiate-mpesa-payment",
            kwargs={"order_number": self.order.order_number},
        )

        self.client.force_authenticate(user=self.user)

    @patch("orders.views.initiate_stk_push")
    def test_customer_can_initiate_payment(self, mock_stk):
        mock_stk.return_value = {
            "ResponseCode": "0",
            "ResponseDescription": "Success",
            "MerchantRequestID": "merchant-test-001",
            "CheckoutRequestID": "checkout-test-001",
        }

        response = self.client.post(self.payment_url)

        payment = Payment.objects.get(order=self.order)

        self.assertEqual(payment.initiation_status, "submitted")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(payment.status, "pending")
        self.assertEqual(payment.phone_number, "254712345678")
        self.assertEqual(payment.amount, Decimal("1000.00"))
        self.assertEqual(
            payment.checkout_request_id,
            "checkout-test-001",
        )

        mock_stk.assert_called_once_with(
            phone_number="254712345678",
            amount=1000,
            account_reference=str(self.order.order_number),
            transaction_desc="TrustCommerce",
        )

    @patch("orders.views.initiate_stk_push")
    def test_another_customer_cannot_initiate_payment(self, mock_stk):
        self.client.force_authenticate(user=self.other_user)

        response = self.client.post(self.payment_url)

        self.assertEqual(response.status_code, 404)
        mock_stk.assert_not_called()

    @patch("orders.views.initiate_stk_push")
    def test_paid_order_cannot_be_paid_again(self, mock_stk):
        self.order.payment_status = "paid"
        self.order.save(update_fields=["payment_status"])

        response = self.client.post(self.payment_url)

        self.assertEqual(response.status_code, 400)
        mock_stk.assert_not_called()

    @patch("orders.views.initiate_stk_push")
    def test_duplicate_pending_payment_is_prevented(self, mock_stk):
        Payment.objects.create(
            order=self.order,
            phone_number="254712345678",
            amount=Decimal("1000.00"),
            status="pending",
        )

        response = self.client.post(self.payment_url)

        self.assertEqual(response.status_code, 409)
        mock_stk.assert_not_called()

    @patch("orders.views.initiate_stk_push")
    def test_fractional_amount_is_rejected(self, mock_stk):
        self.order.total_amount = Decimal("1000.50")
        self.order.save(update_fields=["total_amount"])

        response = self.client.post(self.payment_url)

        self.assertEqual(response.status_code, 400)
        mock_stk.assert_not_called()
        self.assertFalse(Payment.objects.filter(order=self.order).exists())

    @patch("orders.views.initiate_stk_push")
    def test_daraja_rejection_marks_payment_failed(self, mock_stk):
        mock_stk.return_value = {
            "ResponseCode": "1",
            "ResponseDescription": "Request rejected.",
            "MerchantRequestID": "merchant-test-002",
            "CheckoutRequestID": "checkout-test-002",
        }

        response = self.client.post(self.payment_url)

        payment = Payment.objects.get(order=self.order)

        self.assertEqual(payment.initiation_status, "rejected")
        self.assertEqual(response.status_code, 502)
        self.assertEqual(payment.status, "failed")

    @patch("orders.views.initiate_stk_push")
    def test_customer_can_retry_after_failed_payment(self, mock_stk):
        self.order.payment_status = "failed"
        self.order.save(update_fields=["payment_status"])

        previous_payment = Payment.objects.create(
            order=self.order,
            phone_number="254712345678",
            amount=Decimal("1000.00"),
            status="failed",
            checkout_request_id="checkout-failed-001",
        )

        mock_stk.return_value = {
            "ResponseCode": "0",
            "ResponseDescription": "Success",
            "MerchantRequestID": "merchant-retry-001",
            "CheckoutRequestID": "checkout-retry-001",
        }

        response = self.client.post(self.payment_url)

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            Payment.objects.filter(order=self.order).count(),
            2,
        )

        previous_payment.refresh_from_db()

        self.assertEqual(previous_payment.status, "failed")

        new_payment = Payment.objects.get(checkout_request_id="checkout-retry-001")

        self.assertEqual(new_payment.status, "pending")
        self.assertEqual(new_payment.initiation_status, "submitted")
        mock_stk.assert_called_once()

    @patch("orders.views.initiate_stk_push")
    def test_failed_order_with_pending_payment_cannot_retry(self, mock_stk):
        self.order.payment_status = "failed"
        self.order.save(update_fields=["payment_status"])

        Payment.objects.create(
            order=self.order,
            phone_number="254712345678",
            amount=Decimal("1000.00"),
            status="pending",
            checkout_request_id="checkout-pending-001",
        )

        response = self.client.post(self.payment_url)

        self.assertEqual(response.status_code, 409)
        mock_stk.assert_not_called()

    @patch("orders.views.initiate_stk_push")
    def test_timeout_marks_initiation_as_unknown(self, mock_stk):
        mock_stk.side_effect = ReadTimeout("Sandbox did not respond in time.")

        response = self.client.post(self.payment_url)

        payment = Payment.objects.get(order=self.order)

        self.assertEqual(response.status_code, 502)
        self.assertEqual(payment.status, "pending")
        self.assertEqual(payment.initiation_status, "unknown")

        second_response = self.client.post(self.payment_url)

        self.assertEqual(second_response.status_code, 409)
        self.assertEqual(mock_stk.call_count, 1)
