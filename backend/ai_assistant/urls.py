from django.urls import path

from .views import (
    AssessOrderRiskView,
    OrderRiskAssessmentsView,
)

urlpatterns = [
    path(
        "assess-order/<uuid:order_number>/",
        AssessOrderRiskView.as_view(),
        name="assess_order_risk",
    ),
    path(
        "assessments/",
        OrderRiskAssessmentsView.as_view(),
        name="order_risk_assessments",
    ),
]
