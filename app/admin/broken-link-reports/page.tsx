import { redirect } from 'next/navigation';

/** Broken link reports now live in İşe Alım Ajansları as the "Bildirimler" tab. */
export default function BrokenLinkReportsAdminPage() {
  redirect('/admin/recruitment-agencies?tab=bildirimler');
}
