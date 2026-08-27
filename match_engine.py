"""
================================================================================
BarterX Core Proprietary Matching Engine
Advanced Multi-User Loop Finder, Geospatial Filtering & AI Deal Sweetener
================================================================================

Architectural Specifications:
1. Multi-User Graph Loop Finder (DFS algorithm for 2-way, 3-way, and 4-way circular loops).
2. Geospatial Proximity (Haversine formula in pure Python) & Trust-Weighted Scoring.
3. AI Deal Sweetener Equalization Protocol for asymmetric value tier exchanges.
4. FastAPI Endpoints:
   - GET  /api/matches/{user_id} -> Fetches all optimized trade loops with sweetener bundles.
   - POST /api/matches/propose   -> Atomically reserves items and creates digital contracts.
"""

from __future__ import annotations

import enum
import logging
import math
import os
import sys
import uuid
from collections import defaultdict
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional, Set, Tuple

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Path, Query, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
import sqlalchemy as sa
from sqlalchemy import select, and_, or_, func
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
# LOGGING CONFIGURATION
# ==============================================================================
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] [BarterX.MatchEngine]: %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger("barterx.match_engine")


# ==============================================================================
# 1. GEOSPATIAL PROXIMITY ENGINE (HAVERSINE ALGORITHM)
# ==============================================================================

# Earth's mean radius in statute miles
EARTH_RADIUS_MILES: float = 3958.7613


def haversine_distance_miles(
    lat1: Optional[float | Decimal],
    lon1: Optional[float | Decimal],
    lat2: Optional[float | Decimal],
    lon2: Optional[float | Decimal],
) -> float:
    """
    Computes the great-circle distance between two geographic coordinates
    on Earth using the spherical Haversine formula in pure Python.

    Formula:
      a = sin²(Δlat/2) + cos(lat1) * cos(lat2) * sin²(Δlon/2)
      c = 2 * atan2(√a, √(1-a))
      d = R * c

    Args:
        lat1: Latitude of point 1 in decimal degrees.
        lon1: Longitude of point 1 in decimal degrees.
        lat2: Latitude of point 2 in decimal degrees.
        lon2: Longitude of point 2 in decimal degrees.

    Returns:
        Distance in statute miles as a float.
    """
    if lat1 is None or lon1 is None or lat2 is None or lon2 is None:
        # Fallback to local default proximity for unspecified/remote service items
        return 0.0

    # Convert decimal degrees to radians
    phi1 = math.radians(float(lat1))
    phi2 = math.radians(float(lat2))
    delta_phi = math.radians(float(lat2) - float(lat1))
    delta_lambda = math.radians(float(lon2) - float(lon1))

    # Haversine core trigonometric calculation
    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    )

    # Protect against numerical precision edge cases (a slightly > 1.0)
    a = min(1.0, max(0.0, a))
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))

    return round(EARTH_RADIUS_MILES * c, 2)


# ==============================================================================
# 2. VALUE TIER QUANTIFICATION & EQUALIZATION MAPS
# ==============================================================================

VALUE_TIER_WEIGHTS: Dict[EstimatedValueTier, int] = {
    EstimatedValueTier.LOW: 1,              # $50 - $500 Tier
    EstimatedValueTier.MEDIUM: 2,           # $500 - $2,500 Tier
    EstimatedValueTier.HIGH: 3,             # $2,500 - $15,000 Tier
    EstimatedValueTier.LUXURY_VEHICLES: 4,  # $15,000+ Tier (Real Estate / Autos)
}

VALUE_TIER_DESCRIPTIONS: Dict[EstimatedValueTier, str] = {
    EstimatedValueTier.LOW: "Low Tier ($50 - $500)",
    EstimatedValueTier.MEDIUM: "Medium Tier ($500 - $2,500)",
    EstimatedValueTier.HIGH: "High Tier ($2,500 - $15,000)",
    EstimatedValueTier.LUXURY_VEHICLES: "Luxury & Vehicles Tier ($15,000+)",
}


def get_tier_weight(tier: EstimatedValueTier) -> int:
    """Returns integer rank (1 to 4) for value tier disparity calculation."""
    return VALUE_TIER_WEIGHTS.get(tier, 1)


