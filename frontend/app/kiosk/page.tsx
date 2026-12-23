'use client';

import React from 'react';
import { QrKioskDisplay } from '../../components/attendance/QrKioskDisplay';

export default function KioskModePage() {
  return (
    <main className="max-w-5xl mx-auto p-6 space-y-6">
      <QrKioskDisplay />
    </main>
  );
}
