"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MintStatusCard } from "@/components/MintStatusCard";

function MemberAcceptedContent() {
  const searchParams = useSearchParams();
  const name = searchParams.get("name") || "Samira";
  const destination = searchParams.get("destination") || "Srimangal";
  const groupId = searchParams.get("groupId");

  return (
    <MintStatusCard
      eyebrow="TRAVELMATE"
      title="Member accepted"
      description={`${name} joined your trip to ${destination}. You can now chat together in the group chat.`}
      actionLabel={groupId ? "Open group chat →" : "View my trips"}
      actionHref={groupId ? `/chat?group=${groupId}` : "/my-trips"}
      secondaryActionLabel={groupId ? "View my trips" : undefined}
      secondaryActionHref={groupId ? "/my-trips" : undefined}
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
