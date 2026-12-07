'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ShoppingBag,
  Wallet,
  Droplets,
  Truck,
} from 'lucide-react';

const STORAGE_ORDERS_KEY = 'galonku_orders_v1';
const STORAGE_PRODUCTS_KEY = 'galonku_products_v1';

interface OrderRecord {
  id: string;
  product: string;
  brand: 'aqua' | 'leminerale' | 'cleo' | 'vit';
  qty: number;
  total: number;
  status: string;
}

interface ProductStockRecord {
  name: string;
  brand: 'aqua' | 'leminerale' | 'cleo' | 'vit';
  stock: number;
  price: number;
}

type ChartPeriod = 'hari' | '7hari' | '30hari';

const CHART_VARIANTS: Record<
  ChartPeriod,
  {
    subtitle: string;
    peakBadge: string;
    peakXPercent: string;
    areaPath: string;
    linePath: string;
    bars: { x: number; y: number; width: number; height: number; color: string; opacity: number }[];
    points: { cx: number; cy: number; label: string; info: string }[];
    xLabels: { text: string; highlight?: boolean }[];
    bottomStats: { label: string; value: string; colorClass: string }[];
  }
> = {
  hari: {
    subtitle: 'Distribusi lonjakan pengantaran galon jam sibuk (08:00 - 18:00 WIB)',
    peakBadge: '13:00 Puncak Pesanan • 9 Galon / jam • Rp 162.000',
    peakXPercent: '43%',
    areaPath:
      'M 20 120 C 70 100, 110 80, 150 75 C 190 70, 220 20, 260 20 C 300 20, 330 110, 370 110 C 420 110, 460 50, 500 45 C 540 40, 570 30, 580 25 L 580 160 L 20 160 Z',
    linePath:
      'M 20 120 C 70 100, 110 80, 150 75 C 190 70, 220 20, 260 20 C 300 20, 330 110, 370 110 C 420 110, 460 50, 500 45 C 540 40, 570 30, 580 25',
    bars: [
      { x: 50, y: 100, width: 8, height: 40, color: '#3B82F6', opacity: 0.3 },
      { x: 110, y: 80, width: 8, height: 60, color: '#3B82F6', opacity: 0.4 },
      { x: 170, y: 70, width: 8, height: 70, color: '#3B82F6', opacity: 0.5 },
      { x: 255, y: 25, width: 10, height: 115, color: '#2563EB', opacity: 1 },
      { x: 310, y: 90, width: 8, height: 50, color: '#3B82F6', opacity: 0.4 },
      { x: 366, y: 105, width: 8, height: 35, color: '#3B82F6', opacity: 0.3 },
      { x: 430, y: 55, width: 8, height: 85, color: '#00C49F', opacity: 0.7 },
      { x: 496, y: 45, width: 8, height: 95, color: '#00C49F', opacity: 0.85 },
    ],
    points: [
      { cx: 150, cy: 75, label: '10:00 WIB', info: '5 Galon • Rp 90.000' },
      { cx: 260, cy: 20, label: '13:00 WIB', info: '9 Galon • Rp 162.000' },
      { cx: 370, cy: 110, label: '15:00 WIB', info: '3 Galon • Rp 54.000' },
      { cx: 500, cy: 45, label: '17:00 WIB', info: '7 Galon • Rp 126.000' },
    ],
    xLabels: [
      { text: '08:00' },
      { text: '09:30' },
      { text: '10:00' },
      { text: '11:00' },
      { text: '12:00' },
      { text: '13:00', highlight: true },
      { text: '14:00' },
      { text: '15:00' },
      { text: '16:30' },
      { text: '17:30' },
      { text: '18:00' },
    ],
    bottomStats: [
      { label: 'Aqua 19L Dominan', value: '58.3% Total Order', colorClass: 'text-slate-800' },
      { label: 'Rute Pengiriman Cepat', value: 'Radius 2.4 KM', colorClass: 'text-blue-600' },
      { label: 'Pembayaran Non-Tunai', value: '82% Via QRIS & Transfer', colorClass: 'text-emerald-600' },
    ],
  },
  '7hari': {
    subtitle: 'Perbandingan performa volume pesanan & omzet 7 hari terakhir (Senin - Minggu)',
    peakBadge: 'Sabtu Puncak Mingguan • 64 Galon • Rp 1.152.000',
    peakXPercent: '78%',
    areaPath:
      'M 20 110 C 70 105, 95 85, 115 85 C 165 85, 185 95, 210 95 C 255 95, 280 65, 305 65 C 350 65, 375 50, 400 50 C 445 50, 470 18, 495 18 C 535 18, 560 35, 580 35 L 580 160 L 20 160 Z',
    linePath:
      'M 20 110 C 70 105, 95 85, 115 85 C 165 85, 185 95, 210 95 C 255 95, 280 65, 305 65 C 350 65, 375 50, 400 50 C 445 50, 470 18, 495 18 C 535 18, 560 35, 580 35',
    bars: [
      { x: 16, y: 110, width: 10, height: 35, color: '#3B82F6', opacity: 0.35 },
      { x: 110, y: 85, width: 10, height: 60, color: '#3B82F6', opacity: 0.45 },
      { x: 205, y: 95, width: 10, height: 50, color: '#3B82F6', opacity: 0.4 },
      { x: 300, y: 65, width: 10, height: 80, color: '#3B82F6', opacity: 0.6 },
      { x: 395, y: 50, width: 10, height: 95, color: '#00C49F', opacity: 0.75 },
      { x: 490, y: 18, width: 12, height: 127, color: '#2563EB', opacity: 1 },
      { x: 574, y: 35, width: 10, height: 110, color: '#00C49F', opacity: 0.85 },
    ],
    points: [
      { cx: 20, cy: 110, label: 'Senin', info: '38 Galon • Rp 684.000' },
      { cx: 115, cy: 85, label: 'Selasa', info: '44 Galon • Rp 792.000' },
      { cx: 210, cy: 95, label: 'Rabu', info: '41 Galon • Rp 738.000' },
      { cx: 305, cy: 65, label: 'Kamis', info: '49 Galon • Rp 882.000' },
      { cx: 400, cy: 50, label: 'Jumat', info: '54 Galon • Rp 972.000' },
      { cx: 495, cy: 18, label: 'Sabtu', info: '64 Galon • Rp 1.152.000' },
      { cx: 580, cy: 35, label: 'Minggu', info: '58 Galon • Rp 1.044.000' },
    ],
    xLabels: [
      { text: 'Senin' },
      { text: 'Selasa' },
      { text: 'Rabu' },
      { text: 'Kamis' },
      { text: 'Jumat' },
      { text: 'Sabtu', highlight: true },
      { text: 'Minggu' },
    ],
    bottomStats: [
      { label: 'Total Omzet 7 Hari', value: 'Rp 6.264.000 (348 Galon)', colorClass: 'text-slate-800' },
      { label: 'Rata-rata Harian', value: '49.7 Galon / Hari', colorClass: 'text-blue-600' },
      { label: 'Pertumbuhan Mingguan', value: '↗ +16.4% vs Pekan Lalu', colorClass: 'text-emerald-600' },
    ],
  },
  '30hari': {
    subtitle: 'Akumulasi pertumbuhan penjualan bulanan Depo JKT-04 per pekan (30 hari terakhir)',
    peakBadge: 'Pekan ke-4 Tertinggi • 412 Galon • Rp 7.416.000',
    peakXPercent: '82%',
    areaPath:
      'M 20 130 C 90 122, 140 100, 205 95 C 275 88, 330 62, 395 55 C 460 48, 520 22, 580 18 L 580 160 L 20 160 Z',
    linePath:
      'M 20 130 C 90 122, 140 100, 205 95 C 275 88, 330 62, 395 55 C 460 48, 520 22, 580 18',
    bars: [
      { x: 16, y: 130, width: 14, height: 15, color: '#3B82F6', opacity: 0.35 },
      { x: 105, y: 112, width: 14, height: 33, color: '#3B82F6', opacity: 0.45 },
      { x: 198, y: 95, width: 14, height: 50, color: '#3B82F6', opacity: 0.55 },
      { x: 295, y: 74, width: 14, height: 71, color: '#00C49F', opacity: 0.65 },
      { x: 388, y: 55, width: 14, height: 90, color: '#00C49F', opacity: 0.8 },
      { x: 482, y: 34, width: 14, height: 111, color: '#2563EB', opacity: 0.9 },
      { x: 570, y: 18, width: 14, height: 127, color: '#2563EB', opacity: 1 },
    ],
    points: [
      { cx: 20, cy: 130, label: 'Pekan 1', info: '295 Galon • Rp 5.310.000' },
      { cx: 205, cy: 95, label: 'Pekan 2', info: '338 Galon • Rp 6.084.000' },
      { cx: 395, cy: 55, label: 'Pekan 3', info: '375 Galon • Rp 6.750.000' },
      { cx: 580, cy: 18, label: 'Pekan 4', info: '412 Galon • Rp 7.416.000' },
    ],
    xLabels: [
      { text: 'Hari 1' },
      { text: 'Hari 5' },
      { text: 'Hari 10' },
      { text: 'Hari 15' },
      { text: 'Hari 20' },
      { text: 'Hari 25' },
      { text: 'Hari 30', highlight: true },
    ],
    bottomStats: [
      { label: 'Total Omzet 30 Hari', value: 'Rp 25.560.000 (1.420 Galon)', colorClass: 'text-slate-800' },
      { label: 'Pelanggan Berlangganan', value: '128 Pelanggan Aktif', colorClass: 'text-blue-600' },
      { label: 'Margin Keuntungan Bersih', value: '↗ +21.8% Bulan Ini', colorClass: 'text-emerald-600' },
    ],
  },
};

