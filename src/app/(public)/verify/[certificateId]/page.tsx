import { redirect } from "next/navigation";

export default async function VerifyCertificateRedirect({
  params,
}: {
  params: Promise<{ certificateId: string }>;
}) {
  const { certificateId } = await params;
  redirect(`/verify?cert=${encodeURIComponent(certificateId)}`);
}
