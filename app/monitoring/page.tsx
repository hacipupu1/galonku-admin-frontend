'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Search,
  Users,
  Zap,
  Building2,
  Clock,
  Droplets,
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  MapPin,
  Phone,
  Truck,
} from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://galonku-web-backend-production.up.railway.app';
const SHARED_ORDERS_KEY = 'galonku_shared_orders_v1';
const ACTIVE_DISPATCH_KEY = 'galonku_active_dispatches_v2';
const COURIERS_STATE_KEY = 'galonku_couriers_state_v2';

type DeliveryStatus = 'diantar' | 'selesai';
type ItemType = 'aqua' | 'le_minerale' | 'campur' | 'vit';

export interface ActiveDispatchRecord {
  rawId?: number;
  orderNo: string;
  time: string;
  courierId: string;
  courierName: string;
  courierPhone: string;
  vehicle: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  product: string;
  gallonQty: number;
  total: string;
  paymentLabel: string;
  status: 'diantar' | 'selesai';
}

export interface DeliveryItem {
  rawId?: number;
  id: string;
  orderNo: string;
  orderNumeric: number;
  time: string;
  courierId?: string;
  courierName: string;
  courierPhone: string;
  vehicle: string;
  addressTitle: string;
  customerInfo: string;
  note: string;
  itemCount: string;
  gallonQty: number;
  itemType: ItemType;
  etaMinutes: number;
  status: DeliveryStatus;
  depoInfo: string;
}

function getPaginationRange(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis', total];
  }
  if (current >= total - 3) {
    return [1, 'ellipsis', total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, 'ellipsis', current - 1, current, current + 1, 'ellipsis', total];
}

