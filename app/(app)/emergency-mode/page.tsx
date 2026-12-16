import { permanentRedirect } from 'next/navigation';

export default function EmergencyModeRedirect() {
  permanentRedirect('/safety-center');
}
