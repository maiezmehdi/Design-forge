"use client";

import { useParams } from "next/navigation";
import { VersionHistory } from "@/components/version-history";

export default function HistoryPage() {
  const { id } = useParams<{ id: string }>();
  return <VersionHistory systemId={id} />;
}
