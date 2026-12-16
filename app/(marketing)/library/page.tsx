import { permanentRedirect } from 'next/navigation';

// Resources are for registered users only and live in the dashboard; signed-out visitors are sent to sign in.
export default function LibraryPage() {
  permanentRedirect('/resources');
}
