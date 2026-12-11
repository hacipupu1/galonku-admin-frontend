'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  Users,
  Zap,
  Building2,
  Phone,
  CheckCircle2,
  X,
  MessageSquare,
  Send,
  ChevronLeft,
  ChevronRight,
  PackageCheck,
} from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://galonku-web-backend-production.up.railway.app';
const SHARED_ORDERS_KEY = 'galonku_shared_orders_v1';
const ACTIVE_DISPATCH_KEY = 'galonku_active_dispatches_v2';
const COURIERS_STATE_KEY = 'galonku_couriers_state_v2';

type CourierStatus = 'jalan' | 'standby';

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

interface SharedOrderOption {
  rawId?: number;
  id: string;
  time: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  product: string;
  productNote: string;
  gallonQty: number;
  total: string;
  paymentLabel: string;
  status: 'konfirmasi' | 'diproses' | 'diantar' | 'selesai' | 'dibatalkan';
  statusLabel: string;
  statusBg: string;
  courier: string | null;
  courierPhone?: string | null;
  courierVehicle?: string | null;
  courierDetail: string | null;
}

interface CourierItem {
  id: string;
  name: string;
  phone: string;
  initials: string;
  avatarBg: string;
  motor: string;
  plat: string;
  status: CourierStatus;
  orderId?: string;
  desc: string;
  gallonCount: number;
  finishedCount: number;
  departTime?: string;
  location: string;
  kloter: string;
}

const baseCouriers: CourierItem[] = [
  {
    id: '1',
    name: 'Pak Budi Santoso',
    phone: '0812-4411-9021',
    initials: 'BS',
    avatarBg: 'bg-blue-100 text-blue-700',
    motor: 'Honda Beat',
    plat: 'B 4120 SZX',
    status: 'standby',
    location: 'Posisi: Depo Utama JKT',
    desc: 'Armada siaga, siap menerima penugasan order dari Manajemen Pesanan.',
    gallonCount: 0,
    finishedCount: 7,
    kloter: 'Kloter Selatan (Kebayoran)',
  },
  {
    id: '2',
    name: 'Mas Doni Wijaya',
    phone: '0813-7722-8810',
    initials: 'DW',
    avatarBg: 'bg-cyan-100 text-cyan-700',
    motor: 'Honda Vario',
    plat: 'B 6891 PQR',
    status: 'standby',
    location: 'Posisi: Depo Utama JKT',
    desc: 'Armada siaga, siap menerima penugasan order dari Manajemen Pesanan.',
    gallonCount: 0,
    finishedCount: 5,
    kloter: 'Kloter Barat (Gandaria)',
  },
  {
    id: '3',
    name: 'Hendra Kurnia',
    phone: '0857-9012-3341',
    initials: 'HK',
    avatarBg: 'bg-indigo-100 text-indigo-700',
    motor: 'Honda Revo',
    plat: 'B 5502 TYA',
    status: 'standby',
    location: 'Posisi: Depo Utama JKT',
    desc: 'Armada siaga, siap menerima penugasan order dari Manajemen Pesanan.',
    gallonCount: 0,
    finishedCount: 6,
    kloter: 'Kloter Barat (Gandaria)',
  },
  {
    id: '4',
    name: 'Rian Pratama',
    phone: '0812-8834-1209',
    initials: 'RP',
    avatarBg: 'bg-amber-100 text-amber-700',
    motor: 'Honda Scoopy',
    plat: 'B 3912 BKN',
    status: 'standby',
    location: 'Posisi: Depo Utama JKT',
    desc: 'Armada siaga, siap menerima penugasan order dari Manajemen Pesanan.',
    gallonCount: 0,
    finishedCount: 4,
    kloter: 'Kloter Selatan (Kebayoran)',
  },
  {
    id: '5',
    name: 'Pak Agus Prasetyo',
    phone: '0819-3321-7765',
    initials: 'AP',
    avatarBg: 'bg-emerald-100 text-emerald-700',
    motor: 'Honda Supra X',
    plat: 'B 4991 TKL',
    status: 'standby',
    location: 'Posisi: Depo Utama JKT',
    desc: 'Armada kosong, siap menerima alokasi antrean pengantaran baru ke radius 4 KM.',
    gallonCount: 0,
    finishedCount: 8,
    kloter: 'Kloter Timur & Depo Siaga',
  },
  {
    id: '6',
    name: 'Raynar Putra M.',
    phone: '0852-6671-4432',
    initials: 'RM',
    avatarBg: 'bg-purple-100 text-purple-700',
    motor: 'Honda Beat',
    plat: 'B 3434 RTA',
    status: 'standby',
    location: 'Posisi: Depo Cabang Mhg-03',
    desc: 'Siap menerima jadwal pengantaran berikutnya.',
    gallonCount: 0,
    finishedCount: 5,
    kloter: 'Kloter Timur & Depo Siaga',
  },
];