const DEFAULT_ORDERS_DATA: OrderRecord[] = [
  { id: '#ORD-8824', product: '2x Aqua 19L Refill', brand: 'aqua', qty: 2, total: 36000, status: 'diproses' },
  { id: '#ORD-8823', product: '1x Le Minerale 15L', brand: 'leminerale', qty: 1, total: 17000, status: 'diantar' },
  { id: '#ORD-8822', product: '3x Aqua 19L Refill', brand: 'aqua', qty: 3, total: 54000, status: 'diantar' },
  { id: '#ORD-8821', product: '3x Aqua 19L Refill', brand: 'aqua', qty: 3, total: 54000, status: 'selesai' },
  { id: '#ORD-8820', product: '4x Aqua 19L Refill', brand: 'aqua', qty: 4, total: 72000, status: 'selesai' },
];

const DEFAULT_PRODUCTS_STOCK: ProductStockRecord[] = [
  { name: 'Aqua 19L', brand: 'aqua', stock: 140, price: 18000 },
  { name: 'Le Minerale 15L', brand: 'leminerale', stock: 80, price: 17000 },
  { name: 'Cleo 19L', brand: 'cleo', stock: 80, price: 16000 },
  { name: 'Vit 19L', brand: 'vit', stock: 35, price: 15000 },
];

