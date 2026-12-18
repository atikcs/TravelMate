"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { GroupTripCard } from "@/components/GroupTripCard";
import { companionApi } from "@/lib/api";
import {
  CITIES,
  FALLBACK_GROUP_TRIPS,
  PASSENGER_OPTIONS,
  mapTravelRequestToGroupTrip,
  type GroupTrip,
} from "@/lib/travelmate-data";

export function ExploreClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode") === "bus" ? "bus" : "train";

  const [mode, setMode] = useState<"train" | "bus">(initialMode);
  const [from, setFrom] = useState("Dhaka");
  const [to, setTo] = useState("Sylhet");
  const [departure, setDeparture] = useState("2027-01-15");
  const [passengers, setPassengers] = useState(1);
  const [trips, setTrips] = useState<GroupTrip[]>(FALLBACK_GROUP_TRIPS);

  useEffect(() => {
    let active = true;
    companionApi
      .listRequests({ openOnly: true })
      .then((items) => {
        if (!active || items.length === 0) return;
        setTrips(items.slice(0, 3).map(mapTravelRequestToGroupTrip));
      })
      .catch(() => {
        // Keep fallback cards when backend is offline.
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({
      from,
      to,
      date: departure,
      passengers: String(passengers),
    });
    router.push(`/${mode === "train" ? "trains" : "buses"}?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-white">
      <Header active="explore" />

      <main>
        {/* Hero Banner */}
        <section className="w-full max-w-[1440px] mx-auto px-[10.7px] md:px-6 xl:px-[39.6px]">
          <div className="relative h-[310px] md:h-[440px] w-full overflow-hidden rounded-[18px] md:rounded-[26px]">
            <Image
              src="/images/hero-train.png"
              alt="Scenic train passing through lush green tea gardens in Bangladesh"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 1361px"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#001a1ad1] to-[#001a1a00] to-[84%]"
            />

            <div className="relative z-10 px-[23.4px] pt-[40px] md:px-[72px] md:pt-[64px]">
              <h1 className="font-bold text-[37.44px] md:text-[73.248px] leading-[39.8px] md:leading-[77.8px] tracking-[-2.28px] md:tracking-[-4.38px]">
                <span className="block text-white">Go farther.</span>
                <span className="block text-[#dfff82]">Travel together.</span>
              </h1>
              <p className="mt-[18px] md:mt-[26px] max-w-[200px] md:max-w-none font-normal text-[15.36px] md:text-[20.16px] leading-[24.8px] md:leading-[32.6px] tracking-[-0.18px] text-white">
                Book a ride or find people heading your way.
              </p>
            </div>
          </div>
        </section>

        {/* Overlapping Search Card */}
        <section className="relative z-20 w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px] -mt-[54px] md:-mt-[90px]">
          <form
            onSubmit={handleSearch}
            className="bg-white border border-[#dce7e4] rounded-[20px] px-[12px] py-[12px] md:px-[28px] md:py-[22px]"
          >
            {/* Mode Tabs Row */}
            <div className="flex items-center justify-between h-[38px] md:h-[40px]">
              <div className="flex items-center gap-[4px]">
                <button
                  type="button"
                  onClick={() => setMode("train")}
                  className={`h-[38px] md:h-[40px] px-[13px] md:px-[23px] rounded-[12px] font-bold text-[13.44px] md:text-[15.36px] leading-[16.1px] md:leading-[18.4px] tracking-[-0.18px] transition-colors cursor-pointer ${
                    mode === "train"
                      ? "bg-[#e4f5ed] text-[#00765f]"
                      : "bg-transparent text-[#526968] hover:text-[#102e2e]"
                  }`}
                >
                  Train
                </button>
                <button
                  type="button"
                  onClick={() => setMode("bus")}
                  className={`h-[38px] md:h-[40px] px-[13px] md:px-[23px] rounded-[12px] font-bold text-[13.44px] md:text-[15.36px] leading-[16.1px] md:leading-[18.4px] tracking-[-0.18px] transition-colors cursor-pointer ${
                    mode === "bus"
                      ? "bg-[#e4f5ed] text-[#00765f]"
                      : "bg-transparent text-[#526968] hover:text-[#102e2e]"
                  }`}
                >
                  Bus
                </button>
              </div>

              <Link
                href="/group-trips"
                className="inline-flex items-center h-[37px] md:h-[40px] md:px-[23px] rounded-[12px] font-bold text-[12.48px] md:text-[15.36px] leading-[14.95px] md:leading-[18.4px] tracking-[-0.18px] text-[#00765f] hover:text-[#005f4c] whitespace-nowrap transition-colors"
              >
                Find a group&nbsp;&nbsp;→
              </Link>
            </div>

            {/* Search Fields */}
            <div className="mt-[12px] md:mt-[20px] grid grid-cols-2 lg:grid-cols-5 gap-[8px] md:gap-[12px]">
              <label className="block bg-[#f4f8f7] rounded-[12px] h-[65px] md:h-[76px] px-[9px] md:px-[18px] pt-[12px] md:pt-[15px] cursor-pointer focus-within:ring-2 focus-within:ring-[#00765f]">
                <span className="block font-normal text-[13.44px] leading-[16.1px] tracking-[-0.18px] text-[#526968]">
                  From
                </span>
                <div className="relative mt-[6px] md:mt-[7px]">
                  <select
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    className="w-full appearance-none bg-transparent font-bold text-[13.44px] md:text-[17.28px] leading-[16.1px] md:leading-[20.7px] tracking-[-0.18px] text-[#102e2e] pr-5 outline-none cursor-pointer"
                  >
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-[#102e2e] text-[13px] md:text-[15px]"
                  >
                    ⌄
                  </span>
                </div>
              </label>

              <label className="block bg-[#f4f8f7] rounded-[12px] h-[65px] md:h-[76px] px-[9px] md:px-[18px] pt-[12px] md:pt-[15px] cursor-pointer focus-within:ring-2 focus-within:ring-[#00765f]">
                <span className="block font-normal text-[13.44px] leading-[16.1px] tracking-[-0.18px] text-[#526968]">
                  To
                </span>
                <div className="relative mt-[6px] md:mt-[7px]">
                  <select
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    className="w-full appearance-none bg-transparent font-bold text-[13.44px] md:text-[17.28px] leading-[16.1px] md:leading-[20.7px] tracking-[-0.18px] text-[#102e2e] pr-5 outline-none cursor-pointer"
                  >
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-[#102e2e] text-[13px] md:text-[15px]"
                  >
                    ⌄
                  </span>
                </div>
              </label>

              <label className="block bg-[#f4f8f7] rounded-[12px] h-[65px] md:h-[76px] px-[9px] md:px-[18px] pt-[12px] md:pt-[15px] cursor-pointer focus-within:ring-2 focus-within:ring-[#00765f]">
                <span className="block font-normal text-[13.44px] leading-[16.1px] tracking-[-0.18px] text-[#526968]">
                  Departure
                </span>
                <input
                  type="date"
                  value={departure}
                  onChange={(e) => setDeparture(e.target.value)}
                  className="mt-[6px] md:mt-[7px] w-full bg-transparent font-bold text-[13.44px] md:text-[17.28px] leading-[16.1px] md:leading-[20.7px] tracking-[-0.18px] text-[#102e2e] outline-none cursor-pointer"
                />
              </label>

              <label className="block bg-[#f4f8f7] rounded-[12px] h-[65px] md:h-[76px] px-[9px] md:px-[18px] pt-[12px] md:pt-[15px] cursor-pointer focus-within:ring-2 focus-within:ring-[#00765f]">
                <span className="block font-normal text-[13.44px] leading-[16.1px] tracking-[-0.18px] text-[#526968]">
                  Passengers
                </span>
                <div className="relative mt-[6px] md:mt-[7px]">
                  <select
                    value={passengers}
                    onChange={(e) => setPassengers(Number(e.target.value))}
                    className="w-full appearance-none bg-transparent font-bold text-[13.44px] md:text-[17.28px] leading-[16.1px] md:leading-[20.7px] tracking-[-0.18px] text-[#102e2e] pr-5 outline-none cursor-pointer"
                  >
                    {PASSENGER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-[#102e2e] text-[13px] md:text-[15px]"
                  >
                    ⌄
                  </span>
                </div>
              </label>

              <button
                type="submit"
                className="col-span-2 lg:col-span-1 h-[42px] md:h-[76px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] text-white font-bold text-[13.44px] md:text-[15.36px] leading-[16.1px] md:leading-[18.4px] tracking-[-0.18px] flex items-center justify-center transition-colors cursor-pointer"
              >
                {mode === "train" ? "Search trains →" : "Search buses →"}
              </button>
            </div>
          </form>
        </section>

        {/* Trips you can join */}
        <section className="w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px] mt-[36px] md:mt-[62px] pb-[64px] md:pb-[96px]">
          <div className="flex items-center justify-between h-[41px] md:h-[48px]">
            <h2 className="font-bold text-[24px] md:text-[36.48px] leading-[28.75px] md:leading-[43.7px] tracking-[-1.18px] md:tracking-[-1.78px] text-[#102e2e]">
              Trips you can join
            </h2>
            <Link
              href="/group-trips"
              className="inline-flex items-center h-[41px] md:h-[48px] md:px-[23px] rounded-[12px] font-bold text-[12.48px] md:text-[15.36px] leading-[14.95px] md:leading-[18.4px] tracking-[-0.18px] text-[#00765f] hover:text-[#005f4c] whitespace-nowrap transition-colors"
            >
              View all trips&nbsp;&nbsp;→
            </Link>
          </div>

          <div className="mt-[26px] grid grid-cols-1 md:grid-cols-3 gap-[20px] md:gap-[24px]">
            {trips.map((trip) => (
              <GroupTripCard key={trip.slug} trip={trip} />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
