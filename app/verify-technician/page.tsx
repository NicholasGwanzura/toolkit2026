import TechnicianDirectory from '@/components/verify/TechnicianDirectory';
import TechnicianVerificationPortal from '@/components/verify/TechnicianVerificationPortal';

type SearchParams = Record<string, string | string[] | undefined>;

// The public page is a directory finder. Certificate QR/share links (?mode=certificate&q=…&token=…) and
// technician links (?q=…) still open that one result, with a link back to the directory.
export default async function VerifyTechnicianPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const has = (key: string) => Boolean((Array.isArray(params[key]) ? params[key]?.[0] : params[key])?.trim());
  const deepLink = has('q') || has('token');
  return deepLink ? <TechnicianVerificationPortal variant="public" deepLink /> : <TechnicianDirectory />;
}
