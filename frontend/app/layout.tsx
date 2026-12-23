import React from 'react';
import './globals.css';
import { AppShell } from '../components/layout/AppShell';

export const metadata = {
  title: 'Mekong Green AI — Cổng Quản trị Nội bộ',
  description:
    'Hệ thống quản trị điều hành Công ty TNHH Công nghệ Mekong Green AI: Dự án, Biên bản họp BB-MGAI, Chấm công, Thực tập sinh & Khóa luận, Trợ lý AI.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-[#F8FAFC] text-slate-900 antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
