import { redirect } from 'next/navigation';

/** The single-card "Ana Sayfa Yönetimi" hub was removed; home page news live under Haberler. */
export default function HomeAdminPage() {
  redirect('/admin/haberler');
}
