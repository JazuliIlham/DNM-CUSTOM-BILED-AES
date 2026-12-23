export type ProductCategory = 'biled' | 'laser' | 'shroud' | 'relay';

export type MediaType = 'product' | 'low_beam' | 'high_beam' | 'installed' | 'video';

export type CompatibilityLevel = 'plug_and_play' | 'need_bracket' | 'consult';

export type OrderStatus =
  | 'new'
  | 'scheduled'
  | 'packed'
  | 'shipped'
  | 'installed'
  | 'completed'
  | 'cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type BookingStatus = 'scheduled' | 'in_progress' | 'installed' | 'cancelled';

export type RefundStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

export type FulfillmentType = 'delivery' | 'pickup' | 'workshop';

export type PaymentMethod = 'manual_transfer' | 'gateway';

export type WorkshopSession = '09:00-12:00' | '13:30-16:30';

export type StaffRole = 'admin' | 'technician';

export interface ProductSpecs {
  // Optik
  lens_size_inch?: string;
  lens_type?: string;
  cutoff_type?: string;
  color_temp_kelvin?: string;
  // Kelistrikan
  voltage?: string;
  low_beam_watt?: string;
  high_beam_watt?: string;
  driver_type?: string;
  // Fisik
  cooling?: string;
  waterproof_rating?: string;
  dimensions?: string;
  weight_gram?: number;
  // Penjualan
  warranty_period?: string;
  highlights?: string[];
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  short_description: string;
  box_contents: string[];
  electrical_notes: string;
  installation_notes: string;
  specs: ProductSpecs;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  name: string;
  unit_label: 'Satuan' | 'Sepasang' | 'Set' | 'Pcs';
  price: number; // Rupiah bulat
  weight_gram: number;
  stock: number; // Stok fisik jika stock_source_id null
  stock_source_id?: string | null; // Mengacu ke varian fisik utama (aturan 7.2)
  stock_multiplier: number; // 1 untuk Satuan, 2 untuk Sepasang
  install_fee: number; // Biaya jasa pasang per unit jual (0 jika tidak mendukung)
  supports_install: boolean;
  is_default: boolean;
  is_active: boolean;
}

export interface ProductMedia {
  id: string;
  product_id: string;
  type: MediaType;
  url: string;
  caption: string;
  vehicle_tag?: 'motor' | 'mobil';
  sort_order: number;
}

export interface VehicleCompatibility {
  id: string;
  product_id: string;
  vehicle_type: 'motor' | 'mobil';
  brand: string;
  model: string;
  year_start: number;
  year_end: number;
  level: CompatibilityLevel;
  notes: string;
}

export interface Order {
  id: string;
  order_code: string;
  public_token: string;
  idempotency_key: string;
  customer_name: string;
  customer_wa: string;
  customer_email?: string;
  shipping_address?: string;
  shipping_courier?: string;
  fulfillment_type: FulfillmentType;
  payment_method: PaymentMethod;
  subtotal_items: number;
  total_install_fee: number;
  shipping_cost: number;
  total_amount: number;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  tracking_number?: string;
  payment_expires_at: string;
  late_payment_flag: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  product_name: string;
  variant_name: string;
  unit_label: string;
  sku: string;
  quantity: number;
  unit_price: number;
  install_fee_per_unit: number;
  is_install_package: boolean;
  line_total: number;
}

export interface Payment {
  id: string;
  order_id: string;
  method: PaymentMethod;
  external_ref?: string;
  amount: number;
  status: PaymentStatus;
  proof_url?: string;
  proof_uploaded_at?: string;
  verified_by?: string;
  rejection_reason?: string;
  paid_at?: string;
  created_at: string;
}

export interface InstallationBooking {
  id: string;
  order_id: string;
  booking_date: string; // YYYY-MM-DD (WIB)
  session: WorkshopSession;
  vehicle_type: 'motor' | 'mobil';
  vehicle_brand: string;
  vehicle_model: string;
  vehicle_year: string;
  plate_number?: string;
  status: BookingStatus;
  qc_notes?: string;
  technician_id?: string;
  created_at: string;
  updated_at: string;
}

export interface WorkshopSlot {
  date: string; // YYYY-MM-DD
  session: WorkshopSession;
  max_capacity: number; // default 2 bay
  is_closed: boolean;
}

export interface WebhookEvent {
  event_id: string;
  provider: string;
  order_id: string;
  payload_summary: string;
  processed_at: string;
}

export interface Refund {
  id: string;
  order_id: string;
  amount: number;
  reason: string;
  status: RefundStatus;
  reference_number?: string;
  processed_by: string;
  processed_at?: string;
  created_at: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: StaffRole;
  mfa_enabled: boolean;
  is_active: boolean;
  created_at: string;
}

export interface StaffSession {
  token: string;
  user_id: string;
  role: StaffRole;
  expires_at: string;
  revoked_at?: string;
}

export interface StaffAuditLog {
  id: string;
  staff_id: string;
  staff_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
  created_at: string;
}

export interface SavedVehicle {
  id: string;
  vehicle_type: 'motor' | 'mobil';
  brand: string;
  model: string;
  year: string;
  plate_number?: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  wa_number: string;
  password_hash: string;
  saved_address?: string;
  saved_vehicles?: SavedVehicle[];
  wishlist?: string[];
  created_at: string;
}

export interface CustomerSession {
  token: string;
  customer_id: string;
  expires_at: string;
}

export interface ProductReview {
  id: string;
  product_id: string;
  customer_name: string;
  vehicle_info: string;
  rating: number; // 1-5
  comment: string;
  created_at: string;
}

export interface AnalyticsEvent {
  id: string;
  event_name:
    | 'view_product'
    | 'check_compatibility'
    | 'add_to_cart'
    | 'begin_checkout'
    | 'order_created'
    | 'payment_paid'
    | 'click_whatsapp';
  metadata: Record<string, string | number | boolean>;
  created_at: string;
}
