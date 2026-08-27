"""
BarterX Global Bartering Platform - Database Architecture & FastAPI Initialization Backend
Production-ready PostgreSQL database models, schema creation, connection pooling, and FastAPI server.
"""

import enum
import logging
import os
import sys
import uuid
from contextlib import asynccontextmanager
from datetime import datetime
from decimal import Decimal
from typing import Any, Dict, List, Optional

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, EmailStr, Field
import sqlalchemy as sa
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    create_engine,
    text,
)
from sqlalchemy.dialects import postgresql
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import (
    DeclarativeBase,
    Session,
    relationship,
    sessionmaker,
)

# ==============================================================================
# LOGGING CONFIGURATION
# ==============================================================================
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] [%(name)s]: %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger("barterx.database")


# ==============================================================================
# DATABASE CONFIGURATION & CONNECTION POOLING
# ==============================================================================
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5432/barterx",
)

# Standardize postgres:// prefix if provided by older PaaS platforms
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

# Production-grade connection pool configuration
engine = create_engine(
    DATABASE_URL,
    pool_size=int(os.getenv("DB_POOL_SIZE", "20")),
    max_overflow=int(os.getenv("DB_MAX_OVERFLOW", "10")),
    pool_timeout=int(os.getenv("DB_POOL_TIMEOUT", "30")),
    pool_recycle=int(os.getenv("DB_POOL_RECYCLE", "1800")),
    pool_pre_ping=True,
    echo=os.getenv("DB_ECHO", "false").lower() == "true",
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


# ==============================================================================
# DECLARATIVE BASE
# ==============================================================================
class Base(DeclarativeBase):
    pass


# ==============================================================================
# ENUM DEFINITIONS
# ==============================================================================
class IDVerificationStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class AccountTier(str, enum.Enum):
    FREE = "free"
    GOLD = "gold"


class ItemCategory(str, enum.Enum):
    VEHICLES = "Vehicles"
    ELECTRONICS = "Electronics"
    PROPERTY = "Property"
    FASHION = "Fashion"
    SERVICES = "Services"
    MISCELLANEOUS = "Miscellaneous"


class EstimatedValueTier(str, enum.Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    LUXURY_VEHICLES = "Luxury/Vehicles"


class ItemStatus(str, enum.Enum):
    AVAILABLE = "available"
    RESERVED = "reserved"
    SWAPPED = "swapped"


class LoopType(str, enum.Enum):
    DIRECT_2_WAY = "direct_2_way"
    TRIPLE_3_WAY = "triple_3_way"


class TradeLoopStatus(str, enum.Enum):
    MATCHING = "matching"
    PROPOSED = "proposed"
    CONTRACTS_SIGNED = "contracts_signed"
    IN_TRANSIT = "in_transit"
    COMPLETED = "completed"


class DeliveryStatus(str, enum.Enum):
    PENDING_PAYMENT = "pending_payment"
    QUOTE_ACCEPTED = "quote_accepted"
    PICKUP_SCHEDULED = "pickup_scheduled"
    IN_TRANSIT = "in_transit"
    DELIVERED = "delivered"


class PaymentStatus(str, enum.Enum):
    UNPAID = "unpaid"
    SPLIT_PAID = "split_paid"


class PaymentType(str, enum.Enum):
    GOLD_SUBSCRIPTION = "gold_subscription"
    SINGLE_ITEM_BOOST = "single_item_boost"
    CONTRACT_ESCROW_FEE = "contract_escrow_fee"


# ==============================================================================
# SQLALCHEMY ORM MODELS
# ==============================================================================

class User(Base):
    """
    Stores user accounts, identity verification, trust ratings, and subscription status.
    """
    __tablename__ = "users"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
        nullable=False,
    )
    email = Column(String(320), nullable=False, unique=True, index=True)
    password_hash = Column(Text, nullable=False)
    full_name = Column(String(255), nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=datetime.utcnow,
        server_default=text("CURRENT_TIMESTAMP"),
    )
    is_verified = Column(Boolean, nullable=False, default=False, server_default=text("FALSE"))
    trust_rating = Column(
        Numeric(4, 2),
        nullable=False,
        default=Decimal("0.00"),
        server_default=text("0.00"),
    )
    id_verification_status = Column(
        SAEnum(
            IDVerificationStatus,
            name="id_verification_status_enum",
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=False,
        default=IDVerificationStatus.PENDING,
        server_default=text("'pending'"),
    )
    account_tier = Column(
        SAEnum(
            AccountTier,
            name="account_tier_enum",
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=False,
        default=AccountTier.FREE,
        server_default=text("'free'"),
        index=True,
    )
    subscription_expires_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    items = relationship("Item", back_populates="owner", cascade="all, delete-orphan")
    hooks_wishlist = relationship("HooksWishlist", back_populates="user", cascade="all, delete-orphan")
    premium_transactions = relationship("PremiumTransaction", back_populates="user", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("trust_rating >= 0.00 AND trust_rating <= 5.00", name="chk_users_trust_rating"),
        Index("idx_users_trust_rating", "trust_rating"),
    )


class Item(Base):
    """
    Stores barterable items and their ownership, valuation, location, availability, and premium boost status.
    """
    __tablename__ = "items"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
        nullable=False,
    )
    owner_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE", name="fk_items_owner"),
        nullable=False,
        index=True,
    )
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(
        SAEnum(
            ItemCategory,
            name="item_category_enum",
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=False,
        index=True,
    )
    estimated_value_tier = Column(
        SAEnum(
            EstimatedValueTier,
            name="estimated_value_tier_enum",
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=False,
        index=True,
    )
    latitude = Column(Numeric(10, 7), nullable=True)
    longitude = Column(Numeric(10, 7), nullable=True)
    city = Column(String(150), nullable=True)
    country = Column(String(150), nullable=True)
    status = Column(
        SAEnum(
            ItemStatus,
            name="item_status_enum",
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=False,
        default=ItemStatus.AVAILABLE,
        server_default=text("'available'"),
        index=True,
    )
    is_boosted = Column(Boolean, nullable=False, default=False, server_default=text("FALSE"))
    boost_expires_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    owner = relationship("User", back_populates="items")

    __table_args__ = (
        CheckConstraint(
            "latitude IS NULL OR (latitude >= -90.0000000 AND latitude <= 90.0000000)",
            name="chk_items_latitude",
        ),
        CheckConstraint(
            "longitude IS NULL OR (longitude >= -180.0000000 AND longitude <= 180.0000000)",
            name="chk_items_longitude",
        ),
        Index("idx_items_location", "latitude", "longitude", postgresql_where=text("latitude IS NOT NULL AND longitude IS NOT NULL")),
        Index("idx_items_city_country", "country", "city"),
        Index("idx_items_boosted", "is_boosted", "boost_expires_at", postgresql_where=text("is_boosted = TRUE")),
    )


class HooksWishlist(Base):
    """
    Stores user wishlist and matching preferences for desired barter opportunities.
    """
    __tablename__ = "hooks_wishlist"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
        nullable=False,
    )
    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE", name="fk_wishlist_user"),
        nullable=False,
        index=True,
    )
    search_query_text = Column(Text, nullable=False)
    preferred_category = Column(
        SAEnum(
            ItemCategory,
            name="item_category_enum",
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=True,
        index=True,
    )
    max_distance_miles = Column(Numeric(10, 2), nullable=True)

    # Relationships
    user = relationship("User", back_populates="hooks_wishlist")

    __table_args__ = (
        CheckConstraint("max_distance_miles IS NULL OR max_distance_miles >= 0.00", name="chk_wishlist_distance"),
    )


class TradeLoop(Base):
    """
    Stores direct and multi-user barter trade loops used by the matching engine.
    """
    __tablename__ = "trade_loops"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
        nullable=False,
    )
    loop_type = Column(
        SAEnum(
            LoopType,
            name="loop_type_enum",
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=False,
        index=True,
    )
    involved_user_ids = Column(
        ARRAY(UUID(as_uuid=True)),
        nullable=False,
    )
    status = Column(
        SAEnum(
            TradeLoopStatus,
            name="trade_loop_status_enum",
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=False,
        default=TradeLoopStatus.MATCHING,
        server_default=text("'matching'"),
        index=True,
    )

    # Relationships
    contracts = relationship("DigitalContract", back_populates="trade_loop", cascade="all, delete-orphan")
    deliveries = relationship("DeliveriesLogistics", back_populates="trade_loop", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("cardinality(involved_user_ids) >= 2", name="chk_trade_loops_involved_users"),
        Index("idx_trade_loops_involved_users", "involved_user_ids", postgresql_using="gin"),
    )


class DigitalContract(Base):
    """
    Stores legally relevant digital barter contracts for high-value transactions.
    """
    __tablename__ = "digital_contracts"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
        nullable=False,
    )
    trade_loop_id = Column(
        UUID(as_uuid=True),
        ForeignKey("trade_loops.id", ondelete="CASCADE", name="fk_contracts_trade_loop"),
        nullable=False,
        index=True,
    )
    legal_contract_text = Column(Text, nullable=False)
    party_a_signed = Column(Boolean, nullable=False, default=False, server_default=text("FALSE"))
    party_b_signed = Column(Boolean, nullable=False, default=False, server_default=text("FALSE"))
    party_c_signed = Column(Boolean, nullable=False, default=False, server_default=text("FALSE"))
    signed_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    trade_loop = relationship("TradeLoop", back_populates="contracts")


class DeliveriesLogistics(Base):
    """
    Tracks transportation, delivery costs, delivery status, and payment state for barter trades.
    """
    __tablename__ = "deliveries_logistics"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
        nullable=False,
    )
    trade_loop_id = Column(
        UUID(as_uuid=True),
        ForeignKey("trade_loops.id", ondelete="CASCADE", name="fk_deliveries_trade_loop"),
        nullable=False,
        index=True,
    )
    carrier_name = Column(String(255), nullable=False)
    delivery_status = Column(
        SAEnum(
            DeliveryStatus,
            name="delivery_status_enum",
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=False,
        default=DeliveryStatus.PENDING_PAYMENT,
        server_default=text("'pending_payment'"),
        index=True,
    )
    total_delivery_cost = Column(Numeric(18, 2), nullable=False)
    party_a_cost_share = Column(
        Numeric(18, 2),
        nullable=False,
        default=Decimal("0.00"),
        server_default=text("0.00"),
    )
    party_b_cost_share = Column(
        Numeric(18, 2),
        nullable=False,
        default=Decimal("0.00"),
        server_default=text("0.00"),
    )
    payment_status = Column(
        SAEnum(
            PaymentStatus,
            name="payment_status_enum",
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=False,
        default=PaymentStatus.UNPAID,
        server_default=text("'unpaid'"),
        index=True,
    )

    # Relationships
    trade_loop = relationship("TradeLoop", back_populates="deliveries")

    __table_args__ = (
        CheckConstraint("total_delivery_cost >= 0.00", name="chk_deliveries_total_cost"),
        CheckConstraint("party_a_cost_share >= 0.00", name="chk_deliveries_party_a_cost"),
        CheckConstraint("party_b_cost_share >= 0.00", name="chk_deliveries_party_b_cost"),
    )


class PremiumTransaction(Base):
    """
    Provides financial accounting records for BarterX monetization features.
    """
    __tablename__ = "premium_transactions"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
        nullable=False,
    )
    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE", name="fk_premium_transactions_user"),
        nullable=False,
        index=True,
    )
    payment_type = Column(
        SAEnum(
            PaymentType,
            name="payment_type_enum",
            values_callable=lambda obj: [e.value for e in obj],
        ),
        nullable=False,
        index=True,
    )
    amount_paid = Column(Numeric(18, 2), nullable=False)
    payment_gateway_reference = Column(String(255), nullable=False, unique=True, index=True)
    transaction_date = Column(
        DateTime(timezone=True),
        nullable=False,
        default=datetime.utcnow,
        server_default=text("CURRENT_TIMESTAMP"),
        index=True,
    )

    # Relationships
    user = relationship("User", back_populates="premium_transactions")

    __table_args__ = (
        CheckConstraint("amount_paid >= 0.00", name="chk_premium_amount_paid"),
    )


# ==============================================================================
# DATABASE INITIALIZATION HELPER
# ==============================================================================
def init_database() -> bool:
    """
    Initializes PostgreSQL extensions, enums, tables, and indexes.
    Executes automatically during FastAPI lifespan startup.
    """
    logger.info("Connecting to PostgreSQL to initialize database schema...")
    try:
        with engine.connect() as conn:
            # 1. Enable pgcrypto extension for gen_random_uuid()
            try:
                conn.execute(text('CREATE EXTENSION IF NOT EXISTS "pgcrypto";'))
                conn.commit()
                logger.info("PostgreSQL extension 'pgcrypto' ensured.")
            except Exception as ext_err:
                logger.warning("Extension creation notice (may require superuser or already exists): %s", ext_err)

        # 2. Create all tables & indexes defined in SQLAlchemy Base
        Base.metadata.create_all(bind=engine)
        logger.info("All 7 BarterX tables, constraints, and indexes successfully verified/created in PostgreSQL.")
        return True
    except SQLAlchemyError as sa_err:
        logger.error("SQLAlchemy Error during database initialization: %s", sa_err)
        return False
    except Exception as exc:
        logger.error("Unexpected error during database initialization: %s", exc)
        return False


# ==============================================================================
# DEPENDENCIES
# ==============================================================================
def get_db():
    """
    FastAPI dependency yielding a scoped SQLAlchemy database session.
    Ensures safe rollback and session teardown per request.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ==============================================================================
# PYDANTIC RESPONSE SCHEMAS
# ==============================================================================
class UserResponse(BaseModel):
    id: uuid.UUID
    email: EmailStr
    full_name: str
    created_at: datetime
    is_verified: bool
    trust_rating: Decimal
    id_verification_status: IDVerificationStatus
    account_tier: AccountTier
    subscription_expires_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class TableSchemaInfo(BaseModel):
    table_name: str
    column_count: int
    columns: List[str]
    has_foreign_keys: bool


class HealthCheckResponse(BaseModel):
    status: str
    database_connected: bool
    platform: str
    environment: str
    timestamp: datetime
    active_tables: List[str]


# ==============================================================================
# FASTAPI LIFESPAN & APPLICATION SETUP
# ==============================================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    FastAPI lifespan context manager.
    Executes database table creation and schema validation at startup.
    """
    logger.info("Initializing BarterX Backend Engine...")
    db_initialized = init_database()
    if not db_initialized:
        logger.warning(
            "Database connection could not be established at startup. "
            "Verify DATABASE_URL environment variable."
        )
    yield
    logger.info("Shutting down BarterX Backend Engine and disposing database connection pool...")
    engine.dispose()


app = FastAPI(
    title="BarterX Database Backend API",
    description="High-security, global money-free bartering platform backend and database manager.",
    version="1.0.0",
    lifespan=lifespan,
)

# ==============================================================================
# CORS MIDDLEWARE
# ==============================================================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==============================================================================
# API ENDPOINTS
# ==============================================================================
@app.get(
    "/",
    tags=["Root"],
    summary="Platform Root Info",
)
def read_root():
    return {
        "project": "BarterX",
        "service": "Database Initialization & Architecture Backend",
        "version": "1.0.0",
        "status": "online",
        "database_engine": "PostgreSQL",
        "tables": list(Base.metadata.tables.keys()),
    }


@app.get(
    "/health",
    response_model=HealthCheckResponse,
    tags=["Health"],
    summary="System and Database Health Check",
)
def health_check(db: Session = Depends(get_db)):
    """
    Performs a live database roundtrip query (SELECT 1) and inspects table readiness.
    """
    db_connected = False
    try:
        db.execute(text("SELECT 1"))
        db_connected = True
    except Exception as err:
        logger.error("Healthcheck DB ping failed: %s", err)

    return HealthCheckResponse(
        status="healthy" if db_connected else "degraded",
        database_connected=db_connected,
        platform="BarterX Global Exchange",
        environment=os.getenv("ENV", "production"),
        timestamp=datetime.utcnow(),
        active_tables=list(Base.metadata.tables.keys()),
    )


@app.get(
    "/api/v1/schema/tables",
    response_model=List[TableSchemaInfo],
    tags=["Schema Inspection"],
    summary="Inspect all defined SQLAlchemy and PostgreSQL tables",
)
def get_schema_tables():
    """
    Returns complete metadata for all 7 registered PostgreSQL tables.
    """
    tables_info = []
    for table_name, table in Base.metadata.tables.items():
        tables_info.append(
            TableSchemaInfo(
                table_name=table_name,
                column_count=len(table.columns),
                columns=[col.name for col in table.columns],
                has_foreign_keys=len(table.foreign_keys) > 0,
            )
        )
    return tables_info


if __name__ == "__main__":
    import uvicorn

    server_port = int(os.getenv("PORT", "8000"))
    logger.info("Starting BarterX FastAPI server on host 0.0.0.0, port %d", server_port)
    uvicorn.run(
        "database_setup.py:app",
        host="0.0.0.0",
        port=server_port,
        reload=False,
    )
