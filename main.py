"""
================================================================================
BarterX Production Orchestrator Backend (FastAPI + PostgreSQL + AI Match Engine)
================================================================================

This orchestrator unifies all BarterX sub-modules into a single production-ready
FastAPI application:
  1. database_setup.py      -> PostgreSQL tables, declarative models, connection pooling
  2. match_engine.py        -> Multi-party DFS trade loops, geospatial & AI sweeteners
  3. logistics_and_escrow.py -> Digital contracts, distance quotes, QR 2FA, webhooks

Key Architecture Features:
  - Robust CORS configuration supporting localhost & dynamic Vercel deployments.
  - Global Error Handling & Request Telemetry Middleware (RFC 7807 formatted).
  - Lifespan Startup/Shutdown hooks with automatic PostgreSQL schema verification.
  - Interactive OpenAPI/Swagger documentation at /docs and /redoc.
"""

from __future__ import annotations

import logging
import os
import re
import sys
import time
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any, Callable, Dict, List, Optional

import sqlalchemy as sa
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from fastapi import (
    APIRouter,
    Depends,
    FastAPI,
    HTTPException,
    Header,
    Path,
    Query,
    Request,
    Response,
    status,
)
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

# ==============================================================================
# SUB-MODULE IMPORTS
# ==============================================================================
try:
    from database_setup import (
        AccountTier,
        Base,
        DATABASE_URL,
        DeliveriesLogistics,
        DeliveryStatus,
        DigitalContract,
        EstimatedValueTier,
        HealthCheckResponse,
        HooksWishlist,
        IDVerificationStatus,
        Item,
        ItemCategory,
        ItemStatus,
        LoopType,
        PaymentStatus,
        SessionLocal,
        TableSchemaInfo,
        TradeLoop,
        TradeLoopStatus,
        User,
        engine,
        get_db,
        init_db,
    )
except ImportError as err:
    sys.exit(f"CRITICAL: Failed to import database_setup.py: {err}")

try:
    from match_engine import (
        MatchEngineResponse,
        TradeProposalRequest,
        TradeProposalResponse,
        haversine_distance_miles,
        router as match_router,
    )
except ImportError as err:
    sys.exit(f"CRITICAL: Failed to import match_engine.py: {err}")

try:
    from logistics_and_escrow import (
        ContractSignRequest,
        ContractSignResponse,
        HandshakeVerificationRequest,
        HandshakeVerificationResponse,
        LogisticsQuoteResponse,
        QRHandshakeEngine,
        WebhookPaymentPayload,
        WebhookPaymentResponse,
        router as logistics_router,
    )
except ImportError as err:
    sys.exit(f"CRITICAL: Failed to import logistics_and_escrow.py: {err}")


