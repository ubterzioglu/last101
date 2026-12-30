import { redirect } from 'next/navigation';

/** The app guide is now the "Uygulama" tab of /admin/rehber. */
export default function UygulamaRehberiPage() {
  redirect('/admin/rehber?tab=uygulama');
}
