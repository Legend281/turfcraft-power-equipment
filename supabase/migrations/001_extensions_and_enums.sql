-- =============================================================================
-- 001_extensions_and_enums.sql
-- TurfCraft Power Equipment — Core PostgreSQL Extensions & Domain Enums
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Product & catalog enums
CREATE TYPE public.product_condition AS ENUM ('new', 'used', 'refurbished');
CREATE TYPE public.product_status AS ENUM ('draft', 'published', 'archived');
CREATE TYPE public.shipping_class AS ENUM ('parcel', 'freight_ltl', 'local_pickup_only');

-- Customer segmentation
CREATE TYPE public.customer_segment AS ENUM ('residential', 'commercial_fleet', 'municipal');

-- Decoupled financial vs. fulfillment order statuses
CREATE TYPE public.order_payment_status AS ENUM (
  'unpaid',
  'pending',
  'paid',
  'partially_refunded',
  'refunded',
  'failed',
  'expired'
);

CREATE TYPE public.order_fulfillment_status AS ENUM (
  'pending',
  'processing',
  'pdi_pending',
  'ready_to_pack',
  'shipped',
  'delivered',
  'cancelled'
);

CREATE TYPE public.payment_transaction_status AS ENUM (
  'initiated',
  'pending',
  'paid',
  'failed',
  'expired',
  'refunded'
);

-- Promotions, reviews, CMS, trade-ins, inventory ledger
CREATE TYPE public.coupon_discount_type AS ENUM ('percentage', 'fixed_cents');
CREATE TYPE public.review_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE public.content_status AS ENUM ('draft', 'published', 'archived');
CREATE TYPE public.trade_in_status AS ENUM ('new', 'reviewing', 'quoted', 'accepted', 'declined');
CREATE TYPE public.inventory_movement_type AS ENUM (
  'initial',
  'manual_adjustment',
  'order_sale',
  'order_cancel_restock',
  'purchase_order',
  'csv_import'
);
