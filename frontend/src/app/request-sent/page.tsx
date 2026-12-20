"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MintStatusCard } from "@/components/MintStatusCard";

function RequestSentContent() {
  const searchParams = useSearchParams();
  const tripTitle = searchParams.get("trip") || "Sajek Valley";

  return (
    <MintStatusCard
      eyebrow="TRAVELMATE"
      title="Request sent"
      description={`${tripTitle} • Waiting for host approval.`}
      actionLabel="View my trips"
      actionHref="/my-trips"
    />
  );
}

export default function RequestSentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <RequestSentContent />
    </Suspense>
  );
}
