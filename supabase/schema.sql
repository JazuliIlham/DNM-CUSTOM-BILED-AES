-- DNMCUSTOM PostgreSQL Schema (Sesuai PRD Bagian 7 & 8)
-- Semua harga dalam Rupiah (INTEGER/BIGINT), waktu disimpan UTC (TIMESTAMPTZ)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('biled', 'laser', 'shroud', 'relay')),
  short_description TEXT NOT NULL DEFAULT '',
  box_contents JSONB NOT NULL DEFAULT '[]'::jsonb,
  electrical_notes TEXT NOT NULL DEFAULT '',
  installation_notes TEXT NOT NULL DEFAULT '',
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  unit_label TEXT NOT NULL CHECK (unit_label IN ('Satuan', 'Sepasang', 'Set', 'Pcs')),
  price INTEGER NOT NULL CHECK (price >= 0),
  weight_gram INTEGER NOT NULL DEFAULT 500 CHECK (weight_gram >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  stock_source_id UUID REFERENCES product_variants(id),
  stock_multiplier INTEGER NOT NULL DEFAULT 1 CHECK (stock_multiplier >= 1),
  install_fee INTEGER NOT NULL DEFAULT 0 CHECK (install_fee >= 0),
  supports_install BOOLEAN NOT NULL DEFAULT false,
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE product_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('product', 'low_beam', 'high_beam', 'installed', 'video')),
  url TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  vehicle_tag TEXT CHECK (vehicle_tag IN ('motor', 'mobil')),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE vehicle_compatibilities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('motor', 'mobil')),
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  year_start INTEGER NOT NULL,
  year_end INTEGER NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('plug_and_play', 'need_bracket', 'consult')),
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT UNIQUE NOT NULL,
  public_token TEXT UNIQUE NOT NULL,
  idempotency_key TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_wa TEXT NOT NULL,
  customer_email TEXT,
  shipping_address TEXT,
  shipping_courier TEXT,
  fulfillment_type TEXT NOT NULL CHECK (fulfillment_type IN ('delivery', 'pickup', 'workshop')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('manual_transfer', 'gateway')),
  subtotal_items INTEGER NOT NULL,
  total_install_fee INTEGER NOT NULL DEFAULT 0,
  shipping_cost INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL,
  order_status TEXT NOT NULL CHECK (order_status IN ('new', 'scheduled', 'packed', 'shipped', 'installed', 'completed', 'cancelled')),
  payment_status TEXT NOT NULL CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  tracking_number TEXT,
  payment_expires_at TIMESTAMPTZ NOT NULL,
  late_payment_flag BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  variant_id UUID NOT NULL REFERENCES product_variants(id),
  product_name TEXT NOT NULL,
  variant_name TEXT NOT NULL,
  unit_label TEXT NOT NULL,
  sku TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL,
  install_fee_per_unit INTEGER NOT NULL DEFAULT 0,
  is_install_package BOOLEAN NOT NULL DEFAULT false,
  line_total INTEGER NOT NULL
);

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('manual_transfer', 'gateway')),
  external_ref TEXT,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
  proof_url TEXT,
  proof_uploaded_at TIMESTAMPTZ,
  verified_by UUID,
  rejection_reason TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE workshop_slots (
  date DATE NOT NULL,
  session TEXT NOT NULL CHECK (session IN ('09:00-12:00', '13:30-16:30')),
  max_capacity INTEGER NOT NULL DEFAULT 2,
  is_closed BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (date, session)
);

CREATE TABLE installation_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  booking_date DATE NOT NULL,
  session TEXT NOT NULL CHECK (session IN ('09:00-12:00', '13:30-16:30')),
  vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('motor', 'mobil')),
  vehicle_brand TEXT NOT NULL,
  vehicle_model TEXT NOT NULL,
  vehicle_year TEXT NOT NULL,
  plate_number TEXT,
  status TEXT NOT NULL CHECK (status IN ('scheduled', 'in_progress', 'installed', 'cancelled')),
  qc_notes TEXT,
  technician_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE webhook_events (
  event_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  order_id UUID NOT NULL REFERENCES orders(id),
  payload_summary TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
  reference_number TEXT,
  processed_by UUID NOT NULL,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Trigger: batas kumulatif refund tidak boleh melebihi nominal yang dibayar (PRD 7.8 & 8)
CREATE OR REPLACE FUNCTION check_refund_limit() RETURNS TRIGGER AS $$
DECLARE
  paid_total INTEGER;
  refunded_total INTEGER;
BEGIN
  SELECT COALESCE(SUM(amount), 0) INTO paid_total
  FROM payments WHERE order_id = NEW.order_id AND status = 'paid';

  SELECT COALESCE(SUM(amount), 0) INTO refunded_total
  FROM refunds WHERE order_id = NEW.order_id AND status IN ('pending', 'processing', 'completed') AND id <> NEW.id;

  IF (refunded_total + NEW.amount) > paid_total THEN
    RAISE EXCEPTION 'Total refund melebihi nominal yang dibayar';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_refund_limit
BEFORE INSERT OR UPDATE ON refunds
FOR EACH ROW EXECUTE FUNCTION check_refund_limit();

CREATE TABLE staff_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'technician')),
  mfa_enabled BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE staff_sessions (
  token TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'technician')),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ
);

CREATE TABLE staff_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL,
  staff_name TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
