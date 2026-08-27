export const RAW_SQL_CODE = `-- ==============================================================================
-- BarterX Global Platform - Complete Production Database Schema
-- Engine: PostgreSQL 14+
-- Architecture: High-throughput, distributed-ready, money-free global bartering
-- File: SCHEMA.sql
-- ==============================================================================

-- Enable cryptographic functions for UUIDv4 generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. CUSTOM ENUM TYPES
-- ==============================================================================

CREATE TYPE id_verification_status_enum AS ENUM (
    'pending',
    'approved',
    'rejected'
);

CREATE TYPE account_tier_enum AS ENUM (
    'free',
    'gold'
);

CREATE TYPE item_category_enum AS ENUM (
    'Vehicles',
    'Electronics',
    'Property',
    'Fashion',
    'Services',
    'Miscellaneous'
);

CREATE TYPE estimated_value_tier_enum AS ENUM (
    'Low',
    'Medium',
    'High',
    'Luxury/Vehicles'
);

CREATE TYPE item_status_enum AS ENUM (
    'available',
    'reserved',
    'swapped'
);

CREATE TYPE loop_type_enum AS ENUM (
    'direct_2_way',
    'triple_3_way'
);

CREATE TYPE trade_loop_status_enum AS ENUM (
    'matching',
    'proposed',
    'contracts_signed',
    'in_transit',
    'completed'
);

CREATE TYPE delivery_status_enum AS ENUM (
    'pending_payment',
    'quote_accepted',
    'pickup_scheduled',
    'in_transit',
    'delivered'
);

CREATE TYPE payment_status_enum AS ENUM (
    'unpaid',
    'split_paid'
);

CREATE TYPE payment_type_enum AS ENUM (
    'gold_subscription',
    'single_item_boost',
    'contract_escrow_fee'
);


-- ==============================================================================
-- 2. TABLE DEFINITIONS
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- Table 1: users
-- Stores user accounts, identity verification, trust metrics, and subscription state.
-- ------------------------------------------------------------------------------
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(320) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    trust_rating DECIMAL(4,2) NOT NULL DEFAULT 0.00,
    id_verification_status id_verification_status_enum NOT NULL DEFAULT 'pending',
    account_tier account_tier_enum NOT NULL DEFAULT 'free',
    subscription_expires_at TIMESTAMPTZ NULL,

    -- Data validation constraints
    CONSTRAINT chk_users_trust_rating CHECK (trust_rating >= 0.00 AND trust_rating <= 5.00)
);

-- ------------------------------------------------------------------------------
-- Table 2: items
-- Stores barterable items, ownership, physical location, valuation, and boost status.
-- ------------------------------------------------------------------------------
CREATE TABLE items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category item_category_enum NOT NULL,
    estimated_value_tier estimated_value_tier_enum NOT NULL,
    latitude DECIMAL(10,7) NULL,
    longitude DECIMAL(10,7) NULL,
    city VARCHAR(150) NULL,
    country VARCHAR(150) NULL,
    status item_status_enum NOT NULL DEFAULT 'available',
    is_boosted BOOLEAN NOT NULL DEFAULT FALSE,
    boost_expires_at TIMESTAMPTZ NULL,

    -- Foreign Keys
    CONSTRAINT fk_items_owner FOREIGN KEY (owner_id) 
        REFERENCES users(id) 
        ON DELETE CASCADE,

    -- Coordinate bounds validation
    CONSTRAINT chk_items_latitude CHECK (latitude IS NULL OR (latitude >= -90.0000000 AND latitude <= 90.0000000)),
    CONSTRAINT chk_items_longitude CHECK (longitude IS NULL OR (longitude >= -180.0000000 AND longitude <= 180.0000000))
);

-- ------------------------------------------------------------------------------
-- Table 3: hooks_wishlist
-- Stores user wishlists, search keywords, and matching preferences for the engine.
-- ------------------------------------------------------------------------------
CREATE TABLE hooks_wishlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    search_query_text TEXT NOT NULL,
    preferred_category item_category_enum NULL,
    max_distance_miles DECIMAL(10,2) NULL,

    -- Foreign Keys
    CONSTRAINT fk_wishlist_user FOREIGN KEY (user_id) 
        REFERENCES users(id) 
        ON DELETE CASCADE,

    -- Constraints
    CONSTRAINT chk_wishlist_distance CHECK (max_distance_miles IS NULL OR max_distance_miles >= 0.00)
);

-- ------------------------------------------------------------------------------
-- Table 4: trade_loops
-- Stores algorithmic matching direct 2-way and cyclic multi-user 3-way swap graphs.
-- ------------------------------------------------------------------------------
CREATE TABLE trade_loops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    loop_type loop_type_enum NOT NULL,
    involved_user_ids UUID[] NOT NULL,
    status trade_loop_status_enum NOT NULL DEFAULT 'matching',

    -- Array non-empty check
    CONSTRAINT chk_trade_loops_involved_users CHECK (cardinality(involved_user_ids) >= 2)
);

-- ------------------------------------------------------------------------------
-- Table 5: digital_contracts
-- Stores legally binding digital barter contracts, terms, and multi-party signatures.
-- ------------------------------------------------------------------------------
CREATE TABLE digital_contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trade_loop_id UUID NOT NULL,
    legal_contract_text TEXT NOT NULL,
    party_a_signed BOOLEAN NOT NULL DEFAULT FALSE,
    party_b_signed BOOLEAN NOT NULL DEFAULT FALSE,
    party_c_signed BOOLEAN NOT NULL DEFAULT FALSE,
    signed_at TIMESTAMPTZ NULL,

    -- Foreign Keys
    CONSTRAINT fk_contracts_trade_loop FOREIGN KEY (trade_loop_id) 
        REFERENCES trade_loops(id) 
        ON DELETE CASCADE
);

-- ------------------------------------------------------------------------------
-- Table 6: deliveries_logistics
-- Tracks courier logistics, split shipping cost calculations, and dispatch status.
-- ------------------------------------------------------------------------------
CREATE TABLE deliveries_logistics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trade_loop_id UUID NOT NULL,
    carrier_name VARCHAR(255) NOT NULL,
    delivery_status delivery_status_enum NOT NULL DEFAULT 'pending_payment',
    total_delivery_cost DECIMAL(18,2) NOT NULL,
    party_a_cost_share DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    party_b_cost_share DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    payment_status payment_status_enum NOT NULL DEFAULT 'unpaid',

    -- Foreign Keys
    CONSTRAINT fk_deliveries_trade_loop FOREIGN KEY (trade_loop_id) 
        REFERENCES trade_loops(id) 
        ON DELETE CASCADE,

    -- Financial non-negative checks
    CONSTRAINT chk_deliveries_total_cost CHECK (total_delivery_cost >= 0.00),
    CONSTRAINT chk_deliveries_party_a_cost CHECK (party_a_cost_share >= 0.00),
    CONSTRAINT chk_deliveries_party_b_cost CHECK (party_b_cost_share >= 0.00)
);

-- ------------------------------------------------------------------------------
-- Table 7: premium_transactions
-- Financial accounting ledger for platform monetization, subscription, and boosts.
-- ------------------------------------------------------------------------------
CREATE TABLE premium_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    payment_type payment_type_enum NOT NULL,
    amount_paid DECIMAL(18,2) NOT NULL,
    payment_gateway_reference VARCHAR(255) NOT NULL UNIQUE,
    transaction_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Foreign Keys
    CONSTRAINT fk_premium_transactions_user FOREIGN KEY (user_id) 
        REFERENCES users(id) 
        ON DELETE CASCADE,

    -- Financial constraints
    CONSTRAINT chk_premium_amount_paid CHECK (amount_paid >= 0.00)
);


-- ==============================================================================
-- 3. PRODUCTION PERFORMANCE INDEXES
-- ==============================================================================

-- Users indexes
CREATE INDEX idx_users_email ON users (email);
CREATE INDEX idx_users_account_tier ON users (account_tier);
CREATE INDEX idx_users_trust_rating ON users (trust_rating DESC);

-- Items indexes (querying, categorization, matching engine)
CREATE INDEX idx_items_owner_id ON items (owner_id);
CREATE INDEX idx_items_category ON items (category);
CREATE INDEX idx_items_status ON items (status);
CREATE INDEX idx_items_estimated_value_tier ON items (estimated_value_tier);
CREATE INDEX idx_items_location ON items (latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
CREATE INDEX idx_items_city_country ON items (country, city);
CREATE INDEX idx_items_boosted ON items (is_boosted, boost_expires_at) WHERE is_boosted = TRUE;

-- Hooks & Wishlist indexes
CREATE INDEX idx_hooks_wishlist_user_id ON hooks_wishlist (user_id);
CREATE INDEX idx_hooks_wishlist_pref_category ON hooks_wishlist (preferred_category);

-- Trade Loops indexes (matching engine & multi-user lookup)
CREATE INDEX idx_trade_loops_status ON trade_loops (status);
CREATE INDEX idx_trade_loops_loop_type ON trade_loops (loop_type);
-- GIN inverted index for ultra-fast subset/containment search on involved_user_ids array
CREATE INDEX idx_trade_loops_involved_users ON trade_loops USING GIN (involved_user_ids);

-- Digital Contracts indexes
CREATE INDEX idx_digital_contracts_trade_loop_id ON digital_contracts (trade_loop_id);

-- Deliveries Logistics indexes
CREATE INDEX idx_deliveries_logistics_trade_loop_id ON deliveries_logistics (trade_loop_id);
CREATE INDEX idx_deliveries_logistics_delivery_status ON deliveries_logistics (delivery_status);
CREATE INDEX idx_deliveries_logistics_payment_status ON deliveries_logistics (payment_status);

-- Premium Transactions indexes (audit, reconciliation, billing)
CREATE INDEX idx_premium_transactions_user_id ON premium_transactions (user_id);
CREATE INDEX idx_premium_transactions_payment_gateway_reference ON premium_transactions (payment_gateway_reference);
CREATE INDEX idx_premium_transactions_transaction_date ON premium_transactions (transaction_date DESC);
CREATE INDEX idx_premium_transactions_payment_type ON premium_transactions (payment_type);
`;

export const RAW_PYTHON_CODE = `"""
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
            try:
                conn.execute(text('CREATE EXTENSION IF NOT EXISTS "pgcrypto";'))
                conn.commit()
                logger.info("PostgreSQL extension 'pgcrypto' ensured.")
            except Exception as ext_err:
                logger.warning("Extension creation notice (may require superuser or already exists): %s", ext_err)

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
`;
