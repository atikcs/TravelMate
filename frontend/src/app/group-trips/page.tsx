"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { BackToExplore } from "@/components/BackToExplore";
import { GroupTripCard } from "@/components/GroupTripCard";
import { companionApi } from "@/lib/api";
import {
  FALLBACK_GROUP_TRIPS,
  mapTravelRequestToGroupTrip,
  type GroupTrip,
} from "@/lib/travelmate-data";

export default function GroupTripsPage() {
  const [trips, setTrips] = useState<GroupTrip[]>(FALLBACK_GROUP_TRIPS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    companionApi
      .listRequests({ openOnly: true })
      .then((items) => {
        if (!active || items.length === 0) return;
        setTrips(items.map(mapTravelRequestToGroupTrip));
      })
      .catch(() => {
        // Keep fallback trips when backend is unreachable.
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <Header active="group-trips" />

      <main className="w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px] pt-[28px] md:pt-[62px] pb-[64px] md:pb-[96px]">
        <BackToExplore />

        <h1 className="font-bold text-[28px] md:text-[36.48px] leading-[34px] md:leading-[43.7px] tracking-[-1.2px] md:tracking-[-1.78px] text-[#102e2e]">
          Find a group trip
        </h1>

        {loading ? (
          <div className="mt-[26px] grid grid-cols-1 md:grid-cols-3 gap-[20px] md:gap-[24px]">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[348.8px] rounded-[20px] border border-[#dce7e4] bg-[#f4f8f7] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="mt-[26px] grid grid-cols-1 md:grid-cols-3 gap-[20px] md:gap-[24px]">
            {trips.map((trip) => (
              <GroupTripCard key={trip.slug} trip={trip} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