function readDispatches(): ActiveDispatchRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ACTIVE_DISPATCH_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function MonitoringPage() {
  const [deliveries, setDeliveries] = useState<DeliveryItem[]>([]);
  const [activeTab, setActiveTab] = useState<'semua' | 'jalan' | 'riwayat'>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'sla' | 'terbaru' | 'muatan'>('terbaru');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [selectedDelivery, setSelectedDelivery] = useState<DeliveryItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Gabungkan ACTIVE_DISPATCH_KEY (yang ditugaskan dari Kurir Lapangan) + data backend
  const syncDeliveries = useCallback(async () => {
    const localDispatches = readDispatches();
    const deliveryMap = new Map<string, DeliveryItem>();

    // 1. Masukkan semua dari ACTIVE_DISPATCH_KEY terlebih dahulu (dijamin muncul langsung!)
    localDispatches.forEach((d, idx) => {
      const numericId = Number(String(d.orderNo).replace(/\D/g, '')) || 100 + idx;
      const lowerProd = String(d.product || '').toLowerCase();
      let itemType: ItemType = 'aqua';
      if (lowerProd.includes('minerale')) itemType = 'le_minerale';
      else if (lowerProd.includes('vit')) itemType = 'vit';
      else if (lowerProd.includes('campur')) itemType = 'campur';

      deliveryMap.set(d.orderNo, {
        rawId: d.rawId,
        id: d.orderNo,
        orderNo: d.orderNo,
        orderNumeric: numericId,
        time: d.time,
        courierId: d.courierId,
        courierName: d.courierName,
        courierPhone: d.courierPhone,
        vehicle: d.vehicle,
        addressTitle: d.customerAddress,
        customerInfo: `${d.customerName} (${d.customerPhone})`,
        note: `${d.total} • ${d.paymentLabel}`,
        itemCount: d.product,
        gallonQty: Number(d.gallonQty || 1),
        itemType,
        etaMinutes: d.status === 'selesai' ? 999 : 12,
        status: d.status,
        depoInfo: 'Depo JKT-04',
      });
    });

    // 2. Cek juga order backend yang berstatus dikirim/selesai
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch(`${API_URL}/orders/manage/all`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (res.ok) {
        const json = await res.json();
        const rawList = Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];
        rawList.forEach((item: any, idx: number) => {
          const orderKey = `#ORD-${item.id}`;
          if (deliveryMap.has(orderKey)) return; // Jangan timpa yang sudah ada di localDispatches!

          const rawStatus = (item.status || '').toLowerCase();
          if (rawStatus !== 'dikirim' && rawStatus !== 'diantar' && rawStatus !== 'selesai') {
            return;
          }

          const productName = item.productSummary || item.items?.[0]?.product?.name || 'Pesanan Galon';
          const lowerProd = productName.toLowerCase();
          let itemType: ItemType = 'aqua';
          if (lowerProd.includes('minerale')) itemType = 'le_minerale';
          else if (lowerProd.includes('vit')) itemType = 'vit';
          else if (lowerProd.includes('campur')) itemType = 'campur';

          const qtyMatch = productName.match(/(\d+)\s*x/i);

          deliveryMap.set(orderKey, {
            rawId: Number(item.id),
            id: orderKey,
            orderNo: orderKey,
            orderNumeric: Number(item.id) || 100 + idx,
            time: item.createdAt
              ? new Date(item.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB'
              : 'Baru saja',
            courierName: item.courierName || 'Kurir Depo',
            courierPhone: '0812-4411-9021',
            vehicle: 'Armada Motor Depo',
            addressTitle: item.address || item.shippingAddress || 'Alamat terdaftar di sistem',
            customerInfo: `${item.customerName || item.user?.name || 'Pelanggan'} (${item.customerPhone || item.user?.phone || '-'})`,
            note: `Rp ${Number(item.totalAmount ?? item.total_price ?? 0).toLocaleString('id-ID')} • ${item.paymentMethod || 'QRIS'}`,
            itemCount: productName,
            gallonQty: qtyMatch ? Number(qtyMatch[1]) : Number(item.items?.length || 1),
            itemType,
            etaMinutes: rawStatus === 'selesai' ? 999 : 12,
            status: rawStatus === 'selesai' ? 'selesai' : 'diantar',
            depoInfo: 'Depo JKT-04',
          });
        });
      }
    } catch {}

    setDeliveries(Array.from(deliveryMap.values()));
  }, []);

  useEffect(() => {
    syncDeliveries();
    window.addEventListener('storage', syncDeliveries);
    window.addEventListener('galonku-dispatch-updated', syncDeliveries);
    window.addEventListener('galonku-orders-synced', syncDeliveries);
    return () => {
      window.removeEventListener('storage', syncDeliveries);
      window.removeEventListener('galonku-dispatch-updated', syncDeliveries);
      window.removeEventListener('galonku-orders-synced', syncDeliveries);
    };
  }, [syncDeliveries]);

  const stats = useMemo(() => {
    const onTheWay = deliveries.filter((d) => d.status === 'diantar');
    const history = deliveries.filter((d) => d.status === 'selesai');
    const activeCouriers = new Set(onTheWay.map((d) => d.courierName)).size;
    const gallonsInTransit = onTheWay.reduce((sum, item) => sum + item.gallonQty, 0);

    return {
      totalActiveCount: onTheWay.length,
      onTheWayCount: onTheWay.length,
      historyCount: history.length,
      activeCouriers,
      gallonsInTransit,
    };
  }, [deliveries]);

  const filteredData = useMemo(() => {
    return deliveries.filter((item) => {
      let matchTab = true;
      if (activeTab === 'semua' || activeTab === 'jalan') {
        matchTab = item.status === 'diantar';
      } else if (activeTab === 'riwayat') {
        matchTab = item.status === 'selesai';
      }

      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        item.orderNo.toLowerCase().includes(q) ||
        item.courierName.toLowerCase().includes(q) ||
        item.vehicle.toLowerCase().includes(q) ||
        item.addressTitle.toLowerCase().includes(q) ||
        item.customerInfo.toLowerCase().includes(q);

      return matchTab && matchSearch;
    });
  }, [deliveries, activeTab, searchQuery]);

  const sortedData = useMemo(() => {
    const copy = [...filteredData];
    if (sortBy === 'sla') {
      copy.sort((a, b) => a.etaMinutes - b.etaMinutes);
    } else if (sortBy === 'terbaru') {
      copy.sort((a, b) => b.orderNumeric - a.orderNumeric);
    } else if (sortBy === 'muatan') {
      copy.sort((a, b) => b.gallonQty - a.gallonQty);
    }
    return copy;
  }, [filteredData, sortBy]);

  const totalItems = sortedData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedData = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * itemsPerPage;
    return sortedData.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedData, safeCurrentPage, itemsPerPage]);

  const startItemNumber = totalItems === 0 ? 0 : (safeCurrentPage - 1) * itemsPerPage + 1;
  const endItemNumber = Math.min(safeCurrentPage * itemsPerPage, totalItems);
  const pageNumbers = useMemo(
    () => getPaginationRange(safeCurrentPage, totalPages),
    [safeCurrentPage, totalPages]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, sortBy, itemsPerPage]);

  // Klik Selesai di Monitoring Pengantaran -> otomatis +1 trip selesai pada kurir & selesai di Manajemen Pesanan
  const handleCompleteDelivery = async (item: DeliveryItem) => {
    setDeliveries((prev) =>
      prev.map((d) =>
        d.orderNo === item.orderNo ? { ...d, status: 'selesai', etaMinutes: 999 } : d
      )
    );

    if (selectedDelivery?.orderNo === item.orderNo) {
      setSelectedDelivery({ ...item, status: 'selesai', etaMinutes: 999 });
    }

    if (typeof window !== 'undefined') {
      // 1. Update ACTIVE_DISPATCH_KEY
      const currentDispatches = readDispatches();
      const updatedDispatches = currentDispatches.map((d) =>
        d.orderNo === item.orderNo ? { ...d, status: 'selesai' as const } : d
      );
      localStorage.setItem(ACTIVE_DISPATCH_KEY, JSON.stringify(updatedDispatches));
      window.dispatchEvent(new CustomEvent('galonku-dispatch-updated', { detail: updatedDispatches }));

      // 2. Tambah +1 finishedCount pada kurir terkait di COURIERS_STATE_KEY
      try {
        const rawCouriers = localStorage.getItem(COURIERS_STATE_KEY);
        if (rawCouriers) {
          const parsedCouriers = JSON.parse(rawCouriers);
          if (Array.isArray(parsedCouriers)) {
            const nextCouriers = parsedCouriers.map((c: any) =>
              c.name.trim().toLowerCase() === item.courierName.trim().toLowerCase()
                ? {
                    ...c,
                    status: 'standby',
                    finishedCount: Number(c.finishedCount || 0) + 1,
                    desc: `Baru saja menyelesaikan ${item.orderNo}. Siap menerima antrean baru.`,
                    orderId: undefined,
                    departTime: undefined,
                  }
                : c
            );
            localStorage.setItem(COURIERS_STATE_KEY, JSON.stringify(nextCouriers));
          }
        }
      } catch {}

      // 3. Update Manajemen Pesanan
      try {
        const raw = localStorage.getItem(SHARED_ORDERS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const updatedShared = parsed.map((o: any) =>
              o.id === item.orderNo
                ? {
                    ...o,
                    status: 'selesai',
                    statusLabel: '• Selesai Diterima',
                    statusBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                    courierDetail: 'Terkirim',
                  }
                : o
            );
            localStorage.setItem(SHARED_ORDERS_KEY, JSON.stringify(updatedShared));
            window.dispatchEvent(new CustomEvent('galonku-orders-synced', { detail: updatedShared }));
          }
        }
      } catch {}
    }

    showToast(`Pesanan ${item.orderNo} selesai! Trip selesai kurir bertambah +1.`);

    const rawId = item.rawId || Number(item.orderNo.replace(/\D/g, ''));
    if (rawId) {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        await fetch(`${API_URL}/orders/${rawId}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ status: 'selesai' }),
        });
      } catch {}
    }
  };

  return (
    <main className="min-h-screen w-full bg-[#F8FAFC] p-6 pt-4 text-[#131B2E] antialiased">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-[#131B2E] px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 size={16} className="text-[#28A745]" />
          <span>{toast}</span>
        </div>
      )}

      {/* HEADER PAGE */}
      <div className="mb-6">
        <div className="mb-1 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-[#0052FF]">
          <Truck size={14} />
          <span>Fleet Logistics &amp; Live Dispatch</span>
        </div>
        <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-[#131B2E]">
          Monitoring Pengantaran
        </h1>
        <p className="mt-0.5 text-xs text-[#6D768A]">
          Pantau pesanan yang sedang diantar oleh kurir di jalan dan riwayat pengantaran selesai.
        </p>
      </div>

      {/* KPI CARDS */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-2xl border border-[#EEF0F5] bg-white p-4 shadow-xs">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A91A3]">
              Total Armada
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-[#131B2E]">6</span>
              <span className="text-xs font-semibold text-[#69738A]">Kurir Motor</span>
            </div>
            <span className="mt-2 inline-block rounded-md bg-[#EEF0FF] px-2 py-0.5 text-[10px] font-bold text-[#0052FF]">
              Kapasitas 100% Siaga
            </span>
          </div>
          <div className="rounded-xl bg-[#DDE7FF] p-3 text-[#0052FF]">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#EEF0F5] bg-white p-4 shadow-xs">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A91A3]">
              Sedang Mengantar
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-[#131B2E]">
                {stats.activeCouriers}
              </span>
              <span className="text-xs font-semibold text-[#69738A]">Kurir di Jalan</span>
            </div>
            <span className="mt-2 inline-block rounded-md bg-[#E0F7FA] px-2 py-0.5 text-[10px] font-bold text-[#087D86]">
              {stats.gallonsInTransit} Galon Sedang Dikirim
            </span>
          </div>
          <div className="rounded-xl bg-[#BCECF6] p-3 text-[#087D86]">
            <Zap className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#EEF0F5] bg-white p-4 shadow-xs">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A91A3]">
              Pengantaran Selesai
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-[#131B2E]">
                {stats.historyCount}
              </span>
              <span className="text-xs font-semibold text-[#69738A]">Order Terkirim</span>
            </div>
            <span className="mt-2 inline-block rounded-md bg-[#C5F8D0]/60 px-2 py-0.5 text-[10px] font-bold text-[#16752C]">
              Sinkron Kurir &amp; Manajemen
            </span>
          </div>
          <div className="rounded-xl bg-[#C5F8D0] p-3 text-[#16752C]">
            <Building2 className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#EEF0F5] bg-white p-4 shadow-xs">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A91A3]">
              Rata-rata Waktu
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-[#131B2E]">18</span>
              <span className="text-xs font-semibold text-[#69738A]">Menit / Pesanan</span>
            </div>
            <span className="mt-2 inline-block rounded-md bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-600">
              3.2 mnt lebih cepat dr SLA
            </span>
          </div>
          <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
            <Clock className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* FILTER TABS & SEARCH INPUT */}
      <div className="mb-4 flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('semua')}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'semua'
                ? 'bg-[#0052FF] text-white shadow-sm shadow-[#0052FF]/20'
                : 'border border-[#EEF0F5] bg-white text-[#596378] hover:bg-[#F4F6FD]'
            }`}
          >
            Semua Antrean ({stats.totalActiveCount})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('jalan')}
            className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'jalan'
                ? 'bg-[#0052FF] text-white shadow-sm shadow-[#0052FF]/20'
                : 'border border-[#EEF0F5] bg-white text-[#596378] hover:bg-[#F4F6FD]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                activeTab === 'jalan' ? 'bg-white' : 'bg-[#087D86]'
              }`}
            />
            Sedang di Jalan ({stats.onTheWayCount})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('riwayat')}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'riwayat'
                ? 'bg-[#0052FF] text-white shadow-sm shadow-[#0052FF]/20'
                : 'border border-[#EEF0F5] bg-white text-[#596378] hover:bg-[#F4F6FD]'
            }`}
          >
            Riwayat Selesai ({stats.historyCount})
          </button>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A91A3]" />
          <input
            type="text"
            placeholder="Cari no. resi, nama kurir, plat, tujuan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-[#EEF0F5] bg-white py-2 pl-9 pr-8 text-xs text-[#131B2E] placeholder-[#8A91A3] transition focus:border-[#0052FF] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8A91A3] hover:text-[#131B2E]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* TABEL DAFTAR PENGANTARAN */}
      <div className="overflow-hidden rounded-2xl border border-[#EEF0F5] bg-white shadow-xs">
        <div className="flex flex-col justify-between gap-2 border-b border-[#EEF0F5] p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#28A745]" />
            <h2 className="text-sm font-extrabold text-[#131B2E]">
              {activeTab === 'riwayat'
                ? 'Riwayat Pengantaran Selesai'
                : 'Daftar Pengantaran Aktif'}
            </h2>
            <span className="rounded-md bg-[#EEF0FF] px-2 py-0.5 text-[10px] font-bold text-[#0052FF]">
              {totalItems} Data Ditemukan
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#69738A]">
            <span>Urutkan:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'sla' | 'terbaru' | 'muatan')}
              className="cursor-pointer rounded-lg border border-[#EEF0F5] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-bold text-[#131B2E] focus:border-[#0052FF] focus:outline-none"
            >
              <option value="terbaru">Pesanan Terbaru</option>
              <option value="sla">Estimasi Terdekat (SLA)</option>
              <option value="muatan">Muatan Terbanyak</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#EEF0F5] bg-[#F4F6FD] text-[10px] font-extrabold uppercase tracking-wider text-[#293246]">
                <th className="whitespace-nowrap px-4 py-3.5">No. Pesanan</th>
                <th className="whitespace-nowrap px-4 py-3.5">Kurir &amp; Armada</th>
                <th className="whitespace-nowrap px-4 py-3.5">Tujuan Pengiriman</th>
                <th className="whitespace-nowrap px-4 py-3.5">Muatan</th>
                <th className="whitespace-nowrap px-4 py-3.5">Status</th>
                <th className="whitespace-nowrap px-4 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0F5] text-xs">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center font-medium text-[#69738A]">
                    Belum ada pesanan yang sedang diantar. Tugaskan kurir di menu Kurir Lapangan atau Manajemen Pesanan.
                  </td>
                </tr>
              ) : (
                paginatedData.map((item) => (
                  <tr key={item.id} className="transition hover:bg-[#F8FAFF]">
                    <td className="whitespace-nowrap px-4 py-4">
                      <p className="font-extrabold text-[#0052FF]">{item.orderNo}</p>
                      <p className="mt-0.5 text-[11px] text-[#69738A]">{item.time}</p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      <p className="font-bold text-[#131B2E]">{item.courierName}</p>
                      <p className="mt-0.5 text-[11px] text-[#69738A]">{item.vehicle}</p>
                    </td>

                    <td className="px-4 py-4">
                      <p className="font-bold text-[#131B2E]">{item.addressTitle}</p>
                      <p className="mt-0.5 text-[11px] text-[#69738A]">{item.customerInfo}</p>
                      <span className="mt-1 inline-block rounded bg-[#F2F4FA] px-1.5 py-0.5 text-[10px] font-semibold text-[#596378]">
                        {item.note}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          item.itemType === 'aqua'
                            ? 'bg-[#DDE7FF] text-[#0052FF]'
                            : item.itemType === 'le_minerale'
                            ? 'bg-[#E0F7FA] text-[#087D86]'
                            : item.itemType === 'vit'
                            ? 'bg-[#FFE0E0] text-[#D93636]'
                            : 'bg-purple-100 text-purple-700'
                        }`}
                      >
                        <Droplets className="h-3 w-3" />
                        {item.itemCount}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          item.status === 'diantar'
                            ? 'bg-[#E0F7FA] text-[#087D86]'
                            : 'bg-[#C5F8D0] text-[#16752C]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.status === 'diantar' ? 'bg-[#087D86]' : 'bg-[#16752C]'
                          }`}
                        />
                        {item.status === 'diantar' ? 'Diantar' : 'Selesai'}
                      </span>
                      <p className="mt-1 text-[10px] font-medium text-[#8A91A3]">
                        {item.depoInfo}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedDelivery(item)}
                          className="cursor-pointer rounded-lg border border-[#EEF0F5] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#26334C] transition hover:border-[#0052FF] hover:text-[#0052FF]"
                        >
                          Detail
                        </button>

                        {item.status === 'diantar' && (
                          <button
                            type="button"
                            onClick={() => handleCompleteDelivery(item)}
                            className="cursor-pointer rounded-lg bg-[#28A745] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#218838]"
                          >
                            Selesai
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION FOOTER */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#EEF0F5] bg-[#FAFBFD] px-4 py-3.5 sm:flex-row">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#69738A]">
            <span>
              Menampilkan <strong className="text-[#131B2E]">{startItemNumber}</strong> -{' '}
              <strong className="text-[#131B2E]">{endItemNumber}</strong> dari{' '}
              <strong className="text-[#131B2E]">{totalItems}</strong> pesanan
            </span>

            <div className="flex items-center gap-1.5">
              <span>Per halaman:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                className="cursor-pointer rounded-lg border border-[#EEF0F5] bg-white px-2 py-1 text-xs font-bold text-[#131B2E] focus:border-[#0052FF] focus:outline-none"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safeCurrentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#EEF0F5] bg-white text-[#596378] transition hover:bg-[#F4F6FD] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {pageNumbers.map((page, idx) =>
              page === 'ellipsis' ? (
                <span key={`ellipsis-${idx}`} className="px-2 text-xs text-[#8A91A3]">
                  ...
                </span>
              ) : (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`h-8 min-w-[32px] cursor-pointer rounded-lg px-2 text-xs font-bold transition ${
                    safeCurrentPage === page
                      ? 'bg-[#0052FF] text-white shadow-xs'
                      : 'border border-[#EEF0F5] bg-white text-[#596378] hover:bg-[#F4F6FD]'
                  }`}
                >
                  {page}
                </button>
              )
            )}

            <button
              type="button"
              disabled={safeCurrentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#EEF0F5] bg-white text-[#596378] transition hover:bg-[#F4F6FD] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* MODAL DETAIL PENGANTARAN */}
      {selectedDelivery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-[#EEF0F5] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#EEF0F5] pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0052FF]">
                  Detail Pengiriman • {selectedDelivery.depoInfo}
                </span>
                <h3 className="text-lg font-extrabold text-[#131B2E]">
                  {selectedDelivery.orderNo} — {selectedDelivery.itemCount}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDelivery(null)}
                className="rounded-lg p-1.5 text-[#8A91A3] hover:bg-[#F4F6FD] hover:text-[#131B2E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="rounded-xl bg-[#F8FAFC] p-3.5">
                <p className="text-[10px] font-extrabold uppercase text-[#8A91A3]">
                  Kurir Bertugas
                </p>
                <div className="mt-1 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-[#131B2E]">
                      {selectedDelivery.courierName}
                    </p>
                    <p className="text-[#69738A]">{selectedDelivery.vehicle}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-bold text-[#0052FF] shadow-2xs">
                    <Phone className="h-3.5 w-3.5" />
                    {selectedDelivery.courierPhone}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-[#F8FAFC] p-3.5">
                <p className="text-[10px] font-extrabold uppercase text-[#8A91A3]">
                  Alamat &amp; Penerima
                </p>
                <div className="mt-1 flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D93636]" />
                  <div>
                    <p className="font-bold text-[#131B2E]">{selectedDelivery.addressTitle}</p>
                    <p className="text-[#69738A]">{selectedDelivery.customerInfo}</p>
                    <p className="mt-1 text-[11px] font-semibold text-[#596378]">
                      Catatan: {selectedDelivery.note}
                    </p>
                  </div>
                </div>
              </div>

              {selectedDelivery.status === 'diantar' && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleCompleteDelivery(selectedDelivery)}
                    className="w-full cursor-pointer rounded-xl bg-[#28A745] py-2.5 font-bold text-white transition hover:bg-[#218838]"
                  >
                    Tandai Pengantaran Selesai
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}