# ==============================================================================
# 3. PYDANTIC SCHEMAS FOR MATCH ENGINE RESPONSES
# ==============================================================================

class ItemSummary(BaseModel):
    id: uuid.UUID
    owner_id: uuid.UUID
    owner_name: str
    owner_trust_rating: float
    owner_verified: bool
    title: str
    category: ItemCategory
    estimated_value_tier: EstimatedValueTier
    tier_weight: int
    city: Optional[str] = None
    country: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    is_boosted: bool = False

    model_config = ConfigDict(from_attributes=True)


class SweetenerItem(BaseModel):
    sweetener_id: uuid.UUID
    owner_id: uuid.UUID
    owner_name: str
    title: str
    category: ItemCategory
    estimated_value_tier: EstimatedValueTier
    tier_weight: int
    reason: str


class TradeTransferLeg(BaseModel):
    leg_number: int
    from_user_id: uuid.UUID
    from_user_name: str
    to_user_id: uuid.UUID
    to_user_name: str
    given_item: ItemSummary
    received_item: ItemSummary
    distance_miles: float
    is_distance_within_hook_limit: bool
    value_disparity_points: int


class MatchLoopResult(BaseModel):
    loop_id: str
    loop_type: LoopType
    participant_count: int
    involved_user_ids: List[uuid.UUID]
    transfer_legs: List[TradeTransferLeg]
    composite_match_score: float
    average_proximity_miles: float
    max_leg_distance_miles: float
    average_trust_rating: float
    is_fully_distance_compliant: bool
    contains_boosted_item: bool
    has_value_disparity: bool
    suggested_deal_sweeteners: List[SweetenerItem] = Field(default_factory=list)


class UserMatchesResponse(BaseModel):
    user_id: uuid.UUID
    user_name: str
    total_matches: int
    direct_2_way_matches: int
    circular_3_way_matches: int
    circular_4_way_matches: int
    matches: List[MatchLoopResult]
    generated_at: datetime


class ProposeMatchRequest(BaseModel):
    loop_type: LoopType
    involved_user_ids: List[uuid.UUID]
    items_to_reserve: List[uuid.UUID]
    sweetener_items: List[uuid.UUID] = Field(default_factory=list)
    proposing_user_id: uuid.UUID
    carrier_name: Optional[str] = "BarterX Smart Logistics Partner"
    custom_contract_notes: Optional[str] = None


class ProposeMatchResponse(BaseModel):
    success: bool
    trade_loop_id: uuid.UUID
    loop_type: LoopType
    status: TradeLoopStatus
    reserved_item_count: int
    reserved_item_ids: List[uuid.UUID]
    digital_contract_id: uuid.UUID
    delivery_record_id: uuid.UUID
    message: str
    timestamp: datetime


# ==============================================================================
# 4. CORE GRAPH LOOP FINDER & MULTI-PARTY MATCH ENGINE
# ==============================================================================

