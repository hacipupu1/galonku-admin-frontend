'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from './sidebar'; // sesuaikan jika nama file/path berbeda
import Header from './header';   // sesuaikan jika nama file/path berbeda

const VALID_PREFIXES = [
  '/dashboard',
  '/manajemenpesanan',
  '/manajemen-pesanan',
  '/products',
  '/produk-stok',
  '/monitoring',
  '/laporankeu',
  '/laporan-keuangan',
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';

  const isKnownAdminRoute = VALID_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (pathname === '/login' || pathname === '/' || !isKnownAdminRoute) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Sidebar />
      <div className="pl-[260px]">
        <Header />
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}