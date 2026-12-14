import os
import base64
from datetime import datetime

import requests
from requests.auth import HTTPBasicAuth

MPESA_BASE_URL = "https://sandbox.safaricom.co.ke"


def get_mpesa_access_token():
    consumer_key = os.getenv("MPESA_CONSUMER_KEY")
    consumer_secret = os.getenv("MPESA_CONSUMER_SECRET")

    if not consumer_key or not consumer_secret:
        raise ValueError("M-Pesa sandbox credentials are missing.")

    url = f"{MPESA_BASE_URL}" "/oauth/v1/generate?grant_type=client_credentials"

    response = requests.get(
        url,
        auth=HTTPBasicAuth(consumer_key, consumer_secret),
        timeout=30,
    )

    response.raise_for_status()

    return response.json()["access_token"]


def generate_stk_password(shortcode, passkey, timestamp):
    raw_password = f"{shortcode}{passkey}{timestamp}"

    encoded_password = base64.b64encode(raw_password.encode("utf-8")).decode("utf-8")

    return encoded_password


def initiate_stk_push(
    phone_number,
    amount,
    account_reference,
    transaction_desc="TrustCommerce",
):

    if os.getenv("MPESA_ENVIRONMENT") != "sandbox":
        raise ValueError("Only the M-Pesa sandbox is enabled.")

    shortcode = os.getenv("MPESA_SHORTCODE")
    passkey = os.getenv("MPESA_PASSKEY")
    callback_url = os.getenv("MPESA_CALLBACK_URL")

    if not shortcode or not passkey:
        raise ValueError("M-Pesa shortcode or passkey is missing.")

    if not callback_url or not callback_url.startswith("https://"):
        raise ValueError("A public HTTPS sandbox callback URL is required.")

    phone_number = str(phone_number).strip()

    if (
        len(phone_number) != 12
        or not phone_number.startswith("254")
        or not phone_number.isdigit()
    ):
        raise ValueError("Phone number must use the format 254XXXXXXXXX.")

    amount = int(amount)

    if amount < 1:
        raise ValueError("Amount must be at least KES 1.")

    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")

    password = generate_stk_password(
        shortcode,
        passkey,
        timestamp,
    )

    access_token = get_mpesa_access_token()

    url = f"{MPESA_BASE_URL}" "/mpesa/stkpush/v1/processrequest"

    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
    }

    payload = {
        "BusinessShortCode": shortcode,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": amount,
        "PartyA": phone_number,
        "PartyB": shortcode,
        "PhoneNumber": phone_number,
        "CallBackURL": callback_url,
        "AccountReference": str(account_reference)[:12],
        "TransactionDesc": transaction_desc[:13],
    }

    response = requests.post(
        url,
        json=payload,
        headers=headers,
        timeout=30,
    )

    response.raise_for_status()

    return response.json()


def query_stk_push(checkout_request_id):
    """
    Query an existing STK Push request in the Daraja sandbox.
    This function does not update orders or payment records.
    """

    if os.getenv("MPESA_ENVIRONMENT") != "sandbox":
        raise ValueError("Only the M-Pesa sandbox is enabled.")

    shortcode = os.getenv("MPESA_SHORTCODE")
    passkey = os.getenv("MPESA_PASSKEY")

    if not shortcode or not passkey:
        raise ValueError("M-Pesa shortcode or passkey is missing.")

    if not checkout_request_id:
        raise ValueError("CheckoutRequestID is required.")

    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")

    password = generate_stk_password(
        shortcode,
        passkey,
        timestamp,
    )

    access_token = get_mpesa_access_token()

    url = f"{MPESA_BASE_URL}" "/mpesa/stkpushquery/v1/query"

    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
    }

    payload = {
        "BusinessShortCode": shortcode,
        "Password": password,
        "Timestamp": timestamp,
        "CheckoutRequestID": checkout_request_id,
    }

    response = requests.post(
        url,
        json=payload,
        headers=headers,
        timeout=30,
    )

    response.raise_for_status()

    return response.json()