class BarterMatchEngine:
    """
    High-Performance Graph-Traversal Bartering Engine.
    Scans active inventory and user wishlist hooks to identify direct 2-way
    exchanges and multi-party (3-way & 4-way) circular trading loops.
    """

    def __init__(self, db: Session):
        self.db = db

    # --------------------------------------------------------------------------
    # Wishlist Hook Matching Logic
    # --------------------------------------------------------------------------
    @staticmethod
    def item_matches_wishlist_hook(
        item: Item,
        hook: HooksWishlist,
        user_item_location: Optional[Tuple[float, float]] = None,
    ) -> bool:
        """
        Determines whether an available Item satisfies the criteria
        defined in a user's HooksWishlist query.
        """
        # 1. Self-trade prevention: A user cannot want their own item
        if item.owner_id == hook.user_id:
            return False

        # 2. Must be actively available
        if item.status != ItemStatus.AVAILABLE:
            return False

        # 3. Category matching (if preferred category specified)
        if hook.preferred_category is not None:
            if item.category != hook.preferred_category:
                return False

        # 4. Keyword / Semantic Search Query Matching
        if hook.search_query_text:
            query_clean = hook.search_query_text.strip().lower()
            if query_clean != "*" and query_clean != "all":
                title_clean = (item.title or "").lower()
                desc_clean = (item.description or "").lower()
                cat_clean = (item.category.value if item.category else "").lower()

                # Break search query into searchable tokens
                tokens = [t for t in query_clean.split() if len(t) > 1]
                if tokens:
                    matches_token = any(
                        t in title_clean or t in desc_clean or t in cat_clean
                        for t in tokens
                    )
                    if not matches_token:
                        return False

        # 5. Distance checking if coordinate info is present
        if hook.max_distance_miles is not None and user_item_location is not None:
            if item.latitude is not None and item.longitude is not None:
                dist = haversine_distance_miles(
                    user_item_location[0],
                    user_item_location[1],
                    float(item.latitude),
                    float(item.longitude),
                )
                if dist > float(hook.max_distance_miles):
                    return False

        return True

    # --------------------------------------------------------------------------
    # AI Deal Sweetener Equalization Protocol
    # --------------------------------------------------------------------------
    def find_deal_sweeteners_for_user(
        self,
        giver_user_id: uuid.UUID,
        receiver_user_id: uuid.UUID,
        primary_item_id: uuid.UUID,
        tier_deficit: int,
    ) -> List[SweetenerItem]:
        """
        AI Deal Sweetener Engine:
        When a trade loop is structurally valid but has a value tier disparity
        (e.g., User A trades a Luxury Car but receives a Mid-tier Laptop),
        this function scans the recipient's secondary available items (e.g. Electronics,
        Fashion, Tools) and suggests bundling them to balance the contract value.
        """
        if tier_deficit <= 0:
            return []

        # Find secondary available items owned by the receiver with lower tier weights
        secondary_items = (
            self.db.query(Item)
            .filter(
                Item.owner_id == receiver_user_id,
                Item.id != primary_item_id,
                Item.status == ItemStatus.AVAILABLE,
            )
            .order_by(Item.estimated_value_tier.asc())
            .limit(3)
            .all()
        )

        sweeteners: List[SweetenerItem] = []
        for sec_item in secondary_items:
            sec_weight = get_tier_weight(sec_item.estimated_value_tier)
            # Pick secondary items that bridge the gap without over-shooting
            if sec_weight <= tier_deficit:
                owner = self.db.query(User).filter(User.id == receiver_user_id).first()
                sweeteners.append(
                    SweetenerItem(
                        sweetener_id=sec_item.id,
                        owner_id=sec_item.owner_id,
                        owner_name=owner.full_name if owner else "Verified Trader",
                        title=sec_item.title,
                        category=sec_item.category,
                        estimated_value_tier=sec_item.estimated_value_tier,
                        tier_weight=sec_weight,
                        reason=(
                            f"Equalizes {tier_deficit}-tier value disparity "
                            f"by bundling '{sec_item.title}' into the master trade agreement."
                        ),
                    )
                )

        return sweeteners

    # --------------------------------------------------------------------------
    # Graph-Traversal Algorithm (DFS Loop Finder)
    # --------------------------------------------------------------------------
    def find_all_matches_for_user(
        self,
        target_user_id: uuid.UUID,
        max_loop_depth: int = 4,
    ) -> List[MatchLoopResult]:
        """
        Scans all available inventory and user wishlist hooks in PostgreSQL,
        constructs the directed barter graph, and executes Depth-First Search (DFS)
        to identify 2-way direct trades, 3-way circular loops, and 4-way chains.
        """
        # Step 1: Pre-fetch all active users, items, and wishlists into memory
        all_users = {u.id: u for u in self.db.query(User).all()}
        all_items = (
            self.db.query(Item)
            .filter(Item.status == ItemStatus.AVAILABLE)
            .all()
        )
        all_wishlists = self.db.query(HooksWishlist).all()

        # Group items by owner
        items_by_owner: Dict[uuid.UUID, List[Item]] = defaultdict(list)
        for item in all_items:
            items_by_owner[item.owner_id].append(item)

        # Group wishlists by user
        wishlists_by_user: Dict[uuid.UUID, List[HooksWishlist]] = defaultdict(list)
        for hook in all_wishlists:
            wishlists_by_user[hook.user_id].append(hook)

        # Step 2: Build Directed Trade Interest Adjacency Matrix
        # Edge (uA, itemA) -> (uB, itemB): User A has Item A, User B has Item B,
        # AND User A's wishlist wants Item B.
        # Format: adj[user_A_id] = list of tuples (user_B_id, item_A_offered, item_B_desired)
        adj: Dict[uuid.UUID, List[Tuple[uuid.UUID, Item, Item]]] = defaultdict(list)

        for uA_id, uA_items in items_by_owner.items():
            uA_hooks = wishlists_by_user.get(uA_id, [])
            if not uA_hooks or not uA_items:
                continue

            # Check all available items from other users
            for uB_id, uB_items in items_by_owner.items():
                if uA_id == uB_id:
                    continue  # No self trade

                for hookA in uA_hooks:
                    for itemB in uB_items:
                        # Find primary location of User A for distance checks
                        loc_A = None
                        if uA_items and uA_items[0].latitude and uA_items[0].longitude:
                            loc_A = (float(uA_items[0].latitude), float(uA_items[0].longitude))

                        if self.item_matches_wishlist_hook(itemB, hookA, loc_A):
                            # Any item from A can be offered to B if B eventually wants something from A
                            for itemA in uA_items:
                                adj[uA_id].append((uB_id, itemA, itemB))

        # Step 3: DFS Loop Discovery
        discovered_loops: List[MatchLoopResult] = []
        seen_canonical_signatures: Set[str] = set()

        def dfs_traverse(
            start_user_id: uuid.UUID,
            current_user_id: uuid.UUID,
            path_users: List[uuid.UUID],
            path_items: List[Item],  # Item offered by user at index i to the next user
            visited_users: Set[uuid.UUID],
        ):
            depth = len(path_users)
            if depth > max_loop_depth:
                return

            for next_user_id, item_offered, item_desired in adj.get(current_user_id, []):
                if next_user_id == start_user_id and depth >= 2:
                    # Circular Loop Completed!
                    # Construct loop transfer sequence
                    full_users = list(path_users)
                    full_items = list(path_items) + [item_offered]

                    # Canonical signature for deduplication
                    # (e.g. cycle [A, B, C] is identical to [B, C, A])
                    sorted_user_strs = sorted([str(u) for u in full_users])
                    canonical_sig = f"{len(full_users)}:" + ":".join(sorted_user_strs)
                    if canonical_sig in seen_canonical_signatures:
                        continue
                    seen_canonical_signatures.add(canonical_sig)

                    # Build structured MatchLoopResult
                    loop_res = self._build_loop_result(
                        full_users=full_users,
                        full_items=full_items,
                        all_users=all_users,
                        wishlists_by_user=wishlists_by_user,
                    )
                    if loop_res is not None:
                        discovered_loops.append(loop_res)
                    continue

                if next_user_id not in visited_users and depth < max_loop_depth:
                    visited_users.add(next_user_id)
                    path_users.append(next_user_id)
                    path_items.append(item_offered)

                    dfs_traverse(
                        start_user_id=start_user_id,
                        current_user_id=next_user_id,
                        path_users=path_users,
                        path_items=path_items,
                        visited_users=visited_users,
                    )

                    path_items.pop()
                    path_users.pop()
                    visited_users.remove(next_user_id)

        # Start search from target_user_id
        if target_user_id in all_users:
            dfs_traverse(
                start_user_id=target_user_id,
                current_user_id=target_user_id,
                path_users=[target_user_id],
                path_items=[],
                visited_users={target_user_id},
            )

        # Step 4: Sort discovered loops by composite match score descending
        discovered_loops.sort(key=lambda x: x.composite_match_score, reverse=True)
        return discovered_loops

    # --------------------------------------------------------------------------
    # Loop Result Construction & Composite Scoring Engine
    # --------------------------------------------------------------------------
    def _build_loop_result(
        self,
        full_users: List[uuid.UUID],
        full_items: List[Item],
        all_users: Dict[uuid.UUID, User],
        wishlists_by_user: Dict[uuid.UUID, List[HooksWishlist]],
    ) -> Optional[MatchLoopResult]:
        n = len(full_users)
        if n < 2 or len(full_items) < n:
            return None

        # Determine loop type
        if n == 2:
            loop_type = LoopType.DIRECT_2_WAY
        elif n == 3:
            loop_type = LoopType.TRIPLE_3_WAY
        else:
            # 4-way loop uses TRIPLE_3_WAY or multi-user representation
            loop_type = LoopType.TRIPLE_3_WAY

        transfer_legs: List[TradeTransferLeg] = []
        distances: List[float] = []
        trust_scores: List[float] = []
        has_boost = False
        has_value_disparity = False
        all_within_distance_limits = True
        all_sweeteners: List[SweetenerItem] = []

        # Construct each leg: User i gives full_items[i] to User (i+1)%n
        for i in range(n):
            u_giver_id = full_users[i]
            u_recv_id = full_users[(i + 1) % n]

            u_giver = all_users.get(u_giver_id)
            u_recv = all_users.get(u_recv_id)

            given_item = full_items[i]
            # Item received by u_giver comes from the previous participant in the ring:
            recv_item = full_items[(i - 1 + n) % n]

            # Calculate Haversine distance
            dist = haversine_distance_miles(
                given_item.latitude,
                given_item.longitude,
                recv_item.latitude,
                recv_item.longitude,
            )
            distances.append(dist)

            # Check wishlist maximum distance tolerance
            giver_wishlists = wishlists_by_user.get(u_giver_id, [])
            leg_distance_ok = True
            for w in giver_wishlists:
                if w.max_distance_miles is not None:
                    if dist > float(w.max_distance_miles):
                        leg_distance_ok = False
                        all_within_distance_limits = False
                        break

            # Check trust score
            giver_trust = float(u_giver.trust_rating) if u_giver else 0.0
            trust_scores.append(giver_trust)

            if given_item.is_boosted or recv_item.is_boosted:
                has_boost = True

            # Value Disparity & AI Deal Sweetener calculation
            give_weight = get_tier_weight(given_item.estimated_value_tier)
            recv_weight = get_tier_weight(recv_item.estimated_value_tier)
            tier_gap = give_weight - recv_weight

            if tier_gap > 0:
                has_value_disparity = True
                # User gave more value than they received -> suggest secondary sweetener from the party giving to them
                sweeteners = self.find_deal_sweeteners_for_user(
                    giver_user_id=u_giver_id,
                    receiver_user_id=full_users[(i - 1 + n) % n],
                    primary_item_id=recv_item.id,
                    tier_deficit=tier_gap,
                )
                all_sweeteners.extend(sweeteners)

            # Create leg summary
            leg_summary = TradeTransferLeg(
                leg_number=i + 1,
                from_user_id=u_giver_id,
                from_user_name=u_giver.full_name if u_giver else "User",
                to_user_id=u_recv_id,
                to_user_name=u_recv.full_name if u_recv else "User",
                given_item=ItemSummary(
                    id=given_item.id,
                    owner_id=given_item.owner_id,
                    owner_name=u_giver.full_name if u_giver else "User",
                    owner_trust_rating=giver_trust,
                    owner_verified=u_giver.is_verified if u_giver else False,
                    title=given_item.title,
                    category=given_item.category,
                    estimated_value_tier=given_item.estimated_value_tier,
                    tier_weight=give_weight,
                    city=given_item.city,
                    country=given_item.country,
                    latitude=float(given_item.latitude) if given_item.latitude else None,
                    longitude=float(given_item.longitude) if given_item.longitude else None,
                    is_boosted=given_item.is_boosted,
                ),
                received_item=ItemSummary(
                    id=recv_item.id,
                    owner_id=recv_item.owner_id,
                    owner_name=all_users[recv_item.owner_id].full_name if recv_item.owner_id in all_users else "User",
                    owner_trust_rating=float(all_users[recv_item.owner_id].trust_rating) if recv_item.owner_id in all_users else 0.0,
                    owner_verified=all_users[recv_item.owner_id].is_verified if recv_item.owner_id in all_users else False,
                    title=recv_item.title,
                    category=recv_item.category,
                    estimated_value_tier=recv_item.estimated_value_tier,
                    tier_weight=recv_weight,
                    city=recv_item.city,
                    country=recv_item.country,
                    latitude=float(recv_item.latitude) if recv_item.latitude else None,
                    longitude=float(recv_item.longitude) if recv_item.longitude else None,
                    is_boosted=recv_item.is_boosted,
                ),
                distance_miles=dist,
                is_distance_within_hook_limit=leg_distance_ok,
                value_disparity_points=max(0, tier_gap),
            )
            transfer_legs.append(leg_summary)

        # Mathematical Composite Score Formula:
        # Score = (Trust Component 40%) + (Proximity Component 40%) + (Boost Bonus 10%) + (Tier Balance 10%)
        avg_dist = sum(distances) / len(distances) if distances else 0.0
        max_dist = max(distances) if distances else 0.0
        avg_trust = sum(trust_scores) / len(trust_scores) if trust_scores else 0.0

        # Proximity score (100 if 0 miles, decaying smoothly with distance)
        proximity_factor = 100.0 / (1.0 + (avg_dist / 15.0))
        # Trust score (0 to 100 based on 0.00 to 5.00 rating)
        trust_factor = (avg_trust / 5.0) * 100.0
        # Boost bonus
        boost_factor = 15.0 if has_boost else 0.0
        # Value balance penalty if disparity uncompensated
        balance_factor = 0.0 if (has_value_disparity and not all_sweeteners) else 10.0

        raw_score = (
            (0.40 * trust_factor)
            + (0.40 * proximity_factor)
            + (0.10 * boost_factor)
            + (0.10 * balance_factor)
        )
        composite_score = round(min(99.9, max(10.0, raw_score)), 2)

        return MatchLoopResult(
            loop_id=f"loop-{n}way-{str(uuid.uuid4())[:8]}",
            loop_type=loop_type,
            participant_count=n,
            involved_user_ids=full_users,
            transfer_legs=transfer_legs,
            composite_match_score=composite_score,
            average_proximity_miles=round(avg_dist, 2),
            max_leg_distance_miles=round(max_dist, 2),
            average_trust_rating=round(avg_trust, 2),
            is_fully_distance_compliant=all_within_distance_limits,
            contains_boosted_item=has_boost,
            has_value_disparity=has_value_disparity,
            suggested_deal_sweeteners=all_sweeteners,
        )


