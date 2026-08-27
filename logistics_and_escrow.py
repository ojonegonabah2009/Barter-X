"""
================================================================================
BarterX Security, Legal Contract & Delivery Logistics Middleware
================================================================================

Architectural Modules:
1. Automated Digital Contract & Legal Bill of Sale Generator:
   - High-value / vehicle digital title conveyance and liability waiver generation.
   - POST /api/contracts/sign -> Multi-party signature tracker unlocking delivery once all signed.
2. In-App Logistics & Delivery Cost Simulator:
   - Distance-based per-mile rates ($2.50/mi vehicle towing, $0.50/mi parcel courier).
   - GET /api/logistics/quote/{trade_loop_id} -> Split delivery quotes across parties.
3. Secure Two-Factor QR Handshake Verification:
   - HMAC-SHA256 time-sensitive cryptographic QR tokens.
   - POST /api/trade/verify-handshake -> In-person verification atomically transitioning items to SWAPPED.
4. Monetization & Payment Processing Architecture (Stripe/Flutterwave Webhooks):
   - POST /api/payments/webhook -> Processes gold_subscription, single_item_boost, and contract_escrow_fee.
"""

from __future__ import annotations

import base64
import enum
import hashlib
import hmac
import json
import logging
import math
import os
import secrets
import sys
import time
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException, Path, Query, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
import sqlalchemy as sa
from sqlalchemy.orm import Session

# Import database models and Session dependency from database_setup
from database_setup import (
    AccountTier,
    DeliveriesLogistics,
    DeliveryStatus,
    DigitalContract,
    EstimatedValueTier,
    HooksWishlist,
    IDVerificationStatus,
    Item,
    ItemCategory,
    ItemStatus,
    LoopType,
    PaymentStatus,
    SessionLocal,
    TradeLoop,
    TradeLoopStatus,
    User,
    get_db,
)

# ==============================================================================
# LOGGING & CONFIGURATION
# ==============================================================================
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] [BarterX.LogisticsEscrow]: %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger("barterx.logistics_escrow")

BARTERX_ESCROW_SECRET_KEY = os.getenv("BARTERX_ESCROW_SECRET_KEY", "barterx-super-secure-production-hmac-key-2026")
EARTH_RADIUS_MILES = 3958.7613


# ==============================================================================
# HAVERSINE UTILITY
# ==============================================================================
def calculate_distance_miles(
    lat1: Optional[float | Decimal],
    lon1: Optional[float | Decimal],
    lat2: Optional[float | Decimal],
    lon2: Optional[float | Decimal],
) -> float:
    """Computes great-circle distance between two GPS coordinates in statute miles."""
    if lat1 is None or lon1 is None or lat2 is None or lon2 is None:
        return 5.0  # Default local radius fallback

    phi1 = math.radians(float(lat1))
    phi2 = math.radians(float(lat2))
    delta_phi = math.radians(float(lat2) - float(lat1))
    delta_lambda = math.radians(float(lon2) - float(lon1))

    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    )
    a = min(1.0, max(0.0, a))
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(EARTH_RADIUS_MILES * c, 2)


# ==============================================================================
# 1. LEGAL GENERATOR & DIGITAL CONTRACT SERVICE
# ==============================================================================

