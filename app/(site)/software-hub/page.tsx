import { permanentRedirect } from 'next/navigation';

// The software hub moved into the DevUser area; one 308 hop, no stale .html target.
export default function SoftwareHubPage() {
  permanentRedirect('/devuser/dev');
}