const formatRupiah = (angka: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(angka || 0);
};

function detectBrand(text: string): 'aqua' | 'leminerale' | 'cleo' | 'vit' {
  const lower = (text || '').toLowerCase();
  if (lower.includes('minerale')) return 'leminerale';
  if (lower.includes('cleo')) return 'cleo';
  if (lower.includes('vit')) return 'vit';
  return 'aqua';
}

function extractQty(text: string, fallback = 1): number {
  const match = String(text || '').match(/(\d+)\s*x/i) || String(text || '').match(/\((\d+)\s*(?:galon|x)/i);
  return match ? Number(match[1]) : fallback;
}

export default function RingkasanOperasionalPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://galonku-web-backend-production.up.railway.app';

  const [chartTab, setChartTab] = useState<ChartPeriod>('hari');
  const [hoveredPoint, setHoveredPoint] = useState<{ label: string; info: string } | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>(DEFAULT_ORDERS_DATA);
  const [productStocks, setProductStocks] = useState<ProductStockRecord[]>(DEFAULT_PRODUCTS_STOCK);

  const loadLocalSync = useCallback(() => {
    try {
      const savedProductsRaw = localStorage.getItem(STORAGE_PRODUCTS_KEY);
      if (savedProductsRaw) {
        const parsedProducts = JSON.parse(savedProductsRaw);
        if (Array.isArray(parsedProducts) && parsedProducts.length > 0) {
          setProductStocks(
            parsedProducts.map((p: any) => ({
              name: p.name || 'Galon',
              brand: detectBrand(p.name || ''),
              stock: Number(p.stock ?? 0),
              price: Number(String(p.price || '18000').replace(/\D/g, '')) || 18000,
            }))
          );
        }
      }

      const savedOrdersRaw = localStorage.getItem(STORAGE_ORDERS_KEY);
      if (savedOrdersRaw) {
        const parsedOrders = JSON.parse(savedOrdersRaw);
        if (Array.isArray(parsedOrders) && parsedOrders.length > 0) {
          const mappedLocal: OrderRecord[] = parsedOrders.map((o: any, idx: number) => {
            const prodText = o.product || o.produk || 'Aqua 19L Refill';
            const qty = Number(o.jumlah || extractQty(prodText, 1));
            const rawTotal =
              typeof o.total === 'number'
                ? o.total
                : Number(String(o.total || o.totalAmount || '0').replace(/\D/g, '')) || qty * 18000;

            return {
              id: String(o.id || `#ORD-${9000 + idx}`),
              product: prodText,
              brand: detectBrand(prodText),
              qty,
              total: rawTotal,
              status: String(o.status || 'diproses').toLowerCase(),
            };
          });
          setOrders(mappedLocal);
        }
      }
    } catch {
      // Abaikan jika JSON storage kosong/tidak valid
    }
  }, []);

  const fetchBackendData = useCallback(async () => {
    loadLocalSync();

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (!token) return;

      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };

      const [ordersRes, productsRes] = await Promise.allSettled([
        fetch(`${API_URL}/orders/manage/all`, { headers }),
        fetch(`${API_URL}/products`, { headers }),
      ]);

      if (ordersRes.status === 'fulfilled' && ordersRes.value.ok) {
        const ordersJson = await ordersRes.value.json();
        const rawList = Array.isArray(ordersJson.data) ? ordersJson.data : [];
        if (rawList.length > 0) {
          const mappedOrders: OrderRecord[] = rawList.map((item: any) => {
            const prodName = item.productSummary || item.items?.[0]?.product?.name || 'Aqua 19L Refill';
            const totalQty =
              Array.isArray(item.items) && item.items.length > 0
                ? item.items.reduce((sum: number, it: any) => sum + Number(it.quantity || 1), 0)
                : extractQty(prodName, 1);

            return {
              id: `#ORD-${item.id}`,
              product: prodName,
              brand: detectBrand(prodName),
              qty: totalQty,
              total: Number(item.totalAmount ?? item.total_amount ?? item.total_price ?? 0),
              status: String(item.status || 'diproses').toLowerCase(),
            };
          });
          setOrders(mappedOrders);
        }
      }

      if (productsRes.status === 'fulfilled' && productsRes.value.ok) {
        const prodJson = await productsRes.value.json();
        const rawProds = Array.isArray(prodJson) ? prodJson : prodJson.data || [];
        if (rawProds.length > 0) {
          const savedLocalRaw = localStorage.getItem(STORAGE_PRODUCTS_KEY);
          const savedLocal = savedLocalRaw ? JSON.parse(savedLocalRaw) : [];

          setProductStocks(
            rawProds.map((p: any) => {
              const localMatch = Array.isArray(savedLocal)
                ? savedLocal.find(
                    (sp: any) => String(sp.name || '').toLowerCase() === String(p.name || '').toLowerCase()
                  )
                : null;
              return {
                name: p.name,
                brand: detectBrand(p.name),
                stock: localMatch ? Number(localMatch.stock) : Number(p.stock ?? 0),
                price: Number(p.price ?? 18000),
              };
            })
          );
        }
      }
    } catch (error) {
      console.error('Gagal menyinkronkan data operasional:', error);
    }
  }, [API_URL, loadLocalSync]);

  useEffect(() => {
    fetchBackendData();

    const handleStorageChange = () => loadLocalSync();
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('galonku:order-created', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('galonku:order-created', handleStorageChange);
    };
  }, [fetchBackendData, loadLocalSync]);

  const analytics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'dibatalkan');
    const totalPesanan = validOrders.length;
    const totalPendapatan = validOrders.reduce((acc, o) => acc + o.total, 0);
    const totalSisaStok = productStocks.reduce((acc, p) => acc + p.stock, 0);

    const byBrand = {
      aqua: { qty: 0, revenue: 0 },
      leminerale: { qty: 0, revenue: 0 },
      cleo: { qty: 0, revenue: 0 },
      vit: { qty: 0, revenue: 0 },
    };

    validOrders.forEach((o) => {
      byBrand[o.brand].qty += o.qty;
      byBrand[o.brand].revenue += o.total;
    });

    const totalGalonTerjual =
      byBrand.aqua.qty + byBrand.leminerale.qty + byBrand.cleo.qty + byBrand.vit.qty;

    const pct = (qty: number) =>
      totalGalonTerjual > 0 ? Math.round((qty / totalGalonTerjual) * 100) : 0;

    return {
      totalPesanan,
      totalPendapatan,
      totalSisaStok,
      isLowStock: totalSisaStok < 20,
      totalGalonTerjual,
      byBrand,
      pctAqua: pct(byBrand.aqua.qty),
      pctLeMinerale: pct(byBrand.leminerale.qty),
      pctCleo: pct(byBrand.cleo.qty),
      pctVit: pct(byBrand.vit.qty),
    };
  }, [orders, productStocks]);

  const activeChart = CHART_VARIANTS[chartTab];

  return (
    <main className="w-full bg-[#F8FAFC] min-h-screen p-6 pt-4 font-sans text-slate-800">
      {/* 1. HEADER HALAMAN */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="text-[11px] font-bold text-blue-600 uppercase tracking-wider mb-0.5 h-4">
            Depo Kebayoran Lama • ID DEPO: JKT-04
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight leading-tight">
            Ringkasan Operasional Hari Ini
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Pantau status pasokan galon, armada kurir motor, dan kelancaran order real-time.
          </p>
        </div>
      </div>

      {/* 2. TOP 4 KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Card 1: Total Pesanan */}
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TOTAL PESANAN HARI INI</span>
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                <ShoppingBag className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900">{analytics.totalPesanan}</span>
              <span className="text-xs font-medium text-slate-500">Pesanan</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center text-[11px]">
            <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md font-semibold">
              ↗ {analytics.totalGalonTerjual} galon terjual hari ini
            </span>
          </div>
        </div>

        {/* Card 2: Total Pendapatan */}
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TOTAL PENDAPATAN</span>
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-1">
              <span className="text-2xl font-bold text-slate-900">
                {formatRupiah(analytics.totalPendapatan)}
              </span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center text-[11px]">
            <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md font-semibold">
              ↗ Terhitung dari {analytics.totalPesanan} transaksi
            </span>
          </div>
        </div>

        {/* Card 3: Sisa Stok Galon */}
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">SISA STOK GALON</span>
              <div
                className={`p-2.5 rounded-xl ${
                  analytics.isLowStock ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                <Droplets className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span
                className={`text-2xl font-bold ${
                  analytics.isLowStock ? 'text-red-600' : 'text-emerald-600'
                }`}
              >
                {analytics.totalSisaStok}
              </span>
              <span className="text-xs font-semibold text-slate-600">Galon Tersisa</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
            {analytics.isLowStock ? (
              <>
                <span className="text-red-600 font-semibold flex items-center gap-1">
                  ⚠️ Perlu Restok Segera
                </span>
                <span className="text-slate-400">(&lt; 20 unit)</span>
              </>
            ) : (
              <>
                <span className="text-emerald-600 font-semibold">✓ Stok Depo Aman</span>
                <span className="text-slate-400">(4 varian siap)</span>
              </>
            )}
          </div>
        </div>

        {/* Card 4: Kurir Bertugas */}
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">KURIR BERTUGAS</span>
              <div className="p-2.5 bg-cyan-50 text-cyan-600 rounded-xl">
                <Truck className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl font-bold text-slate-900">5</span>
              <span className="text-sm font-semibold text-slate-400">/ 6</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-2 text-[11px]">
            <span className="text-cyan-700 bg-cyan-50 px-2 py-1 rounded-md font-semibold whitespace-nowrap flex items-center gap-1 shrink-0">
              ⚡ 18 mnt
            </span>
            <span className="text-slate-500 font-medium whitespace-nowrap">Rata-rata waktu sampai</span>
          </div>
        </div>
      </div>

      {/* 3. GRAFIK TREN & RINGKASAN KATEGORI GALON TERJUAL (FULL WIDTH) */}
      <div className="space-y-6">
        {/* GRAFIK TREN PESANAN */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">Grafik Tren Pesanan &amp; Pendapatan</h2>
                <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                  Live Sync
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {activeChart.subtitle}
              </p>
            </div>

            <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => {
                  setChartTab('hari');
                  setHoveredPoint(null);
                }}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  chartTab === 'hari' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() => {
                  setChartTab('7hari');
                  setHoveredPoint(null);
                }}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  chartTab === '7hari' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                7 Hari
              </button>
              <button
                type="button"
                onClick={() => {
                  setChartTab('30hari');
                  setHoveredPoint(null);
                }}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  chartTab === '30hari' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                30 Hari
              </button>
            </div>
          </div>

          {/* AREA CHART SVG DINAMIS PER PERIODE */}
          <div className="relative w-full h-[220px] pt-6">
            <div
              style={{ left: hoveredPoint ? '50%' : activeChart.peakXPercent }}
              className="absolute top-1 -translate-x-1/2 bg-[#1E293B] text-white text-[10px] font-medium px-3 py-1.5 rounded-xl shadow-lg flex items-center gap-1.5 z-10 whitespace-nowrap transition-all duration-200"
            >
              <span className="w-2 h-2 rounded-full bg-blue-400"></span>
              {hoveredPoint ? (
                <span>
                  <strong>{hoveredPoint.label}</strong> • {hoveredPoint.info}
                </span>
              ) : (
                <span>
                  <strong>{activeChart.peakBadge}</strong>
                </span>
              )}
            </div>

            <svg className="w-full h-full overflow-visible" viewBox="0 0 600 160" preserveAspectRatio="none">
              <defs>
                <linearGradient id={`areaGradient-${chartTab}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              <path d={activeChart.areaPath} fill={`url(#areaGradient-${chartTab})`} />

              {activeChart.bars.map((bar, idx) => (
                <rect
                  key={`${chartTab}-bar-${idx}`}
                  x={bar.x}
                  y={bar.y}
                  width={bar.width}
                  height={bar.height}
                  fill={bar.color}
                  opacity={bar.opacity}
                  rx="2"
                />
              ))}

              <path
                d={activeChart.linePath}
                fill="none"
                stroke="#2563EB"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {activeChart.points.map((pt, idx) => (
                <circle
                  key={`${chartTab}-pt-${idx}`}
                  cx={pt.cx}
                  cy={pt.cy}
                  r="5"
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  className="cursor-pointer hover:r-6 transition-all"
                  onMouseEnter={() => setHoveredPoint({ label: pt.label, info: pt.info })}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
              ))}
            </svg>

            <div className="flex justify-between text-[10px] font-semibold text-slate-400 mt-2 px-1">
              {activeChart.xLabels.map((lbl, idx) => (
                <span
                  key={`${chartTab}-lbl-${idx}`}
                  className={lbl.highlight ? 'font-bold text-blue-600' : ''}
                >
                  {lbl.text}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-100 text-xs">
            {activeChart.bottomStats.map((stat, idx) => (
              <div key={`${chartTab}-stat-${idx}`} className="bg-slate-50 p-3 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">{stat.label}</span>
                <span className={`font-bold ${stat.colorClass}`}>{stat.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* RINGKASAN KATEGORI GALON TERJUAL HARI INI */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Ringkasan Kategori Galon Terjual Hari Ini</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Total akumulasi {analytics.totalGalonTerjual} galon terjual dari 4 varian utama
              </p>
            </div>
            <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
              100% Tercatat
            </span>
          </div>

          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex mb-4">
            <div className="h-full bg-blue-600 transition-all" style={{ width: `${analytics.pctAqua}%` }}></div>
            <div className="h-full bg-cyan-500 transition-all" style={{ width: `${analytics.pctLeMinerale}%` }}></div>
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${analytics.pctCleo}%` }}></div>
            <div className="h-full bg-red-500 transition-all" style={{ width: `${analytics.pctVit}%` }}></div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                <span className="w-2 h-2 rounded-full bg-blue-600"></span> Aqua 19L
              </div>
              <div className="font-extrabold text-sm text-slate-900">
                {analytics.byBrand.aqua.qty} <span className="text-xs font-normal text-slate-400">galon</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {formatRupiah(analytics.byBrand.aqua.revenue)} ({analytics.pctAqua}%)
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                <span className="w-2 h-2 rounded-full bg-cyan-500"></span> Le Minerale 15L
              </div>
              <div className="font-extrabold text-sm text-slate-900">
                {analytics.byBrand.leminerale.qty} <span className="text-xs font-normal text-slate-400">galon</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {formatRupiah(analytics.byBrand.leminerale.revenue)} ({analytics.pctLeMinerale}%)
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Cleo 19L
              </div>
              <div className="font-extrabold text-sm text-slate-900">
                {analytics.byBrand.cleo.qty} <span className="text-xs font-normal text-slate-400">galon</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {formatRupiah(analytics.byBrand.cleo.revenue)} ({analytics.pctCleo}%)
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                <span className="w-2 h-2 rounded-full bg-red-500"></span> Vit 19L
              </div>
              <div className="font-extrabold text-sm text-slate-900">
                {analytics.byBrand.vit.qty} <span className="text-xs font-normal text-slate-400">galon</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {formatRupiah(analytics.byBrand.vit.revenue)} ({analytics.pctVit}%)
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
} 