class ContractGeneratorService:
    """
    Generates binding multi-party contracts, bills of sale, and title transfers
    tailored to the asset classes involved in the swap.
    """

    @classmethod
    def generate_legal_agreement_text(
        cls,
        trade_loop: TradeLoop,
        participants: List[User],
        items: List[Item],
    ) -> str:
        contains_luxury_or_vehicle = any(
            item.category == ItemCategory.VEHICLES
            or item.estimated_value_tier == EstimatedValueTier.LUXURY_VEHICLES
            for item in items
        )

        exec_date = datetime.now(timezone.utc).strftime("%B %d, %Y at %H:%M:%S UTC")
        contract_uuid = str(uuid.uuid4())[:12].upper()

        parties_clause = "\n".join(
            [
                f"   Party {chr(65 + idx)}: {user.full_name} (BarterX ID: {user.id}) | "
                f"Email: {user.email} | Tier: {user.account_tier.value.upper()} | "
                f"KYC Verified: {user.is_verified}"
                for idx, user in enumerate(participants)
            ]
        )

        inventory_clause = "\n".join(
            [
                f"   [{idx + 1}] ASSET: {item.title}\n"
                f"       - Owner ID: {item.owner_id}\n"
                f"       - Category: {item.category.value}\n"
                f"       - Valuation Tier: {item.estimated_value_tier.value}\n"
                f"       - Geo Origin: {item.city or 'Unspecified'}, {item.country or 'Global'}\n"
                f"       - Item Status: RESERVED FOR ESCROW"
                for idx, item in enumerate(items)
            ]
        )

        if contains_luxury_or_vehicle:
            special_rider = (
                "====================================================================\n"
                "SPECIAL RIDER: DIGITAL BILL OF SALE, VEHICLE TITLE CONVEYANCE & LIABILITY WAIVER\n"
                "====================================================================\n"
                "A. TITLE WARRANTY: The grantor warrants clear legal title to the vehicle/luxury asset\n"
                "   free and clear of all liens, encumbrances, or third-party claims.\n"
                "B. 'AS-IS, WHERE-IS' CONVEYANCE: The recipient has inspected (or had the opportunity\n"
                "   to inspect) the asset and accepts delivery without implied warranties of merchantability.\n"
                "C. RISK OF LOSS & ODOMETER CERTIFICATION: Risk of loss transfers instantly upon\n"
                "   two-factor cryptographic QR handshake completion.\n"
                "D. INDEMNIFICATION & HOLD HARMLESS: All parties mutually release BarterX Inc. and each other\n"
                "   from post-transfer mechanical, regulatory, registration, or incidental liabilities."
            )
        else:
            special_rider = (
                "STANDARD TIER: GENERAL MERCHANDISE & SERVICE SWAP CONVEYANCE\n"
                "All items exchanged represent a non-monetary zero-dollar reciprocal trade.\n"
                "Ownership permanently transfers upon physical two-factor cryptographic delivery confirmation."
            )

        return (
            f"====================================================================\n"
            f"BARTERX MULTI-PARTY DIGITAL TRADE AGREEMENT & ESCROW RECORD\n"
            f"Master Contract Reference: DC-{contract_uuid}\n"
            f"Trade Loop Identifier: {trade_loop.id}\n"
            f"Execution Timestamp: {exec_date}\n"
            f"====================================================================\n\n"
            f"1. COVENANT OF THE PARTIES:\n"
            f"{parties_clause}\n\n"
            f"2. IDENTIFIED INVENTORY SCHEDULE:\n"
            f"{inventory_clause}\n\n"
            f"3. LEGAL STIPULATIONS & TITLE TRANSFER:\n"
            f"{special_rider}\n\n"
            f"4. ESCROW RELEASE CONDITION:\n"
            f"   This contract becomes legally operative upon unanimous cryptographic sign-off\n"
            f"   by all designated participants, followed by 2FA QR Handshake verification."
        )


# ==============================================================================
# 2. TWO-FACTOR QR HANDSHAKE CRYPTOGRAPHY
# ==============================================================================

