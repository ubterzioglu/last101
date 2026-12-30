import { Suspense } from 'react';
import SecurityNotesAdminClient from '@/components/admin/SecurityNotesAdminClient';

export default function SecurityNotesAdminPage() {
  return (
    <Suspense fallback={<div className="px-4 py-20 text-center text-sm text-muted">Yükleniyor...</div>}>
      <SecurityNotesAdminClient />
    </Suspense>
  );
}
