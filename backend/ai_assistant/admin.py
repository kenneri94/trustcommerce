from django.contrib import admin

from .models import OrderRiskAssessment


@admin.register(OrderRiskAssessment)
class OrderRiskAssessmentAdmin(admin.ModelAdmin):

    list_display = (
        "order",
        "risk_level",
        "risk_score",
        "created_at",
    )

    list_filter = (
        "risk_level",
        "created_at",
    )

    search_fields = ("order__order_number",)

    readonly_fields = (
        "order",
        "risk_level",
        "risk_score",
        "reasons",
        "recommendation",
        "created_at",
    )