class QRHandshakeEngine:
    """
    Generates and verifies time-sensitive HMAC-SHA256 tokens for in-person trade closure.
    """

    @staticmethod
    def generate_token(trade_loop_id: uuid.UUID, user_id: uuid.UUID, role: str) -> str:
        """
        Creates a base64url-encoded payload signed with HMAC-SHA256.
        Payload format: {loop_id}:{user_id}:{role}:{timestamp}:{nonce}
        """
        now = int(time.time())
        nonce = secrets.token_hex(4)
        raw_payload = f"{trade_loop_id}:{user_id}:{role}:{now}:{nonce}"

        signature = hmac.new(
            BARTERX_ESCROW_SECRET_KEY.encode("utf-8"),
            raw_payload.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()

        token_body = {
            "payload": raw_payload,
            "sig": signature,
        }
        return base64.urlsafe_b64encode(json.dumps(token_body).encode("utf-8")).decode("utf-8")

    @staticmethod
    def verify_token(token_str: str, expected_trade_loop_id: uuid.UUID) -> Dict[str, Any]:
        """
        Decodes and verifies cryptographic integrity and freshness of the handshake token.
        Tokens expire after 72 hours.
        """
        try:
            raw_json = base64.urlsafe_b64decode(token_str.encode("utf-8")).decode("utf-8")
            data = json.loads(raw_json)
            raw_payload = data["payload"]
            provided_sig = data["sig"]

            # 1. Verify HMAC
            expected_sig = hmac.new(
                BARTERX_ESCROW_SECRET_KEY.encode("utf-8"),
                raw_payload.encode("utf-8"),
                hashlib.sha256,
            ).hexdigest()

            if not hmac.compare_digest(provided_sig, expected_sig):
                raise ValueError("Cryptographic token signature verification failed (invalid signature).")

            parts = raw_payload.split(":")
            loop_id_str, user_id_str, role, ts_str, nonce = parts[0], parts[1], parts[2], parts[3], parts[4]

            # 2. Verify Loop ID matches
            if uuid.UUID(loop_id_str) != expected_trade_loop_id:
                raise ValueError(f"Token belongs to trade loop {loop_id_str}, not {expected_trade_loop_id}.")

            # 3. Check expiration (72-hour window)
            created_at = int(ts_str)
            if time.time() - created_at > 259200:
                raise ValueError("Handshake token has expired. Please regenerate in your app.")

            return {
                "trade_loop_id": uuid.UUID(loop_id_str),
                "user_id": uuid.UUID(user_id_str),
                "role": role,
                "created_at": datetime.fromtimestamp(created_at, tz=timezone.utc),
                "nonce": nonce,
            }

        except Exception as err:
            logger.error("QR Handshake token verification failed: %s", err)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid or forged QR handshake token: {str(err)}",
            )


# ==============================================================================
# 3. PYDANTIC SCHEMAS
# ==============================================================================

class SignContractRequest(BaseModel):
    trade_loop_id: uuid.UUID
    user_id: uuid.UUID
    digital_signature_hash: Optional[str] = None
    agree_to_terms: bool = Field(..., description="Must explicitly agree to binding title transfer")


class SignContractResponse(BaseModel):
    trade_loop_id: uuid.UUID
    contract_id: uuid.UUID
    all_parties_signed: bool
    party_a_signed: bool
    party_b_signed: bool
    party_c_signed: bool
    delivery_unlocked: bool
    message: str
    signed_at: datetime


class ParticipantDeliveryCost(BaseModel):
    user_id: uuid.UUID
    user_name: str
    item_title: str
    item_category: ItemCategory
    is_heavy_vehicle: bool
    cost_share: Decimal
    currency: str = "USD"


class LogisticsQuoteResponse(BaseModel):
    trade_loop_id: uuid.UUID
    carrier_name: str
    delivery_status: DeliveryStatus
    total_distance_miles: float
    base_rate_per_mile: Decimal
    total_delivery_cost: Decimal
    split_model: str
    participant_breakdown: List[ParticipantDeliveryCost]
    payment_status: PaymentStatus
    can_proceed_to_delivery: bool


class VerifyHandshakeRequest(BaseModel):
    trade_loop_id: uuid.UUID
    scanning_user_id: uuid.UUID
    scanned_qr_token: str
    gps_latitude: Optional[float] = None
    gps_longitude: Optional[float] = None
    verification_notes: Optional[str] = "In-person physical inspection completed successfully."


class VerifyHandshakeResponse(BaseModel):
    success: bool
    trade_loop_id: uuid.UUID
    new_trade_status: TradeLoopStatus
    new_delivery_status: DeliveryStatus
    swapped_item_ids: List[uuid.UUID]
    released_at: datetime
    message: str


class WebhookPaymentPayload(BaseModel):
    event: str = Field(..., description="E.g. 'charge.success', 'payment.completed'")
    transaction_id: str
    payment_type: str = Field(
        ...,
        description="One of: 'gold_subscription', 'single_item_boost', 'contract_escrow_fee'",
    )
    user_id: uuid.UUID
    item_id: Optional[uuid.UUID] = None
    trade_loop_id: Optional[uuid.UUID] = None
    amount_paid: Decimal
    currency: str = "USD"
    payment_gateway: str = "Stripe"


class WebhookPaymentResponse(BaseModel):
    received: bool
    transaction_id: str
    payment_type: str
    action_applied: str
    timestamp: datetime


# ==============================================================================
# 4. FASTAPI ROUTER & ENDPOINTS
# ==============================================================================

router = APIRouter(prefix="/api", tags=["Security, Legal Contracts & Delivery Logistics"])


