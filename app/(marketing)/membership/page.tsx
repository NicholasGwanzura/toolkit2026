import { permanentRedirect } from 'next/navigation';

// The membership page was removed; registration for each role starts on its own page.
export default function MembershipPage() {
  permanentRedirect('/for-technicians');
}
