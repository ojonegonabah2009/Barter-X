-- ==============================================================================
-- BarterX Global Platform - Complete Production Database Schema
-- Engine: PostgreSQL 14+
-- Architecture: High-throughput, distributed-ready, money-free global bartering
-- File: SCHEMA.sql
-- ==============================================================================

-- Enable cryptographic functions for UUIDv4 generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Clean drop for idempotency in migrations/setup (optional safety)
-- DROP SCHEMA public CASCADE; CREATE SCHEMA public;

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