# ==============================================================================
# 5. FASTAPI ROUTER & ENDPOINTS
# ==============================================================================

router = APIRouter(prefix="/api/matches", tags=["Proprietary Matching Engine"])


@router.get(
    "/{user_id}",
    response_model=UserMatchesResponse,
    summary="Discover optimized direct and multi-user circular barter loops",
    description=(
        "Executes graph-traversal DFS across inventory and wishlist hooks. "
        "Calculates geospatial distances using the Haversine algorithm, evaluates "
        "trust scores, and generates AI Deal Sweetener equalization suggestions."
    ),
)
def get_user_matches(
    user_id: uuid.UUID = Path(..., description="UUID of the querying user"),
    max_depth: int = Query(4, ge=2, le=4, description="Maximum circular loop depth (2-way, 3-way, 4-way)"),
    db: Session = Depends(get_db),
):
    """
    Fetches all calculated matching trade loops for a specific user.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"User with ID {user_id} was not found in the database.",
        )

    engine = BarterMatchEngine(db=db)
    matches = engine.find_all_matches_for_user(target_user_id=user_id, max_loop_depth=max_depth)

    # Categorize matches
    direct_2way = sum(1 for m in matches if m.participant_count == 2)
    circular_3way = sum(1 for m in matches if m.participant_count == 3)
    circular_4way = sum(1 for m in matches if m.participant_count == 4)

    logger.info(
        "Match engine executed for user %s: %d total loops (2-way: %d, 3-way: %d, 4-way: %d)",
        user.email,
        len(matches),
        direct_2way,
        circular_3way,
        circular_4way,
    )

    return UserMatchesResponse(
        user_id=user.id,
        user_name=user.full_name,
        total_matches=len(matches),
        direct_2_way_matches=direct_2way,
        circular_3_way_matches=circular_3way,
        circular_4_way_matches=circular_4way,
        matches=matches,
        generated_at=datetime.now(timezone.utc),
    )


@router.post(
    "/propose",
    response_model=ProposeMatchResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Officially propose trade loop, lock items, and generate escrow contract",
    description=(
        "Performs atomic transaction: checks item availability with pessimistic lock, "
        "changes item statuses to 'reserved', creates a TradeLoop in 'proposed' state, "
        "generates a legally structured DigitalContract, and registers logistics delivery."
    ),
)
def propose_trade_loop(
    payload: ProposeMatchRequest,
    db: Session = Depends(get_db),
):
    """
    Locks trade items and initiates legal contract & escrow delivery pipeline.
    """
    if len(payload.involved_user_ids) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Trade loop proposal must include at least 2 distinct user participants.",
        )

    all_target_item_ids = list(payload.items_to_reserve) + list(payload.sweetener_items)
    if not all_target_item_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No item IDs provided to reserve.",
        )

    try:
        # 1. Fetch and verify items with SELECT FOR UPDATE to prevent double-swapping race conditions
        items = (
            db.query(Item)
            .filter(Item.id.in_(all_target_item_ids))
            .with_for_update()
            .all()
        )

        if len(items) != len(all_target_item_ids):
            found_ids = {i.id for i in items}
            missing = set(all_target_item_ids) - found_ids
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"One or more trade items could not be found: {missing}",
            )

        # 2. Check if any item is already reserved or swapped
        unavailable_items = [i for i in items if i.status != ItemStatus.AVAILABLE]
        if unavailable_items:
            unavail_titles = [f"{i.title} (status: {i.status.value})" for i in unavailable_items]
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Cannot propose loop: items already reserved/swapped: {', '.join(unavail_titles)}",
            )

        # 3. Transition all items to RESERVED status
        for item in items:
            item.status = ItemStatus.RESERVED

        # 4. Create master TradeLoop record
        new_trade_loop = TradeLoop(
            id=uuid.uuid4(),
            loop_type=payload.loop_type,
            involved_user_ids=payload.involved_user_ids,
            status=TradeLoopStatus.PROPOSED,
        )
        db.add(new_trade_loop)
        db.flush()  # Obtain trade_loop.id for foreign keys

        # 5. Generate Legal Digital Contract Text Template
        item_list_str = "\n".join(
            [f"  - [{i.category.value}] {i.title} (Valuation Tier: {i.estimated_value_tier.value}, Owner ID: {i.owner_id})" for i in items]
        )
        user_list_str = ", ".join([str(u) for u in payload.involved_user_ids])

        legal_contract = (
            f"====================================================================\n"
            f"BARTERX MULTI-PARTY DIGITAL ASSET SWAP CONTRACT\n"
            f"Contract Identifier: DC-{str(uuid.uuid4())[:8].upper()}\n"
            f"Trade Loop Identifier: {new_trade_loop.id}\n"
            f"Execution Date: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}\n"
            f"====================================================================\n\n"
            f"1. PARTIES INVOLVED:\n"
            f"   This zero-money multi-party asset exchange agreement is entered into\n"
            f"   by and between the registered BarterX users: {user_list_str}.\n\n"
            f"2. IDENTIFIED INVENTORY ASSETS:\n"
            f"{item_list_str}\n\n"
            f"3. ESCROW & TITLE CONVEYANCE:\n"
            f"   All parties agree that title, risk of loss, and ownership shall\n"
            f"   transfer simultaneously upon verified delivery and digital sign-off\n"
            f"   by all respective recipients.\n\n"
            f"4. ADDITIONAL STIPULATIONS:\n"
            f"   {payload.custom_contract_notes or 'Standard BarterX Escrow & Dispute Resolution Terms Apply.'}\n\n"
            f"===================================================================="
        )

        new_contract = DigitalContract(
            id=uuid.uuid4(),
            trade_loop_id=new_trade_loop.id,
            legal_contract_text=legal_contract,
            party_a_signed=True,  # Proposer auto-signs on submission
            party_b_signed=False,
            party_c_signed=False,
            signed_at=datetime.now(timezone.utc),
        )
        db.add(new_contract)

        # 6. Initialize Delivery Logistics Record
        new_delivery = DeliveriesLogistics(
            id=uuid.uuid4(),
            trade_loop_id=new_trade_loop.id,
            carrier_name=payload.carrier_name or "BarterX Smart Logistics Partner",
            delivery_status=DeliveryStatus.PENDING_PAYMENT,
            total_delivery_cost=Decimal("45.00"),
            party_a_cost_share=Decimal("22.50"),
            party_b_cost_share=Decimal("22.50"),
            payment_status=PaymentStatus.UNPAID,
        )
        db.add(new_delivery)

        # 7. Commit transaction
        db.commit()
        db.refresh(new_trade_loop)
        db.refresh(new_contract)
        db.refresh(new_delivery)

        logger.info(
            "Trade loop %s successfully created and %d items locked in RESERVED status.",
            new_trade_loop.id,
            len(items),
        )

        return ProposeMatchResponse(
            success=True,
            trade_loop_id=new_trade_loop.id,
            loop_type=new_trade_loop.loop_type,
            status=new_trade_loop.status,
            reserved_item_count=len(items),
            reserved_item_ids=[i.id for i in items],
            digital_contract_id=new_contract.id,
            delivery_record_id=new_delivery.id,
            message="Trade loop created, items reserved, and digital contract drafted successfully.",
            timestamp=datetime.now(timezone.utc),
        )

    except HTTPException:
        db.rollback()
        raise
    except Exception as err:
        db.rollback()
        logger.error("Failed to propose trade loop: %s", err, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An internal error occurred while executing the trade reservation: {str(err)}",
        )


# ==============================================================================
# 6. STANDALONE FASTAPI APP INSTANCE & CLI TEST HARNESS
# ==============================================================================

app = FastAPI(
    title="BarterX Match Engine API",
    description="Proprietary graph-based multi-user matching engine with AI deal sweeteners and geospatial filtering.",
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
def root_info():
    return {
        "engine": "BarterX Proprietary Match Engine",
        "status": "online",
        "algorithms": [
            "Depth-First Search (DFS) Multi-Party Loop Discovery",
            "Haversine Spherical Distance Filter",
            "AI Deal Sweetener Value Equalization",
            "Atomic Reserve Transaction Lock",
        ],
    }


# ==============================================================================
# 7. SCRIPT ENTRYPOINT & SELF-TEST VERIFICATION HARNESS
# ==============================================================================
if __name__ == "__main__":
    print("\n=======================================================")
    print("  BARTERX MATCHING ENGINE - VERIFICATION & DEMO TEST  ")
    print("=======================================================\n")

    # Test Haversine formula calculation
    # Austin, TX (30.2672° N, 97.7431° W) to Round Rock, TX (30.5083° N, 97.6789° W)
    austin_lat, austin_lon = 30.2672, -97.7431
    round_rock_lat, round_rock_lon = 30.5083, -97.6789

    dist = haversine_distance_miles(austin_lat, austin_lon, round_rock_lat, round_rock_lon)
    print(f"[*] Haversine Distance Test (Austin to Round Rock): {dist} miles")
    assert 15.0 < dist < 22.0, "Haversine distance calculation out of expected range!"

    # Test Value Tier weights
    print(f"[*] Tier Weights: LOW={get_tier_weight(EstimatedValueTier.LOW)}, LUXURY={get_tier_weight(EstimatedValueTier.LUXURY_VEHICLES)}")

    # Start FastAPI server on port 8001 when run directly
    import uvicorn

    port = int(os.getenv("MATCH_ENGINE_PORT", "8001"))
    print(f"[*] Launching BarterX Match Engine API on http://0.0.0.0:{port}\n")
    uvicorn.run("match_engine.py:app", host="0.0.0.0", port=port, reload=False)
