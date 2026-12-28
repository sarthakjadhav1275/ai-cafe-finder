import { CafeDetailClient } from "@/components/cafe/cafe-detail-client";

export const metadata = { title: "Cafe details" };

export default async function CafeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CafeDetailClient idOrSlug={id} />;
}

