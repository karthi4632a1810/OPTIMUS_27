import { redirect } from 'next/navigation';
/** Target of the QR code: staff phones that open the URL directly land in the portal with the token pre-loaded. */
export default async function R({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  redirect(`/checkin?token=${encodeURIComponent(token)}`);
}
