import { Suspense } from "react";
import { GroupTripDetailClient } from "@/components/GroupTripDetailClient";
import { FALLBACK_GROUP_TRIPS } from "@/lib/travelmate-data";

export function generateStaticParams() {
  return FALLBACK_GROUP_TRIPS.map((trip) => ({ slug: trip.slug }));
}

export default function GroupTripDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <GroupTripDetailClient />
    </Suspense>
  );
}
