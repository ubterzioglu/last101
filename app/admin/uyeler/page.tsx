import { Suspense } from 'react';
import MembersAdminClient from '@/components/admin/MembersAdminClient';

export default function MembersAdminPage() {
  return (
    <Suspense fallback={<div className="px-4 py-20 text-center text-sm text-muted">Yükleniyor...</div>}>
      <MembersAdminClient />
    </Suspense>
  );
}
