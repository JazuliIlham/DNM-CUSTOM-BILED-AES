import fs from 'fs';
import path from 'path';
import type {
  Product,
  ProductVariant,
  ProductMedia,
  VehicleCompatibility,
  Order,
  OrderItem,
  Payment,
  InstallationBooking,
  WorkshopSlot,
  WebhookEvent,
  Refund,
  StaffUser,
  StaffSession,
  StaffAuditLog,
  AnalyticsEvent,
  WorkshopSession,
  Customer,
  CustomerSession,
  ProductReview,
} from './types';
import {
  SEED_PRODUCTS,
  SEED_VARIANTS,
  SEED_MEDIA,
  SEED_COMPATIBILITIES,
  SEED_STAFF,
  SEED_SLOTS,
} from './seed';

export interface DatabaseState {
  products: Product[];
  variants: ProductVariant[];
  media: ProductMedia[];
  compatibilities: VehicleCompatibility[];
  orders: Order[];
  order_items: OrderItem[];
  payments: Payment[];
  bookings: InstallationBooking[];
  workshop_slots: WorkshopSlot[];
  webhook_events: WebhookEvent[];
  refunds: Refund[];
  staff_users: StaffUser[];
  staff_sessions: StaffSession[];
  audit_logs: StaffAuditLog[];
  analytics_events: AnalyticsEvent[];
  customers: Customer[];
  customer_sessions: CustomerSession[];
  reviews: ProductReview[];
}

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'dnmcustom-db.json');

let lockQueue: Promise<void> = Promise.resolve();

function createInitialState(): DatabaseState {
  return {
    products: structuredClone(SEED_PRODUCTS),
    variants: structuredClone(SEED_VARIANTS),
    media: structuredClone(SEED_MEDIA),
    compatibilities: structuredClone(SEED_COMPATIBILITIES),
    orders: [],
    order_items: [],
    payments: [],
    bookings: [],
    workshop_slots: structuredClone(SEED_SLOTS),
    webhook_events: [],
    refunds: [],
    staff_users: structuredClone(SEED_STAFF),
    staff_sessions: [],
    audit_logs: [],
    analytics_events: [],
    customers: [],
    customer_sessions: [],
    reviews: [],
  };
}

export function readDb(): DatabaseState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialState();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  const parsed = JSON.parse(raw) as DatabaseState;
  if (!parsed.customers) parsed.customers = [];
  if (!parsed.customer_sessions) parsed.customer_sessions = [];
  if (!parsed.reviews) parsed.reviews = [];
  return parsed;
}

export function writeDb(state: DatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

/**
 * Mutex lock untuk mensimulasikan transaksi database atomik (row lock + advisory lock)
 */
export async function withTransaction<T>(
  fn: (db: DatabaseState) => Promise<T> | T
): Promise<T> {
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const prev = lockQueue;
  lockQueue = prev.then(() => next);
  await prev;

  try {
    const db = readDb();
    const result = await fn(db);
    writeDb(db);
    return result;
  } finally {
    release();
  }
}

export function getEffectiveStock(
  variants: ProductVariant[],
  variantId: string
): number {
  const variant = variants.find((v) => v.id === variantId);
  if (!variant) return 0;
  const sourceId = variant.stock_source_id || variant.id;
  const source = variants.find((v) => v.id === sourceId);
  if (!source) return 0;
  return Math.floor(source.stock / Math.max(1, variant.stock_multiplier));
}

export function getTodayWIB(): string {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 10);
}

export function getWorkshopSlotAvailability(
  db: DatabaseState,
  date: string
): {
  date: string;
  is_past: boolean;
  sessions: Array<{
    session: WorkshopSession;
    capacity: number;
    booked: number;
    remaining: number;
    is_closed: boolean;
  }>;
} {
  const todayWib = getTodayWIB();
  const isPast = date < todayWib;
  const sessionsList: WorkshopSession[] = ['09:00-12:00', '13:30-16:30'];

  const sessions = sessionsList.map((session) => {
    const slotConfig = db.workshop_slots.find(
      (s) => s.date === date && s.session === session
    );
    const capacity = slotConfig?.max_capacity ?? 2;
    const isClosed = slotConfig?.is_closed ?? false;
    const booked = db.bookings.filter(
      (b) =>
        b.booking_date === date &&
        b.session === session &&
        (b.status === 'scheduled' || b.status === 'in_progress')
    ).length;
    const remaining = isPast || isClosed ? 0 : Math.max(0, capacity - booked);
    return {
      session,
      capacity,
      booked,
      remaining,
      is_closed: isClosed,
    };
  });

  return { date, is_past: isPast, sessions };
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatWIB(isoString: string): string {
  return (
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(isoString)) + ' WIB'
  );
}
