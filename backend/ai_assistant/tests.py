from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase

from store.models import Category, Product
from orders.models import Order, OrderItem, Payment

from .services import assess_order_risk

User = get_user_model()


class OrderRiskAssessmentTests(TestCase):

    def setUp(self):

        self.customer = User.objects.create_user(
            username="testcustomer",
            email="test@example.com",
            password="test-password",
        )

        self.category = Category.objects.create(
            name="Test Category",
            slug="test-category",
        )

        self.product = Product.objects.create(
            category=self.category,
            name="Test Product",
            slug="test-product",
            sku="TEST-001",
            price=Decimal("10.00"),
            stock_quantity=100,
        )

    def create_order(
        self,
        subtotal=Decimal("100.00"),
        delivery_fee=Decimal("0.00"),
        total_amount=None,
        quantity=1,
        unit_price=Decimal("100.00"),
        line_total=None,
        failed_payments=0,
    ):
        if line_total is None:
            line_total = unit_price * quantity

        if total_amount is None:
            total_amount = subtotal + delivery_fee

        order = Order.objects.create(
            customer=self.customer,
            full_name="Test Customer",
            phone_number="0700000000",
            county="Nairobi",
            town="Nairobi",
            delivery_address="Test Address",
            subtotal=subtotal,
            delivery_fee=delivery_fee,
            total_amount=total_amount,
        )

        OrderItem.objects.create(
            order=order,
            product=self.product,
            product_name=self.product.name,
            sku=self.product.sku,
            unit_price=unit_price,
            quantity=quantity,
            line_total=line_total,
        )

        for _ in range(failed_payments):
            Payment.objects.create(
                order=order,
                phone_number="0700000000",
                amount=total_amount,
                status="failed",
            )

        return order

    def test_normal_order_has_low_risk(self):
        order = self.create_order()

        result = assess_order_risk(order)

        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "low")
        self.assertEqual(result["reasons"], [])

    def test_high_value_order_increases_risk_score(self):
        order = self.create_order(
            subtotal=Decimal("100000.00"),
            total_amount=Decimal("100000.00"),
            unit_price=Decimal("100000.00"),
        )

        result = assess_order_risk(order)

        self.assertEqual(result["risk_score"], 25)
        self.assertEqual(result["risk_level"], "medium")

    def test_large_quantity_increases_risk_score(self):
        order = self.create_order(
            subtotal=Decimal("110.00"),
            total_amount=Decimal("110.00"),
            quantity=11,
            unit_price=Decimal("10.00"),
        )

        result = assess_order_risk(order)

        self.assertEqual(result["risk_score"], 20)
        self.assertEqual(result["risk_level"], "low")
        self.assertTrue(
            any("large number of items" in reason for reason in result["reasons"])
        )

    def test_repeated_failed_payments_increase_risk_score(self):
        order = self.create_order(failed_payments=3)

        result = assess_order_risk(order)

        self.assertEqual(result["risk_score"], 35)
        self.assertEqual(result["risk_level"], "medium")

    def test_incorrect_subtotal_increases_risk_score(self):
        order = self.create_order(
            subtotal=Decimal("100.00"),
            total_amount=Decimal("100.00"),
            line_total=Decimal("90.00"),
            unit_price=Decimal("90.00"),
        )

        result = assess_order_risk(order)

        self.assertEqual(result["risk_score"], 30)
        self.assertEqual(result["risk_level"], "medium")

    def test_incorrect_total_increases_risk_score(self):
        order = self.create_order(
            subtotal=Decimal("100.00"),
            delivery_fee=Decimal("0.00"),
            total_amount=Decimal("110.00"),
        )

        result = assess_order_risk(order)

        self.assertEqual(result["risk_score"], 30)
        self.assertEqual(result["risk_level"], "medium")

    def test_high_risk_classification(self):
        order = self.create_order(
            subtotal=Decimal("100000.00"),
            total_amount=Decimal("100000.00"),
            unit_price=Decimal("100000.00"),
            failed_payments=3,
        )

        result = assess_order_risk(order)

        self.assertEqual(result["risk_score"], 60)
        self.assertEqual(result["risk_level"], "high")

    def test_risk_score_never_exceeds_100(self):
        order = self.create_order(
            subtotal=Decimal("99999.00"),
            total_amount=Decimal("100000.00"),
            quantity=11,
            unit_price=Decimal("9000.00"),
            line_total=Decimal("99000.00"),
            failed_payments=3,
        )

        result = assess_order_risk(order)

        self.assertEqual(result["risk_score"], 100)
        self.assertEqual(result["risk_level"], "high")

    def test_assessment_contains_recommendation(self):
        order = self.create_order()

        result = assess_order_risk(order)

        self.assertIn("recommendation", result)
        self.assertTrue(result["recommendation"])