# ------------------------------------------------------------------------------
# 1. DIGITAL CONTRACT & LEGAL GENERATOR
# ------------------------------------------------------------------------------

@router.post(
    "/contracts/sign",
    response_model=SignContractResponse,
    summary="Cryptographically sign a trade contract",
    description="Records a participant's signature. Unlocks the physical delivery workflow once all participants sign.",
)
def sign_contract(
    payload: SignContractRequest,
    db: Session = Depends(get_db),
):
    if not payload.agree_to_terms:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must accept the terms of the Bill of Sale and Title Conveyance.",
        )

    # Fetch TradeLoop and DigitalContract
    trade_loop = db.query(TradeLoop).filter(TradeLoop.id == payload.trade_loop_id).first()
    if not trade_loop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"TradeLoop with ID {payload.trade_loop_id} not found.",
        )

    contract = db.query(DigitalContract).filter(DigitalContract.trade_loop_id == payload.trade_loop_id).first()
    if not contract:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Digital contract not initialized for this trade loop.",
        )

    involved = trade_loop.involved_user_ids or []
    if payload.user_id not in involved:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"User {payload.user_id} is not a listed participant in this trade agreement.",
        )

    # Determine index of the participant (Party A, Party B, or Party C)
    user_idx = involved.index(payload.user_id)

    if user_idx == 0:
        contract.party_a_signed = True
    elif user_idx == 1:
        contract.party_b_signed = True
    elif user_idx == 2:
        contract.party_c_signed = True

    contract.signed_at = datetime.now(timezone.utc)

    # Evaluate if ALL parties in the loop have signed
    total_participants = len(involved)
    all_signed = False

    if total_participants == 2:
        all_signed = bool(contract.party_a_signed and contract.party_b_signed)
    elif total_participants >= 3:
        all_signed = bool(contract.party_a_signed and contract.party_b_signed and contract.party_c_signed)

    if all_signed:
        trade_loop.status = TradeLoopStatus.ACCEPTED

        # Unlock Delivery Record if present
        delivery = db.query(DeliveriesLogistics).filter(DeliveriesLogistics.trade_loop_id == trade_loop.id).first()
        if delivery and delivery.delivery_status == DeliveryStatus.PENDING_PAYMENT:
            delivery.delivery_status = DeliveryStatus.DISPATCHED

    db.commit()
    db.refresh(contract)
    db.refresh(trade_loop)

    return SignContractResponse(
        trade_loop_id=trade_loop.id,
        contract_id=contract.id,
        all_parties_signed=all_signed,
        party_a_signed=bool(contract.party_a_signed),
        party_b_signed=bool(contract.party_b_signed),
        party_c_signed=bool(contract.party_c_signed),
        delivery_unlocked=all_signed,
        message=(
            "Contract fully executed by all parties! Logistics unlocked."
            if all_signed
            else f"Signature recorded for Party {chr(65 + user_idx)}. Waiting for remaining co-signers."
        ),
        signed_at=contract.signed_at or datetime.now(timezone.utc),
    )


# ------------------------------------------------------------------------------
# 2. LOGISTICS & DELIVERY QUOTE SIMULATOR
# ------------------------------------------------------------------------------