const avatarColors = [
  'bg-blue-100 text-blue-700',
  'bg-cyan-100 text-cyan-700',
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-purple-100 text-purple-700',
  'bg-amber-100 text-amber-700',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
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

function writeDispatches(list: ActiveDispatchRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ACTIVE_DISPATCH_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent('galonku-dispatch-updated', { detail: list }));
  } catch {}
}

export default function KurirLapanganPage() {
  const [couriers, setCouriers] = useState<CourierItem[]>(baseCouriers);
  const [sharedOrders, setSharedOrders] = useState<SharedOrderOption[]>([]);
  const [dispatches, setDispatches] = useState<ActiveDispatchRecord[]>([]);

  const [activeTab, setActiveTab] = useState<'semua' | 'jalan' | 'standby'>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [contactCourier, setContactCourier] = useState<CourierItem | null>(null);
  const [assignCourier, setAssignCourier] = useState<CourierItem | null>(null);
  const [detailCourier, setDetailCourier] = useState<CourierItem | null>(null);

  const [newCourierForm, setNewCourierForm] = useState({
    name: '',
    phone: '',
    motor: 'Honda Beat',
    plat: '',
    location: 'Posisi: Depo Utama JKT',
    kloter: 'Kloter Timur & Depo Siaga',
  });

  const [dispatchMessage, setDispatchMessage] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const rawCouriers = localStorage.getItem(COURIERS_STATE_KEY);
      if (rawCouriers) {
        const parsed = JSON.parse(rawCouriers);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCouriers(parsed);
        }
      }
    } catch {}

    setDispatches(readDispatches());
  }, []);

  const saveCouriersState = (nextList: CourierItem[]) => {
    setCouriers(nextList);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(COURIERS_STATE_KEY, JSON.stringify(nextList));
      } catch {}
    }
  };

  const loadOrders = useCallback(async () => {
    const localDispatches = readDispatches();
    setDispatches(localDispatches);

    let cachedOrders: SharedOrderOption[] = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(SHARED_ORDERS_KEY);
        if (raw) cachedOrders = JSON.parse(raw);
      } catch {}
    }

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

        const mapped: SharedOrderOption[] = rawList.map((item: any) => {
          const orderKey = `#ORD-${item.id}`;
          const localDisp = localDispatches.find((d) => d.orderNo === orderKey);
          const rawStatus = (item.status || 'pending').toLowerCase();

          let normalizedStatus: SharedOrderOption['status'] = 'konfirmasi';
          let statusLabel = '• Menunggu Konfirmasi';
          let statusBg = 'bg-amber-50 text-amber-700 border-amber-200';

          if (localDisp?.status === 'selesai' || rawStatus === 'selesai') {
            normalizedStatus = 'selesai';
            statusLabel = '• Selesai Diterima';
            statusBg = 'bg-emerald-50 text-emerald-700 border-emerald-200';
          } else if (localDisp?.status === 'diantar' || rawStatus === 'dikirim' || rawStatus === 'diantar') {
            normalizedStatus = 'diantar';
            statusLabel = '• Diantar Kurir';
            statusBg = 'bg-cyan-50 text-cyan-700 border-cyan-200';
          } else if (rawStatus === 'diproses') {
            normalizedStatus = 'diproses';
            statusLabel = '• Diproses Depo';
            statusBg = 'bg-[#EEF2FF] text-[#4338CA] border-indigo-200';
          } else if (rawStatus === 'dibatalkan') {
            normalizedStatus = 'dibatalkan';
            statusLabel = '• Dibatalkan';
            statusBg = 'bg-red-50 text-red-600 border-red-200';
          }

          const productName = item.productSummary || item.items?.[0]?.product?.name || 'Pesanan Galon';
          const qtyMatch = productName.match(/(\d+)\s*x/i);
          const gallonQty = qtyMatch ? Number(qtyMatch[1]) : Number(item.items?.length || 1);

          return {
            rawId: Number(item.id),
            id: orderKey,
            time:
              localDisp?.time ||
              (item.createdAt
                ? new Date(item.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB'
                : 'Baru saja'),
            customerName: item.customerName || item.user?.name || `Pelanggan #${item.userId || item.id}`,
            customerPhone: item.customerPhone || item.user?.phone || '0812-0000-0000',
            customerAddress: item.address || item.shippingAddress || 'Alamat terdaftar di sistem',
            product: productName,
            productNote: item.items ? `${item.items.length} item produk` : 'Refill / Galon',
            gallonQty,
            total: `Rp ${Number(item.totalAmount ?? item.total_price ?? 0).toLocaleString('id-ID')}`,
            paymentLabel: item.paymentMethod || 'QRIS',
            status: normalizedStatus,
            statusLabel,
            statusBg,
            courier: localDisp?.courierName || item.courierName || null,
            courierPhone: localDisp?.courierPhone || null,
            courierVehicle: localDisp?.vehicle || null,
            courierDetail:
              normalizedStatus === 'diantar'
                ? 'Dalam pengantaran'
                : normalizedStatus === 'selesai'
                ? 'Terkirim'
                : null,
          };
        });

        setSharedOrders(mapped);
        if (typeof window !== 'undefined') {
          localStorage.setItem(SHARED_ORDERS_KEY, JSON.stringify(mapped));
        }
        return;
      }
    } catch {}

    setSharedOrders(cachedOrders);
  }, []);

  useEffect(() => {
    loadOrders();
    const syncListener = () => {
      const latestDispatches = readDispatches();
      setDispatches(latestDispatches);
      loadOrders();
    };
    window.addEventListener('storage', syncListener);
    window.addEventListener('galonku-dispatch-updated', syncListener);
    window.addEventListener('galonku-orders-synced', syncListener);
    return () => {
      window.removeEventListener('storage', syncListener);
      window.removeEventListener('galonku-dispatch-updated', syncListener);
      window.removeEventListener('galonku-orders-synced', syncListener);
    };
  }, [loadOrders]);

  const syncedCouriers = useMemo(() => {
    return couriers.map((courier) => {
      const activeTrip = dispatches.find(
        (d) =>
          d.status === 'diantar' &&
          (d.courierId === courier.id ||
            d.courierName.trim().toLowerCase() === courier.name.trim().toLowerCase())
      );

      if (activeTrip) {
        return {
          ...courier,
          status: 'jalan' as const,
          orderId: activeTrip.orderNo,
          desc: `Mengantar ${activeTrip.product} ke ${activeTrip.customerAddress} (${activeTrip.customerName})`,
          gallonCount: activeTrip.gallonQty || 1,
          departTime: activeTrip.time,
        };
      }

      return {
        ...courier,
        status: 'standby' as const,
        orderId: undefined,
        gallonCount: 0,
        departTime: undefined,
      };
    });
  }, [couriers, dispatches]);

  // Semua pesanan dari Manajemen Pesanan yang belum masuk ke dispatches & belum selesai/batal
  const unshippedOrders = useMemo(() => {
    const dispatchedOrderNos = new Set(dispatches.map((d) => d.orderNo));
    return sharedOrders.filter(
      (o) =>
        o.status !== 'selesai' &&
        o.status !== 'dibatalkan' &&
        !dispatchedOrderNos.has(o.id)
    );
  }, [sharedOrders, dispatches]);

  // Otomatis pilih order pertama saat modal dibuka atau daftar order selesai dimuat
  useEffect(() => {
    if (!assignCourier) return;
    if (unshippedOrders.length === 0) {
      setSelectedOrderId('');
      return;
    }
    const stillExists = unshippedOrders.some((o) => o.id === selectedOrderId);
    if (!stillExists) {
      setSelectedOrderId(unshippedOrders[0].id);
    }
  }, [assignCourier, unshippedOrders, selectedOrderId]);

  const kpi = useMemo(() => {
    const total = syncedCouriers.length;
    const onRoadList = syncedCouriers.filter((c) => c.status === 'jalan');
    const standbyList = syncedCouriers.filter((c) => c.status === 'standby');
    const totalGallons = onRoadList.reduce((acc, c) => acc + c.gallonCount, 0);

    return {
      total,
      onRoadCount: onRoadList.length,
      standbyCount: standbyList.length,
      totalGallons,
    };
  }, [syncedCouriers]);

  const filteredCouriers = useMemo(() => {
    return syncedCouriers.filter((courier) => {
      let matchTab = true;
      if (activeTab === 'jalan') matchTab = courier.status === 'jalan';
      if (activeTab === 'standby') matchTab = courier.status === 'standby';

      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        courier.name.toLowerCase().includes(q) ||
        courier.plat.toLowerCase().includes(q) ||
        courier.motor.toLowerCase().includes(q) ||
        (courier.orderId && courier.orderId.toLowerCase().includes(q));

      return matchTab && matchSearch;
    });
  }, [syncedCouriers, activeTab, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredCouriers.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCouriers = useMemo(() => {
    const start = (safePage - 1) * itemsPerPage;
    return filteredCouriers.slice(start, start + itemsPerPage);
  }, [filteredCouriers, safePage]);

  const handleAddCourier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourierForm.name.trim() || !newCourierForm.plat.trim()) return;

    const newCourier: CourierItem = {
      id: String(Date.now()),
      name: newCourierForm.name.trim(),
      phone: newCourierForm.phone.trim() || '0812-0000-1122',
      initials: getInitials(newCourierForm.name),
      avatarBg: avatarColors[couriers.length % avatarColors.length],
      motor: newCourierForm.motor.trim() || 'Honda Beat',
      plat: newCourierForm.plat.trim().toUpperCase(),
      status: 'standby',
      location: newCourierForm.location,
      desc: 'Armada baru terdaftar dan siap menerima alokasi pengantaran galon hari ini.',
      gallonCount: 0,
      finishedCount: 0,
      kloter: newCourierForm.kloter,
    };

    saveCouriersState([newCourier, ...couriers]);
    setNewCourierForm({
      name: '',
      phone: '',
      motor: 'Honda Beat',
      plat: '',
      location: 'Posisi: Depo Utama JKT',
      kloter: 'Kloter Timur & Depo Siaga',
    });
    setIsAddModalOpen(false);
    setActiveTab('semua');
    setCurrentPage(1);
    showToast(`Armada "${newCourier.name}" berhasil ditambahkan!`);
  };

  const handleOpenAssignModal = (courier: CourierItem) => {
    loadOrders();
    setAssignCourier(courier);
    setSelectedOrderId(unshippedOrders[0]?.id || '');
  };

  // Fungsi penugasan yang bisa dipanggil dari klik tombol "Tugaskan Sekarang" di item maupun di footer modal
  const executeAssignOrder = async (orderToAssign: SharedOrderOption) => {
    if (!assignCourier || !orderToAssign) return;

    const nowTime =
      new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

    const newDispatch: ActiveDispatchRecord = {
      rawId: orderToAssign.rawId,
      orderNo: orderToAssign.id,
      time: nowTime,
      courierId: assignCourier.id,
      courierName: assignCourier.name,
      courierPhone: assignCourier.phone,
      vehicle: `${assignCourier.motor} • ${assignCourier.plat}`,
      customerName: orderToAssign.customerName,
      customerPhone: orderToAssign.customerPhone,
      customerAddress: orderToAssign.customerAddress,
      product: orderToAssign.product,
      gallonQty: orderToAssign.gallonQty || 1,
      total: orderToAssign.total,
      paymentLabel: orderToAssign.paymentLabel,
      status: 'diantar',
    };

    // 1. Simpan ke ACTIVE_DISPATCH_KEY supaya kartu kurir langsung ganti tombol Selesai & masuk Monitoring Pengantaran
    const currentDispatches = readDispatches().filter((d) => d.orderNo !== orderToAssign.id);
    const updatedDispatches = [newDispatch, ...currentDispatches];
    setDispatches(updatedDispatches);
    writeDispatches(updatedDispatches);

    // 2. Sinkronkan ke SHARED_ORDERS_KEY (Manajemen Pesanan)
    const updatedShared = sharedOrders.map((o) =>
      o.id === orderToAssign.id
        ? {
            ...o,
            time: nowTime,
            status: 'diantar' as const,
            statusLabel: '• Diantar Kurir',
            statusBg: 'bg-cyan-50 text-cyan-700 border-cyan-200',
            courier: assignCourier.name,
            courierPhone: assignCourier.phone,
            courierVehicle: `${assignCourier.motor} • ${assignCourier.plat}`,
            courierDetail: 'Dalam pengantaran',
          }
        : o
    );
    setSharedOrders(updatedShared);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(SHARED_ORDERS_KEY, JSON.stringify(updatedShared));
        window.dispatchEvent(new CustomEvent('galonku-orders-synced', { detail: updatedShared }));
      } catch {}
    }

    const assignedName = assignCourier.name;
    const assignedOrderNo = orderToAssign.id;
    setAssignCourier(null);
    showToast(`${assignedName} berangkat mengantar ${assignedOrderNo}! Cek di Monitoring Pengantaran.`);

    // 3. Update ke backend di background
    if (orderToAssign.rawId) {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        await fetch(`${API_URL}/orders/${orderToAssign.rawId}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ status: 'dikirim', courierName: assignedName }),
        });
      } catch {}
    }
  };

  const handleAssignOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetOrder =
      unshippedOrders.find((o) => o.id === selectedOrderId) || unshippedOrders[0];
    if (!targetOrder) return;
    await executeAssignOrder(targetOrder);
  };

  // KLIK "SELESAI" -> Tambah +1 Pengantaran Selesai pada kurir, kembali Standby, & Selesai di Monitoring + Manajemen Pesanan
  const handleCompleteDelivery = async (courier: CourierItem) => {
    const doneOrderNo = courier.orderId;
    if (!doneOrderNo) return;

    const currentDispatches = readDispatches();
    const targetDispatch = currentDispatches.find((d) => d.orderNo === doneOrderNo);

    // 1. Update status di ACTIVE_DISPATCH_KEY menjadi 'selesai'
    const updatedDispatches = currentDispatches.map((d) =>
      d.orderNo === doneOrderNo ? { ...d, status: 'selesai' as const } : d
    );
    setDispatches(updatedDispatches);
    writeDispatches(updatedDispatches);

    // 2. Tambah +1 Pengantaran Selesai pada kurir & ubah deskripsi ke Standby Depo
    const newFinishedCount = courier.finishedCount + 1;
    const updatedCouriers = couriers.map((c) =>
      c.id === courier.id
        ? {
            ...c,
            status: 'standby' as const,
            finishedCount: newFinishedCount,
            desc: `Baru saja menyelesaikan ${doneOrderNo}. Siap menerima antrean baru.`,
            orderId: undefined,
            departTime: undefined,
          }
        : c
    );
    saveCouriersState(updatedCouriers);

    // 3. Update Manajemen Pesanan (SHARED_ORDERS_KEY) menjadi 'selesai'
    const updatedShared = sharedOrders.map((o) =>
      o.id === doneOrderNo
        ? {
            ...o,
            status: 'selesai' as const,
            statusLabel: '• Selesai Diterima',
            statusBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            courierDetail: 'Terkirim',
          }
        : o
    );
    setSharedOrders(updatedShared);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(SHARED_ORDERS_KEY, JSON.stringify(updatedShared));
        window.dispatchEvent(new CustomEvent('galonku-orders-synced', { detail: updatedShared }));
      } catch {}
    }

    showToast(
      `Order ${doneOrderNo} selesai! Pengantaran Selesai ${courier.name} bertambah menjadi ${newFinishedCount}.`
    );

    // 4. Update ke backend di background
    const rawId = targetDispatch?.rawId || Number(doneOrderNo.replace(/\D/g, ''));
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

  const handleSendInstruction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactCourier || !dispatchMessage.trim()) return;
    showToast(`Instruksi terkirim ke perangkat ${contactCourier.name}`);
    setDispatchMessage('');
  };

  const getWhatsappUrl = (courier: CourierItem) => {
    const cleanNum = courier.phone.replace(/[^0-9]/g, '').replace(/^0/, '62');
    const text = encodeURIComponent(
      `Halo ${courier.name}, ini Admin Depo GalonKu. Mohon update status untuk ${
        courier.orderId ? `order ${courier.orderId}` : 'siaga pengantaran'
      }.`
    );
    return `https://wa.me/${cleanNum}?text=${text}`;
  };

  return (
    <main className="w-full bg-[#F8FAFC] min-h-screen p-6 pt-4 font-sans text-slate-800">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold text-blue-600 uppercase tracking-wider mb-0.5 h-4">
            <span>Fleet Logistics &amp; Live Dispatch</span>
            <span className="text-slate-300">/</span>
            <span>Monitoring</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-500">Kurir Lapangan</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight leading-tight">
            Kurir Lapangan
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Penugasan kurir langsung dari antrean Manajemen Pesanan yang belum dikirim.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm flex items-center gap-2 transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Armada Kurir</span>
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Kurir</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold text-slate-900">{kpi.total}</span>
              <span className="text-xs font-semibold text-slate-600">Kurir Terdaftar</span>
            </div>
            <span className="inline-block mt-2 text-[10px] font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
              100% Siaga Operasional
            </span>
          </div>
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Sedang Di Jalan</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold text-slate-900">{kpi.onRoadCount}</span>
              <span className="text-xs font-semibold text-slate-600">Kurir Aktif Antar</span>
            </div>
            <span className="inline-block mt-2 text-[10px] font-medium text-cyan-600 bg-cyan-50 px-2 py-0.5 rounded-md">
              {kpi.totalGallons} Galon Sedang Dikirim
            </span>
          </div>
          <div className="p-3 bg-cyan-50 rounded-xl text-cyan-600">
            <Zap className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Antrean Siap Kirim</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold text-slate-900">
                {unshippedOrders.length}
              </span>
              <span className="text-xs font-semibold text-slate-600">Order Belum Dikirim</span>
            </div>
            <span className="inline-block mt-2 text-[10px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
              Dari Manajemen Pesanan
            </span>
          </div>
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
            <Building2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* TABS & SEARCH */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('semua');
              setCurrentPage(1);
            }}
            className={`text-xs font-semibold px-4 py-2 rounded-xl transition whitespace-nowrap cursor-pointer ${
              activeTab === 'semua'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Semua Kurir ({kpi.total})
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('jalan');
              setCurrentPage(1);
            }}
            className={`text-xs font-semibold px-4 py-2 rounded-xl transition whitespace-nowrap cursor-pointer ${
              activeTab === 'jalan'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Di Jalan ({kpi.onRoadCount})
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('standby');
              setCurrentPage(1);
            }}
            className={`text-xs font-semibold px-4 py-2 rounded-xl transition whitespace-nowrap cursor-pointer ${
              activeTab === 'standby'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Standby Depo ({kpi.standbyCount})
          </button>
        </div>

        <div className="relative min-w-[260px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari nama kurir, plat motor, order..."
            className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs focus:outline-none focus:border-blue-500 shadow-sm"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* GRID KURIR */}
      {paginatedCouriers.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-6">
            {paginatedCouriers.map((courier) => {
              const isOnRoad = courier.status === 'jalan';
              return (
                <div
                  key={courier.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between hover:border-blue-300 transition"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div
                        onClick={() => setDetailCourier(courier)}
                        className="flex items-center gap-3 cursor-pointer group"
                      >
                        <div
                          className={`w-10 h-10 rounded-full font-bold text-xs flex items-center justify-center ${courier.avatarBg}`}
                        >
                          {courier.initials}
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 text-sm group-hover:text-blue-600 transition">
                            {courier.name}
                          </h3>
                          <p className="text-[11px] text-slate-400">
                            {courier.motor} •{' '}
                            <span className="font-semibold text-slate-600">{courier.plat}</span>
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                          isOnRoad
                            ? 'text-cyan-700 bg-cyan-50'
                            : 'text-emerald-700 bg-emerald-50'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current"></span>{' '}
                        {isOnRoad ? 'Di Jalan' : 'Standby Depo'}
                      </span>
                    </div>

                    {isOnRoad ? (
                      <div className="mt-4 p-3 rounded-xl border bg-blue-50/50 border-blue-100">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="text-slate-600">
                            Sedang Antar: <strong className="text-blue-600">{courier.orderId}</strong>
                          </span>
                          <span className="text-[10px] font-bold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-md">
                            Live di Monitoring
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 line-clamp-2">
                          {courier.desc}
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 bg-emerald-50/40 p-3 rounded-xl border border-emerald-100/60">
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="text-slate-600 font-medium">{courier.location}</span>
                          <span className="text-slate-400">Siaga Depo</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{courier.desc}</p>
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-3 text-[11px] text-slate-500">
                      <span className="flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />{' '}
                        {courier.finishedCount} Pengantaran Selesai
                      </span>
                      <span className="text-slate-400">{courier.departTime || 'Tersedia Segera'}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100">
                    {isOnRoad ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleCompleteDelivery(courier)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Selesai</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setContactCourier(courier)}
                          className="border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Hubungi</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenAssignModal(courier)}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2 rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <PackageCheck className="w-3.5 h-3.5" />
                          <span>Tugaskan Pesanan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setContactCourier(courier)}
                          className="border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Hubungi</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white px-4 py-3 rounded-2xl border border-slate-100 shadow-sm mb-6">
              <span className="text-xs text-slate-500">
                Halaman <strong>{safePage}</strong> dari <strong>{totalPages}</strong> (
                {filteredCouriers.length} Kurir)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center mb-6 shadow-sm">
          <p className="text-sm font-bold text-slate-700">Tidak ada armada kurir ditemukan</p>
        </div>
      )}

      {/* MODAL TAMBAH ARMADA */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Tambah Armada Kurir Baru</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddCourier} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Kurir</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Pak Ahmad Fauzi"
                  value={newCourierForm.name}
                  onChange={(e) => setNewCourierForm({ ...newCourierForm, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jenis Motor</label>
                  <input
                    type="text"
                    required
                    value={newCourierForm.motor}
                    onChange={(e) =>
                      setNewCourierForm({ ...newCourierForm, motor: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Plat Nomor</label>
                  <input
                    type="text"
                    required
                    placeholder="B 4512 KLM"
                    value={newCourierForm.plat}
                    onChange={(e) => setNewCourierForm({ ...newCourierForm, plat: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">No. HP / WhatsApp</label>
                <input
                  type="text"
                  placeholder="0812-xxxx-xxxx"
                  value={newCourierForm.phone}
                  onChange={(e) => setNewCourierForm({ ...newCourierForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  Simpan Armada
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TUGASKAN PESANAN */}
      {assignCourier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Tugaskan Pengantaran</h3>
                <p className="text-[11px] text-slate-400">
                  Kurir: <strong>{assignCourier.name}</strong> ({assignCourier.plat}) • Antrean
                  dari Manajemen Pesanan
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignCourier(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAssignOrder} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-2">
                  Pilih Order Belum Dikirim ({unshippedOrders.length})
                </label>
                {unshippedOrders.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-slate-500">
                    Semua pesanan di Manajemen Pesanan sudah ditugaskan atau selesai.
                  </div>
                ) : (
                  <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                    {unshippedOrders.map((o) => {
                      const isSelected = (selectedOrderId || unshippedOrders[0]?.id) === o.id;
                      return (
                        <div
                          key={o.id}
                          onClick={() => setSelectedOrderId(o.id)}
                          className={`cursor-pointer rounded-xl border p-3 transition ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/70'
                              : 'border-slate-200 bg-white hover:border-blue-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-blue-600">
                              {o.id} • <span className="text-slate-900">{o.product}</span>
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                executeAssignOrder(o);
                              }}
                              className="rounded-lg bg-blue-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-blue-700 cursor-pointer"
                            >
                              Tugaskan Sekarang
                            </button>
                          </div>
                          <p className="mt-1 font-semibold text-slate-700">
                            {o.customerName} ({o.customerPhone})
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {o.customerAddress} • {o.total} ({o.paymentLabel})
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAssignCourier(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={unshippedOrders.length === 0}
                  className="px-4 py-2 rounded-xl bg-blue-600 font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  Tugaskan Sekarang
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL HUBUNGI KURIR */}
      {contactCourier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Hubungi {contactCourier.name}</h3>
                <p className="text-[11px] text-slate-400">{contactCourier.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setContactCourier(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <a
                href={getWhatsappUrl(contactCourier)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Chat via WhatsApp</span>
              </a>
              <form onSubmit={handleSendInstruction} className="pt-2 border-t border-slate-100">
                <label className="block font-bold text-slate-700 mb-1">
                  Kirim Instruksi Cepat ke Aplikasi Kurir
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Tulis pesan dispatch..."
                    value={dispatchMessage}
                    onChange={(e) => setDispatchMessage(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PROFIL KURIR */}
      {detailCourier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Profil Armada Kurir</h3>
              <button
                type="button"
                onClick={() => setDetailCourier(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <p>
                <strong>Nama:</strong> {detailCourier.name}
              </p>
              <p>
                <strong>Armada:</strong> {detailCourier.motor} ({detailCourier.plat})
              </p>
              <p>
                <strong>No. Kontak:</strong> {detailCourier.phone}
              </p>
              <p>
                <strong>Area Kloter:</strong> {detailCourier.kloter || 'Depo Utama'}
              </p>
              <p>
                <strong>Trip Selesai Hari Ini:</strong> {detailCourier.finishedCount} Pesanan
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}