# ==============================================================================
# STRUCTURED LOGGING SETUP
# ==============================================================================
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(
    level=getattr(logging, LOG_LEVEL, logging.INFO),
    format="%(asctime)s [%(levelname)s] [%(name)s] [Req:%(process)d]: %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger("barterx.orchestrator")


# ==============================================================================
# LIFESPAN CONTEXT MANAGER (STARTUP & SHUTDOWN HOOKS)
# ==============================================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application Lifespan Event Manager.
    1. Startup: Verifies PostgreSQL connectivity and bootstraps database schema.
    2. Shutdown: Gracefully closes database connection pools.
    """
    logger.info("=" * 65)
    logger.info("  STARTING BARTERX UNIFIED BACKEND SERVER ENGINE")
    logger.info("=" * 65)
    logger.info(f"Target Database URL: {DATABASE_URL.split('@')[-1] if '@' in DATABASE_URL else 'Local SQLite/Postgres'}")

    # Step 1: Check Database Connectivity & Bootstrap Schema
    db_connected = False
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            db_connected = True
            logger.info("[✓] Database connection verified via 'SELECT 1'")

        # Create all tables if they do not exist
        init_db()
        registered_tables = list(Base.metadata.tables.keys())
        logger.info(f"[✓] Database schema verified. Active tables ({len(registered_tables)}): {', '.join(registered_tables)}")
    except Exception as exc:
        logger.error(f"[!] Database startup check encountered an issue: {exc}")
        logger.warning("[!] The app will start in degraded mode. Reconnecting automatically on incoming queries...")

    # Yield control to handle incoming HTTP requests
    yield

    # Step 2: Graceful Shutdown
    logger.info("=" * 65)
    logger.info("  SHUTTING DOWN BARTERX BACKEND ENGINE")
    logger.info("=" * 65)
    try:
        engine.dispose()
        logger.info("[✓] SQLAlchemy connection pool successfully disposed.")
    except Exception as exc:
        logger.error(f"[!] Error disposing database engine: {exc}")


# ==============================================================================
# FASTAPI APPLICATION INSTANTIATION
# ==============================================================================
app = FastAPI(
    title="BarterX Unified Engine API",
    description=(
        "Production-grade FastAPI orchestrator powering the BarterX money-free exchange platform. "
        "Integrates graph-based circular trade loop discovery, automated legal escrow contracts, "
        "two-factor QR handshake verification, and logistics cost simulation."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)


# ==============================================================================
# 1. PRODUCTION-READY CORS CONFIGURATION
# ==============================================================================
# Explicit origins for local development and production deployments
default_origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://localhost:8000",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
    "https://barterx.vercel.app",
    "https://barterx-app.vercel.app",
]

# Read custom origins from environment variable (comma-delimited)
env_origins = os.getenv("ALLOWED_ORIGINS", "")
if env_origins:
    additional_origins = [orig.strip() for orig in env_origins.split(",") if orig.strip()]
    default_origins.extend(additional_origins)

# Regex pattern matching any Vercel preview deployment (e.g., https://barter-*-your-team.vercel.app)
VERCEL_PREVIEW_REGEX = r"https:\/\/.*\.vercel\.app"

app.add_middleware(
    CORSMiddleware,
    allow_origins=default_origins,
    allow_origin_regex=VERCEL_PREVIEW_REGEX,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
    allow_headers=[
        "Authorization",
        "Content-Type",
        "Accept",
        "Origin",
        "User-Agent",
        "X-Requested-With",
        "X-Request-ID",
        "X-Signature",
        "Stripe-Signature",
    ],
    expose_headers=["X-Request-ID", "X-Response-Time", "Content-Range"],
    max_age=86400,  # Cache preflight requests for 24 hours
)


# ==============================================================================
# 2. REQUEST TELEMETRY & UNIFIED ERROR HANDLING MIDDLEWARE
# ==============================================================================
@app.middleware("http")
async def request_telemetry_and_error_middleware(request: Request, call_next: Callable):
    """
    Intercepts all incoming HTTP requests to:
      1. Assign a unique X-Request-ID for distributed tracing.
      2. Measure response processing latency.
      3. Gracefully intercept database and unhandled exceptions without crashing.
    """
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    start_time = time.perf_counter()

    try:
        response: Response = await call_next(request)
        process_time = (time.perf_counter() - start_time) * 1000.0
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Response-Time"] = f"{process_time:.2f}ms"
        return response

    except SQLAlchemyError as db_err:
        process_time = (time.perf_counter() - start_time) * 1000.0
        logger.error(f"[Req:{request_id}] Database Exception on {request.method} {request.url.path}: {db_err}", exc_info=True)
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "type": "urn:barterx:error:database",
                "title": "Database Transaction Failure",
                "status": 503,
                "detail": "A database persistence error occurred. Your transaction has been safely rolled back.",
                "request_id": request_id,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
            headers={"X-Request-ID": request_id, "X-Response-Time": f"{process_time:.2f}ms"},
        )

    except Exception as unhandled_err:
        process_time = (time.perf_counter() - start_time) * 1000.0
        logger.error(f"[Req:{request_id}] Unhandled Exception on {request.method} {request.url.path}: {unhandled_err}", exc_info=True)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "type": "urn:barterx:error:internal",
                "title": "Internal Server Error",
                "status": 500,
                "detail": "An unexpected error occurred while processing your request.",
                "request_id": request_id,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
            headers={"X-Request-ID": request_id, "X-Response-Time": f"{process_time:.2f}ms"},
        )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """
    Standardized handler for Pydantic input validation failures.
    """
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    logger.warning(f"[Req:{request_id}] Validation error on {request.method} {request.url.path}: {exc.errors()}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "type": "urn:barterx:error:validation",
            "title": "Invalid Request Parameters",
            "status": 422,
            "detail": exc.errors(),
            "request_id": request_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
        headers={"X-Request-ID": request_id},
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """
    Standardized handler for explicit HTTPExceptions.
    """
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "type": f"urn:barterx:error:http-{exc.status_code}",
            "title": "HTTP Request Error",
            "status": exc.status_code,
            "detail": exc.detail,
            "request_id": request_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
        headers={"X-Request-ID": request_id},
    )


# ==============================================================================
# 3. ROOT & HEALTHCHECK ENDPOINTS
# ==============================================================================
@app.get(
    "/",
    tags=["Root & System"],
    summary="BarterX Gateway Information",
)
def read_gateway_root():
    """
    Returns high-level metadata about the unified orchestrator and registered sub-modules.
    """
    return {
        "project": "BarterX",
        "tagline": "Seamless Swapping - Zero Money Multi-Party Barter Ecosystem",
        "version": "1.0.0",
        "status": "operational",
        "subsystems": {
            "database_layer": "PostgreSQL 14+ with Connection Pooling",
            "matching_engine": "Depth-First Search (DFS) 2-Way, 3-Way & 4-Way Circular Trade Loops",
            "logistics_layer": "Haversine Distance Estimator & Multi-Party Delivery Splitter",
            "escrow_security": "HMAC-SHA256 Two-Factor QR Handshake & Digital Title Contracts",
            "monetization": "Stripe / Flutterwave Webhook Gateway",
        },
        "documentation": {
            "swagger_ui": "/docs",
            "redoc": "/redoc",
            "openapi_json": "/openapi.json",
        },
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get(
    "/health",
    response_model=HealthCheckResponse,
    tags=["Root & System"],
    summary="Primary Health & Readiness Probe",
)
@app.get(
    "/api/health",
    response_model=HealthCheckResponse,
    tags=["Root & System"],
    summary="API Health Check Alias",
)
def health_check(db: Session = Depends(get_db)):
    """
    Executes a live roundtrip database ping (SELECT 1) and reports status.
    """
    db_connected = False
    try:
        db.execute(text("SELECT 1"))
        db_connected = True
    except Exception as err:
        logger.error(f"Healthcheck database ping failed: {err}")

    return HealthCheckResponse(
        status="healthy" if db_connected else "degraded",
        database_connected=db_connected,
        platform="BarterX Global Exchange",
        environment=os.getenv("ENV", "production"),
        timestamp=datetime.now(timezone.utc),
        active_tables=list(Base.metadata.tables.keys()),
    )


@app.get(
    "/api/v1/schema/tables",
    response_model=List[TableSchemaInfo],
    tags=["Database Schema"],
    summary="Inspect Registered PostgreSQL Tables",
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


# ==============================================================================
# 4. DIRECT MARKETPLACE CRUD & PERSISTENCE ROUTER
# ==============================================================================
marketplace_router = APIRouter(prefix="/api/marketplace", tags=["Marketplace Listings"])


class ItemCreateRequest(BaseModel):
    owner_id: uuid.UUID = Field(..., description="UUID of the listing owner")
    title: str = Field(..., min_length=3, max_length=255)
    description: str = Field(..., min_length=10)
    category: ItemCategory = Field(default=ItemCategory.VEHICLES)
    estimated_value_tier: EstimatedValueTier = Field(default=EstimatedValueTier.MID)
    condition: str = Field(default="Good", max_length=100)
    desired_trade_description: str = Field(..., min_length=3, max_length=500)
    preferred_categories: List[ItemCategory] = Field(default_factory=list)
    image_url: Optional[str] = Field(None)
    item_lat: Decimal = Field(..., ge=-90, le=90)
    item_lon: Decimal = Field(..., ge=-180, le=180)


class ItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    owner_id: uuid.UUID
    title: str
    description: str
    category: ItemCategory
    estimated_value_tier: EstimatedValueTier
    condition: str
    status: ItemStatus
    desired_trade_description: str
    is_boosted: bool
    created_at: datetime


@marketplace_router.get("/items", response_model=List[ItemResponse], summary="List all active marketplace items")
def list_marketplace_items(
    category: Optional[ItemCategory] = Query(None, description="Filter by item category"),
    is_boosted: Optional[bool] = Query(None, description="Filter by boosted listings"),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    """
    Fetches active marketplace listings with optional category and boost filters.
    """
    query = db.query(Item).filter(Item.status == ItemStatus.ACTIVE)
    if category:
        query = query.filter(Item.category == category)
    if is_boosted is not None:
        query = query.filter(Item.is_boosted == is_boosted)

    items = query.order_by(Item.is_boosted.desc(), Item.created_at.desc()).offset(offset).limit(limit).all()
    return items


@marketplace_router.post("/items", response_model=ItemResponse, status_code=status.HTTP_201_CREATED, summary="Create a new trade listing")
def create_marketplace_item(
    payload: ItemCreateRequest,
    db: Session = Depends(get_db),
):
    """
    Creates a new verified item listing in PostgreSQL.
    """
    # Verify owner exists
    owner = db.query(User).filter(User.id == payload.owner_id).first()
    if not owner:
        raise HTTPException(status_code=404, detail="Item owner user not found.")

    new_item = Item(
        id=uuid.uuid4(),
        owner_id=payload.owner_id,
        title=payload.title,
        description=payload.description,
        category=payload.category,
        estimated_value_tier=payload.estimated_value_tier,
        condition=payload.condition,
        desired_trade_description=payload.desired_trade_description,
        preferred_categories=[cat.value for cat in payload.preferred_categories],
        images=[payload.image_url] if payload.image_url else [],
        item_lat=payload.item_lat,
        item_lon=payload.item_lon,
        status=ItemStatus.ACTIVE,
        is_boosted=False,
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    logger.info(f"Created new marketplace item: '{new_item.title}' (ID: {new_item.id})")
    return new_item


# ==============================================================================
# 5. REGISTER AND MOUNT ALL SUB-MODULE ROUTERS
# ==============================================================================
# Match Engine Router: /api/matches/{user_id}, /api/matches/propose
app.include_router(match_router)

# Logistics & Escrow Router: /api/contracts/sign, /api/logistics/quote, /api/trade/verify-handshake, /api/payments/webhook
app.include_router(logistics_router)

# Marketplace CRUD Router: /api/marketplace/items
app.include_router(marketplace_router)


# ==============================================================================
# 6. STANDALONE SERVER EXECUTION ENTRYPOINT
# ==============================================================================
if __name__ == "__main__":
    import uvicorn

    server_host = os.getenv("HOST", "0.0.0.0")
    server_port = int(os.getenv("PORT", "8000"))

    print("\n" + "=" * 65)
    print("      BARTERX UNIFIED PRODUCTION ORCHESTRATOR SERVER")
    print("=" * 65)
    print(f"[*] Binding host: {server_host}:{server_port}")
    print(f"[*] Interactive Swagger UI: http://localhost:{server_port}/docs")
    print(f"[*] Redoc Documentation:   http://localhost:{server_port}/redoc")
    print(f"[*] Healthcheck Probe:     http://localhost:{server_port}/health")
    print("=" * 65 + "\n")

    uvicorn.run(
        "main.py:app",
        host=server_host,
        port=server_port,
        reload=os.getenv("ENV", "production").lower() == "development",
        log_level=LOG_LEVEL.lower(),
    )
