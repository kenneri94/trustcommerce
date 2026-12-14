from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser
from rest_framework import status

from orders.models import Order
from .models import OrderRiskAssessment
from .services import assess_order_risk


class AssessOrderRiskView(APIView):

    permission_classes = [IsAdminUser]

    def post(self, request, order_number):

        order = get_object_or_404(
            Order.objects.prefetch_related("items", "payments"),
            order_number=order_number,
        )

        assessment = assess_order_risk(order)

        saved_assessment = OrderRiskAssessment.objects.create(
            order=order,
            risk_score=assessment["risk_score"],
            risk_level=assessment["risk_level"],
            reasons=assessment["reasons"],
            recommendation=assessment["recommendation"],
        )

        return Response(
            {
                "id": saved_assessment.id,
                "order_number": str(order.order_number),
                "risk_score": saved_assessment.risk_score,
                "risk_level": saved_assessment.risk_level,
                "reasons": saved_assessment.reasons,
                "recommendation": saved_assessment.recommendation,
                "created_at": saved_assessment.created_at,
            },
            status=status.HTTP_201_CREATED,
        )


class OrderRiskAssessmentsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        assessments = OrderRiskAssessment.objects.select_related("order").order_by(
            "order_id", "-created_at"
        )

        latest_assessments = []
        processed_orders = set()

        for assessment in assessments:
            order_id = assessment.order_id

            # Keep only the latest assessment for each order.
            if order_id in processed_orders:
                continue

            processed_orders.add(order_id)

            latest_assessments.append(
                {
                    "id": assessment.id,
                    "order_number": str(assessment.order.order_number),
                    "risk_score": assessment.risk_score,
                    "risk_level": assessment.risk_level,
                    "reasons": assessment.reasons,
                    "recommendation": assessment.recommendation,
                    "created_at": assessment.created_at,
                }
            )

        return Response(latest_assessments, status=status.HTTP_200_OK)
