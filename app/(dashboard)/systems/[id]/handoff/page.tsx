"use client";

import { useParams } from "next/navigation";
import { HandoffDoc } from "@/components/handoff-doc";

export default function HandoffPage() {
  const { id } = useParams<{ id: string }>();
  return <HandoffDoc systemId={id} />;
}
