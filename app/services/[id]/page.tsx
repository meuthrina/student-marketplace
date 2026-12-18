import { redirect } from 'next/navigation';

export default async function ServiceDetailRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/cari-jasa/${id}`);
}