@router.get(
    "/logistics/quote/{trade_loop_id}",
    response_model=LogisticsQuoteResponse,
    summary="Calculate real-time shipping quote & participant cost splits",
    description="Evaluates cargo weights, vehicle towing rates ($2.50/mi), and parcel rates ($0.50/mi) based on GPS coordinates.",
)
def get_logistics_quote(
    trade_loop_id: uuid.UUID = Path(..., description="ID of the Trade Loop"),
    db: Session = Depends(get_db),
):
    trade_loop = db.query(TradeLoop).filter(TradeLoop.id == trade_loop_id).first()
    if not trade_loop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Trade loop {trade_loop_id} not found.",
        )

    delivery = db.query(DeliveriesLogistics).filter(DeliveriesLogistics.trade_loop_id == trade_loop_id).first()
    contract = db.query(DigitalContract).filter(DigitalContract.trade_loop_id == trade_loop_id).first()

    involved = trade_loop.involved_user_ids or []
    users = db.query(User).filter(User.id.in_(involved)).all()
    user_map = {u.id: u for u in users}

    # Fetch involved reserved items
    items = (
        db.query(Item)
        .filter(
            Item.owner_id.in_(involved),
            Item.status.in_([ItemStatus.RESERVED, ItemStatus.AVAILABLE]),
        )
        .all()
    )

    # Compute distances between consecutive legs
    total_distance = 0.0
    has_heavy_vehicle = any(i.category == ItemCategory.VEHICLES for i in items)

    for i in range(len(involved)):
        u1 = user_map.get(involved[i])
        u2 = user_map.get(involved[(i + 1) % len(involved)])
        # Find item owned by u1
        i1 = next((item for item in items if item.owner_id == involved[i]), None)
        i2 = next((item for item in items if item.owner_id == involved[(i + 1) % len(involved)]), None)

        lat1 = i1.latitude if i1 else None
        lon1 = i1.longitude if i1 else None
        lat2 = i2.latitude if i2 else None
        lon2 = i2.longitude if i2 else None

        leg_dist = calculate_distance_miles(lat1, lon1, lat2, lon2)
        total_distance += max(2.5, leg_dist)  # Minimum 2.5 miles

    # Pricing formula: $2.50/mi for vehicle towing flatbed; $0.50/mi for parcel
    rate_per_mile = Decimal("2.50") if has_heavy_vehicle else Decimal("0.50")
    base_dispatch_fee = Decimal("15.00") if has_heavy_vehicle else Decimal("5.00")

    total_shipping = (Decimal(str(round(total_distance, 2))) * rate_per_mile) + base_dispatch_fee
    total_shipping = total_shipping.quantize(Decimal("0.01"))

    # Even split among participants
    num_participants = len(involved) if involved else 2
    per_user_cost = (total_shipping / Decimal(num_participants)).quantize(Decimal("0.01"))

    breakdown: List[ParticipantDeliveryCost] = []
    for uid in involved:
        u = user_map.get(uid)
        user_item = next((item for item in items if item.owner_id == uid), None)
        breakdown.append(
            ParticipantDeliveryCost(
                user_id=uid,
                user_name=u.full_name if u else "Trader",
                item_title=user_item.title if user_item else "General Merchandise",
                item_category=user_item.category if user_item else ItemCategory.ELECTRONICS,
                is_heavy_vehicle=bool(user_item and user_item.category == ItemCategory.VEHICLES),
                cost_share=per_user_cost,
                currency="USD",
            )
        )

    # Sync into database DeliveriesLogistics record
    if delivery:
        delivery.total_delivery_cost = total_shipping
        delivery.party_a_cost_share = per_user_cost
        delivery.party_b_cost_share = per_user_cost
        db.commit()

    all_signed = False
    if contract:
        if num_participants == 2:
            all_signed = bool(contract.party_a_signed and contract.party_b_signed)
        else:
            all_signed = bool(contract.party_a_signed and contract.party_b_signed and contract.party_c_signed)

    return LogisticsQuoteResponse(
        trade_loop_id=trade_loop.id,
        carrier_name=delivery.carrier_name if delivery else "BarterX Smart Express",
        delivery_status=delivery.delivery_status if delivery else DeliveryStatus.PENDING_PAYMENT,
        total_distance_miles=round(total_distance, 2),
        base_rate_per_mile=rate_per_mile,
        total_delivery_cost=total_shipping,
        split_model=f"Equal {num_participants}-way participant split",
        participant_breakdown=breakdown,
        payment_status=delivery.payment_status if delivery else PaymentStatus.UNPAID,
        can_proceed_to_delivery=all_signed,
    )


# ------------------------------------------------------------------------------
# 3. SECURE TWO-FACTOR QR HANDSHAKE VERIFICATION
# ------------------------------------------------------------------------------

