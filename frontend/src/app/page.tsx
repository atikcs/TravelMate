import { Suspense } from "react";
import { ExploreClient } from "@/components/ExploreClient";

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ExploreClient />
    </Suspense>
  );
}
