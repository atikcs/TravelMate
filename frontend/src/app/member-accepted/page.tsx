"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MintStatusCard } from "@/components/MintStatusCard";

function MemberAcceptedContent() {
  const searchParams = useSearchParams();
  const name = searchParams.get("name") || "Samira";
  const destination = searchParams.get("destination") || "Srimangal";

  return (
    <MintStatusCard
      eyebrow="TRAVELMATE"
      title="Member accepted"
      description={`${name} joined your trip to ${destination}.`}
      actionLabel="View my trips"
      actionHref="/my-trips"
    />
  );
}

export default function MemberAcceptedPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <MemberAcceptedContent />
    </Suspense>
  );
}