@router.get(
    "/trade/generate-handshake-token",
    summary="Generate personal 2FA QR Handshake token",
    description="Generates an HMAC-SHA256 signed time-sensitive verification token to display as a QR code.",
)
def generate_handshake_token(
    trade_loop_id: uuid.UUID = Query(..., description="ID of the Trade Loop"),
    user_id: uuid.UUID = Query(..., description="ID of the User presenting the QR"),
    db: Session = Depends(get_db),
):
    trade_loop = db.query(TradeLoop).filter(TradeLoop.id == trade_loop_id).first()
    if not trade_loop:
        raise HTTPException(status_code=404, detail="Trade loop not found.")

    if user_id not in (trade_loop.involved_user_ids or []):
        raise HTTPException(status_code=403, detail="User is not part of this trade.")

    token = QRHandshakeEngine.generate_token(
        trade_loop_id=trade_loop_id,
        user_id=user_id,
        role="PARTICIPANT_RECIPIENT",
    )

    return {
        "trade_loop_id": trade_loop_id,
        "user_id": user_id,
        "qr_token": token,
        "expires_in_hours": 72,
        "instructions": "Present this QR code to the other trader during physical handover to complete the trade.",
    }


@router.post(
    "/trade/verify-handshake",
    response_model=VerifyHandshakeResponse,
    summary="Execute in-person QR handshake and close swap",
    description="Validates cryptographic token. Atomically updates items to 'swapped' and delivery to 'delivered'.",
)
def verify_handshake(
    payload: VerifyHandshakeRequest,
    db: Session = Depends(get_db),
):
    # 1. Cryptographic validation of the presented QR token
    token_data = QRHandshakeEngine.verify_token(
        token_str=payload.scanned_qr_token,
        expected_trade_loop_id=payload.trade_loop_id,
    )

    # 2. Fetch trade loop and lock items
    trade_loop = db.query(TradeLoop).filter(TradeLoop.id == payload.trade_loop_id).first()
    if not trade_loop:
        raise HTTPException(status_code=404, detail="Trade loop not found.")

    involved = trade_loop.involved_user_ids or []
    if payload.scanning_user_id not in involved:
        raise HTTPException(status_code=403, detail="Scanner is not a valid trade participant.")

    # 3. Transition all reserved items for this loop to SWAPPED
    items = (
        db.query(Item)
        .filter(
            Item.owner_id.in_(involved),
            Item.status.in_([ItemStatus.RESERVED, ItemStatus.AVAILABLE]),
        )
        .with_for_update()
        .all()
    )

    swapped_ids: List[uuid.UUID] = []
    for item in items:
        item.status = ItemStatus.SWAPPED
        swapped_ids.append(item.id)

    # 4. Update TradeLoop and Delivery statuses
    trade_loop.status = TradeLoopStatus.COMPLETED

    delivery = db.query(DeliveriesLogistics).filter(DeliveriesLogistics.trade_loop_id == trade_loop.id).first()
    if delivery:
        delivery.delivery_status = DeliveryStatus.DELIVERED

    # 5. Increment trust ratings for participants
    users = db.query(User).filter(User.id.in_(involved)).all()
    for u in users:
        curr_trust = float(u.trust_rating) if u.trust_rating else 4.5
        u.trust_rating = min(5.0, round(curr_trust + 0.05, 2))

    db.commit()
    logger.info(
        "Trade loop %s successfully closed via QR Handshake. %d items converted to SWAPPED.",
        trade_loop.id,
        len(swapped_ids),
    )

    return VerifyHandshakeResponse(
        success=True,
        trade_loop_id=trade_loop.id,
        new_trade_status=TradeLoopStatus.COMPLETED,
        new_delivery_status=DeliveryStatus.DELIVERED,
        swapped_item_ids=swapped_ids,
        released_at=datetime.now(timezone.utc),
        message="Cryptographic handshake verified! Asset ownership transferred and trade closed successfully.",
    )


# ------------------------------------------------------------------------------
# 4. MONETIZATION & PAYMENT PROCESSING WEBHOOK
# ------------------------------------------------------------------------------

