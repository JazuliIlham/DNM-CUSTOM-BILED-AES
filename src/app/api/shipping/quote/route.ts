import { NextRequest, NextResponse } from 'next/server';

const COURIER_RATES: Record<string, { name: string; basePerKg: number; eta: string }> = {
  jne_reg: { name: 'JNE Reguler', basePerKg: 18000, eta: '2-3 hari' },
  jnt_reg: { name: 'J&T Express', basePerKg: 17000, eta: '2-3 hari' },
  sicepat_reg: { name: 'SiCepat REG', basePerKg: 16000, eta: '2-3 hari' },
  instant_local: { name: 'Kurir Instan (Area Bengkel)', basePerKg: 25000, eta: 'Hari ini' },
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const totalWeightGram = Number(body.total_weight_gram || 1000);
    const weightKg = Math.max(1, Math.ceil(totalWeightGram / 1000));

    const quotes = Object.entries(COURIER_RATES).map(([code, info]) => ({
      code,
      name: info.name,
      eta: info.eta,
      cost: info.basePerKg * weightKg,
    }));

    return NextResponse.json({ weight_kg: weightKg, quotes });
  } catch {
    return NextResponse.json({ error: 'Input tidak valid' }, { status: 400 });
  }
}
