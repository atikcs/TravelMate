"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MintStatusCard } from "@/components/MintStatusCard";

function BookingSavedContent() {
  const searchParams = useSearchParams();
  const from = searchParams.get("from") || "Dhaka";
  const to = searchParams.get("to") || "Sylhet";
  const date = searchParams.get("date") || "2027-01-15";
  const service = searchParams.get("service") || "Parabat Express";
  const seats = searchParams.get("seats") || "A1";
  const total = searchParams.get("total") || "750";
  const ref = searchParams.get("ref");

  return (
    <MintStatusCard
      eyebrow={ref ? `TRAVELMATE · ${ref}` : "TRAVELMATE"}
      title="Booking saved"
      description={`${from} → ${to} • ${date} • ${service} • ${seats} • BDT ${total}`}
      actionLabel="View my trips"
      actionHref="/my-trips"
    />
  );
}

export default function BookingSavedPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <BookingSavedContent />
    </Suspense>
  );
}
