import { redirect } from 'next/navigation';

/** Service Finder now lives in the Hizmet Rehberi page as the "Otomatik Tarama" tab. */
export default function ServiceFinderAdminPage() {
  redirect('/admin/hizmet-rehberi?tab=otomatik-tarama');
}
