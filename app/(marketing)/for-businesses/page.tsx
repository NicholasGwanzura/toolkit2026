import { permanentRedirect } from 'next/navigation';

// Superseded by the combined suppliers and contractors page.
export default function ForBusinessesPage() {
  permanentRedirect('/for-suppliers-and-contractors');
}
