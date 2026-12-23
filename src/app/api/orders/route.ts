import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import {
  withTransaction,
  getEffectiveStock,
  getWorkshopSlotAvailability,
  getTodayWIB,
} from '@/lib/store';
import type {
  FulfillmentType,
  PaymentMethod,
  WorkshopSession,
  OrderItem,
} from '@/lib/types';

const COURIER_BASE: Record<string, number> = {
  jne_reg: 18000,
  jnt_reg: 17000,
  sicepat_reg: 16000,
  instant_local: 25000,
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const idempotencyKey = String(body.idempotency_key || '').trim();
    const customerName = String(body.customer_name || '').trim();
    const customerWa = String(body.customer_wa || '').trim();
    const customerEmail = body.customer_email
      ? String(body.customer_email).trim()
      : undefined;
    const fulfillmentType = body.fulfillment_type as FulfillmentType;
    const paymentMethod = (body.payment_method || 'manual_transfer') as PaymentMethod;
    const shippingAddress = body.shipping_address
      ? String(body.shipping_address).trim()
      : undefined;
    const shippingCourier = body.shipping_courier
      ? String(body.shipping_courier).trim()
      : undefined;

    const itemsInput = Array.isArray(body.items) ? body.items : [];
    const bookingInput = body.booking || null;

    if (!idempotencyKey || !customerName || !customerWa || itemsInput.length === 0) {
      return NextResponse.json(
        { error: 'Nama, nomor WA, idempotency key, dan item keranjang wajib diisi' },
        { status: 400 }
      );
    }

    if (fulfillmentType === 'delivery' && (!shippingAddress || !shippingCourier)) {
      return NextResponse.json(
        { error: 'Alamat dan kurir wajib diisi untuk pengiriman' },
        { status: 400 }
      );
    }

    if (fulfillmentType === 'workshop') {
      if (
        !bookingInput ||
        !bookingInput.booking_date ||
        !bookingInput.session ||
        !bookingInput.vehicle_brand ||
        !bookingInput.vehicle_model ||
        !bookingInput.vehicle_year
      ) {
        return NextResponse.json(
          { error: 'Tanggal, sesi, dan data kendaraan wajib diisi untuk paket pasang' },
          { status: 400 }
        );
      }
      if (bookingInput.booking_date < getTodayWIB()) {
        return NextResponse.json(
          { error: 'Tanggal booking tidak boleh di masa lalu' },
          { status: 400 }
        );
      }
    }

    const result = await withTransaction((db) => {
      // FR-25 & TC-11: Idempotency key mencegah klik dua kali membuat dua pesanan
      const existingOrder = db.orders.find(
        (o) => o.idempotency_key === idempotencyKey
      );
      if (existingOrder) {
        return { status: 200, data: { order: existingOrder, idempotent: true } };
      }

      // Urutkan item berdasarkan variant_id (Aturan 7.2)
      const sortedItems = [...itemsInput].sort((a, b) =>
        String(a.variant_id).localeCompare(String(b.variant_id))
      );

      let subtotalItems = 0;
      let totalInstallFee = 0;
      let totalWeightGram = 0;
      const preparedItems: OrderItem[] = [];
      const orderId = crypto.randomUUID();

      // Validasi & hitung harga di server (FR-23)
      for (const item of sortedItems) {
        const qty = Number(item.quantity || 0);
        if (qty <= 0 || !Number.isInteger(qty)) {
          return { status: 400, data: { error: 'Jumlah item tidak valid' } };
        }
        const variant = db.variants.find(
          (v) => v.id === item.variant_id && v.is_active
        );
        if (!variant) {
          return { status: 404, data: { error: 'Varian produk tidak ditemukan' } };
        }
        const product = db.products.find(
          (p) => p.id === variant.product_id && p.is_active
        );
        if (!product) {
          return { status: 404, data: { error: 'Produk tidak aktif' } };
        }

        const effectiveStock = getEffectiveStock(db.variants, variant.id);
        if (effectiveStock < qty) {
          return {
            status: 409,
            data: {
              error: `Stok ${product.name} (${variant.name}) tidak mencukupi. Sisa: ${effectiveStock}`,
            },
          };
        }

        const isInstall =
          fulfillmentType === 'workshop' &&
          Boolean(item.is_install_package) &&
          variant.supports_install;
        const installFeePerUnit = isInstall ? variant.install_fee : 0;
        const lineTotal = (variant.price + installFeePerUnit) * qty;

        subtotalItems += variant.price * qty;
        totalInstallFee += installFeePerUnit * qty;
        totalWeightGram += variant.weight_gram * qty;

        preparedItems.push({
          id: crypto.randomUUID(),
          order_id: orderId,
          product_id: product.id,
          variant_id: variant.id,
          product_name: product.name,
          variant_name: variant.name,
          unit_label: variant.unit_label,
          sku: variant.sku,
          quantity: qty,
          unit_price: variant.price,
          install_fee_per_unit: installFeePerUnit,
          is_install_package: isInstall,
          line_total: lineTotal,
        });
      }

      // Cek kapasitas slot bengkel (Aturan 7.3 & TC-08)
      if (fulfillmentType === 'workshop' && bookingInput) {
        const avail = getWorkshopSlotAvailability(db, bookingInput.booking_date);
        const sessionInfo = avail.sessions.find(
          (s) => s.session === (bookingInput.session as WorkshopSession)
        );
        if (!sessionInfo || sessionInfo.is_closed || sessionInfo.remaining <= 0) {
          return {
            status: 409,
            data: {
              code: 'SLOT_FULL',
              error: 'Slot bengkel pada tanggal dan sesi tersebut sudah penuh atau tutup.',
            },
          };
        }
      }

      // Potong stok fisik secara atomik
      for (const item of preparedItems) {
        const variant = db.variants.find((v) => v.id === item.variant_id)!;
        const sourceId = variant.stock_source_id || variant.id;
        const sourceVariant = db.variants.find((v) => v.id === sourceId)!;
        sourceVariant.stock -= item.quantity * Math.max(1, variant.stock_multiplier);
      }

      // Hitung ongkir di server
      let shippingCost = 0;
      if (fulfillmentType === 'delivery' && shippingCourier) {
        const weightKg = Math.max(1, Math.ceil(totalWeightGram / 1000));
        const base = COURIER_BASE[shippingCourier] ?? 18000;
        shippingCost = base * weightKg;
      }

      const totalAmount = subtotalItems + totalInstallFee + shippingCost;
      const now = new Date();
      const expiresMs =
        paymentMethod === 'gateway' ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
      const paymentExpiresAt = new Date(now.getTime() + expiresMs).toISOString();
      const publicToken = crypto.randomBytes(16).toString('hex');
      const orderCode = `DNM-${now.toISOString().slice(2, 10).replace(/-/g, '')}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;

      const newOrder = {
        id: orderId,
        order_code: orderCode,
        public_token: publicToken,
        idempotency_key: idempotencyKey,
        customer_name: customerName,
        customer_wa: customerWa,
        customer_email: customerEmail,
        shipping_address: shippingAddress,
        shipping_courier: shippingCourier,
        fulfillment_type: fulfillmentType,
        payment_method: paymentMethod,
        subtotal_items: subtotalItems,
        total_install_fee: totalInstallFee,
        shipping_cost: shippingCost,
        total_amount: totalAmount,
        order_status: 'new' as const,
        payment_status: 'pending' as const,
        payment_expires_at: paymentExpiresAt,
        late_payment_flag: false,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      };

      db.orders.push(newOrder);
      db.order_items.push(...preparedItems);
      db.payments.push({
        id: crypto.randomUUID(),
        order_id: orderId,
        method: paymentMethod,
        external_ref: orderCode,
        amount: totalAmount,
        status: 'pending',
        created_at: now.toISOString(),
      });

      if (fulfillmentType === 'workshop' && bookingInput) {
        db.bookings.push({
          id: crypto.randomUUID(),
          order_id: orderId,
          booking_date: bookingInput.booking_date,
          session: bookingInput.session,
          vehicle_type: bookingInput.vehicle_type || 'motor',
          vehicle_brand: String(bookingInput.vehicle_brand),
          vehicle_model: String(bookingInput.vehicle_model),
          vehicle_year: String(bookingInput.vehicle_year),
          plate_number: bookingInput.plate_number
            ? String(bookingInput.plate_number)
            : undefined,
          status: 'scheduled',
          created_at: now.toISOString(),
          updated_at: now.toISOString(),
        });
      }

      db.analytics_events.push({
        id: crypto.randomUUID(),
        event_name: 'order_created',
        metadata: {
          order_code: orderCode,
          fulfillment_type: fulfillmentType,
          total_amount: totalAmount,
        },
        created_at: now.toISOString(),
      });

      return { status: 201, data: { order: newOrder, idempotent: false } };
    });

    return NextResponse.json(result.data, { status: result.status });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses pesanan' }, { status: 500 });
  }
}