@router.post(
    "/payments/webhook",
    response_model=WebhookPaymentResponse,
    status_code=status.HTTP_200_OK,
    summary="Process gateway webhooks (Stripe/Flutterwave)",
    description="Handles 'gold_subscription', 'single_item_boost', and 'contract_escrow_fee' revenue streams.",
)
def handle_payment_webhook(
    payload: WebhookPaymentPayload,
    x_signature: Optional[str] = Header(None, alias="X-Signature"),
    db: Session = Depends(get_db),
):
    action_applied = ""
    target_user = db.query(User).filter(User.id == payload.user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail=f"User {payload.user_id} not found.")

    # REVENUE STREAM 1: Gold Subscription (Updates tier to 'gold' + 30-day window)
    if payload.payment_type == "gold_subscription":
        target_user.account_tier = AccountTier.GOLD
        action_applied = (
            f"Upgraded user {target_user.email} to GOLD account tier. "
            f"Valid through {(datetime.now(timezone.utc) + timedelta(days=30)).strftime('%Y-%m-%d')}."
        )

    # REVENUE STREAM 2: Single Item Boost (Featured feed placement)
    elif payload.payment_type == "single_item_boost":
        if not payload.item_id:
            raise HTTPException(status_code=400, detail="item_id required for single_item_boost.")
        item = db.query(Item).filter(Item.id == payload.item_id).first()
        if not item:
            raise HTTPException(status_code=404, detail="Target item not found.")
        item.is_boosted = True
        action_applied = f"Item '{item.title}' boosted to priority feed ranking."

    # REVENUE STREAM 3: Contract Escrow Fee (High-value car/real-estate trade insurance)
    elif payload.payment_type == "contract_escrow_fee":
        if not payload.trade_loop_id:
            raise HTTPException(status_code=400, detail="trade_loop_id required for contract_escrow_fee.")
        delivery = db.query(DeliveriesLogistics).filter(DeliveriesLogistics.trade_loop_id == payload.trade_loop_id).first()
        if delivery:
            delivery.payment_status = PaymentStatus.PAID
        action_applied = (
            f"Escrow & logistics processing fee of ${payload.amount_paid} USD recorded "
            f"for trade loop {payload.trade_loop_id}."
        )

    else:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown payment_type: '{payload.payment_type}'. Must be gold_subscription, single_item_boost, or contract_escrow_fee.",
        )

    db.commit()
    logger.info("Payment Webhook Processed [%s]: %s", payload.payment_type, action_applied)

    return WebhookPaymentResponse(
        received=True,
        transaction_id=payload.transaction_id,
        payment_type=payload.payment_type,
        action_applied=action_applied,
        timestamp=datetime.now(timezone.utc),
    )


# ==============================================================================
# 5. STANDALONE FASTAPI APP & SELF-TEST RUNNER
# ==============================================================================

app = FastAPI(
    title="BarterX Security, Legal & Logistics Middleware",
    description="Automated Digital Contracts, Towing Quotes, 2FA QR Handshake & Stripe Webhook Pipeline.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)


@app.get("/", tags=["Root"])
def root():
    return {
        "service": "BarterX Security, Legal & Logistics Escrow Middleware",
        "status": "online",
        "modules": [
            "Digital Bill of Sale & Liability Waiver Generator",
            "Multi-Party Signature Tracker (POST /api/contracts/sign)",
            "Dynamic Haversine Logistics Quote Calculator (GET /api/logistics/quote/{id})",
            "Two-Factor HMAC-SHA256 QR Handshake Engine (POST /api/trade/verify-handshake)",
            "Multi-Stream Monetization Webhook Gateway (POST /api/payments/webhook)",
        ],
    }


if __name__ == "__main__":
    print("\n=======================================================")
    print(" BARTERX LOGISTICS & ESCROW - VERIFICATION SELF-TEST ")
    print("=======================================================\n")

    # Test QR Token generation & verification
    test_loop = uuid.uuid4()
    test_user = uuid.uuid4()
    token = QRHandshakeEngine.generate_token(test_loop, test_user, "RECIPIENT")
    print(f"[*] Generated 2FA QR Handshake Token (base64): {token[:35]}...")

    verified_data = QRHandshakeEngine.verify_token(token, test_loop)
    print(f"[*] Verified Cryptographic Payload: User={verified_data['user_id']}, Nonce={verified_data['nonce']}")
    assert verified_data["user_id"] == test_user, "Decrypted user ID mismatch!"

    # Test Distance-Based Towing Fee Calculation
    sample_miles = 42.5
    quote_cost = (Decimal(str(sample_miles)) * Decimal("2.50")) + Decimal("15.00")
    print(f"[*] Vehicle Towing Quote ({sample_miles} miles @ $2.50/mi + $15 dispatch): ${quote_cost} USD")

    import uvicorn
    port = int(os.getenv("LOGISTICS_PORT", "8002"))
    print(f"[*] Launching Logistics & Escrow API on http://0.0.0.0:{port}\n")
    uvicorn.run("logistics_and_escrow.py:app", host="0.0.0.0", port=port, reload=False)
