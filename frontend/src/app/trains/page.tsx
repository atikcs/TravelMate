import { Suspense } from "react";
import { ServiceListScreen } from "@/components/ServiceListScreen";

export default function TrainsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ServiceListScreen mode="train" />
    </Suspense>
  );
}
