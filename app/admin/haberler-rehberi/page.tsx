import { redirect } from 'next/navigation';

/** The news guide is now the "Kılavuz" tab of the news admin. */
export default function AdminNewsGuidePage() {
  redirect('/admin/haberler?tab=kilavuz');
}
