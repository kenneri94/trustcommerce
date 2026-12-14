from decimal import Decimal

HIGH_ORDER_VALUE = Decimal("100000.00")
HIGH_ITEM_QUANTITY = 10
REPEATED_FAILED_PAYMENTS = 3


def assess_order_risk(order):
    """
    Assess an order using transparent, locally calculated rules.

    Returns a risk score, risk level, reasons and recommendation.
    This assessment does not prove fraud.
    """

    score = 0
    reasons = []

    if order.total_amount >= HIGH_ORDER_VALUE:
        score += 25
        reasons.append("Order value exceeds the initial high-value review threshold.")

    total_quantity = sum(item.quantity for item in order.items.all())

    if total_quantity > HIGH_ITEM_QUANTITY:
        score += 20
        reasons.append("Order contains an unusually large number of items.")

    failed_payments = order.payments.filter(status="failed").count()

    if failed_payments >= REPEATED_FAILED_PAYMENTS:
        score += 35
        reasons.append(
            "Multiple payment attempts have failed. "
            "Payment activity should be reviewed."
        )

    calculated_subtotal = sum(
        (item.line_total for item in order.items.all()),
        Decimal("0.00"),
    )

    if calculated_subtotal != order.subtotal:
        score += 30
        reasons.append("The order subtotal does not match the sum of its items.")

    if order.subtotal + order.delivery_fee != order.total_amount:
        score += 30
        reasons.append("The order total does not match the subtotal plus delivery fee.")

    score = min(score, 100)

    if score >= 60:
        risk_level = "high"
        recommendation = (
            "Manual administrator review is recommended. "
            "Check the order details and independently verify payment."
        )

    elif score >= 25:
        risk_level = "medium"
        recommendation = (
            "Review the identified indicators before processing " "the order further."
        )

    else:
        risk_level = "low"
        recommendation = (
            "No significant risk indicators were detected by "
            "the current assessment rules."
        )

    return {
        "risk_score": score,
        "risk_level": risk_level,
        "reasons": reasons,
        "recommendation": recommendation,
    }
