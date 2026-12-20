import { Suspense } from "react";
import { ServiceListScreen } from "@/components/ServiceListScreen";

export default function BusesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ServiceListScreen mode="bus" />
    </Suspense>
  );
}
