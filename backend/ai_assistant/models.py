from django.db import models


class OrderRiskAssessment(models.Model):

    RISK_LEVEL_CHOICES = [
        ("low", "Low"),
        ("medium", "Medium"),
        ("high", "High"),
    ]

    order = models.ForeignKey(
        "orders.Order",
        on_delete=models.CASCADE,
        related_name="risk_assessments",
    )

    risk_level = models.CharField(
        max_length=10,
        choices=RISK_LEVEL_CHOICES,
    )

    risk_score = models.PositiveIntegerField(default=0)

    reasons = models.JSONField(default=list)

    recommendation = models.TextField()

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.order.order_number} - {self.risk_level}"

    class Meta:
        ordering = ["-created_at"]
