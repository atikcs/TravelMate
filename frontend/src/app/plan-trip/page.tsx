"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { BackToExplore } from "@/components/BackToExplore";
import { useAuth } from "@/context/AuthContext";
import { companionApi, getApiErrorMessage } from "@/lib/api";

export default function PlanTripPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const [destination, setDestination] = useState("Srimangal");
  const [departure, setDeparture] = useState("2027-02-05");
  const [groupSize, setGroupSize] = useState("6");
  const [budget, setBudget] = useState("4500");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push("/login?next=/plan-trip");
      return;
    }

    const cleanDestination = destination.trim() || "Srimangal";
    const parsedGroupSize = Math.max(2, Number(groupSize) || 6);
    const parsedBudget = Math.max(500, Number(budget) || 4500);

    setSubmitting(true);
    setError(null);
    try {
      await companionApi.createRequest({
        destination: cleanDestination,
        date: departure || "2027-02-05",
        maxMembers: parsedGroupSize,
        budget: parsedBudget,
        description: `Group trip to ${cleanDestination} leaving from Dhaka.`,
      });
      router.push("/my-trips");
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <Header active="plan-trip" />

      <main className="w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px] pt-[28px] md:pt-[62px] pb-[64px] md:pb-[96px]">
        <BackToExplore />

        <section className="mx-auto max-w-[860px] rounded-[24px] bg-[#edf7f3] px-[24px] py-[40px] md:px-[50px] md:pt-[74px] md:pb-[50px]">
          <h1 className="font-bold text-[28px] md:text-[36.48px] leading-[34px] md:leading-[43.7px] tracking-[-1.2px] md:tracking-[-1.78px] text-[#102e2e]">
            Plan a trip
          </h1>
          <p className="mt-[24px] font-normal text-[16px] md:text-[18.24px] leading-[26px] md:leading-[29.5px] tracking-[-0.18px] text-[#526968]">
            Invite travelers leaving from Dhaka.
          </p>

          {error && (
            <div className="mt-[20px] rounded-[12px] border border-[#f2c6c6] bg-white px-[16px] py-[12px] text-[14px] text-[#9b2c2c]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-[26px]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
              <label className="block bg-white rounded-[12px] h-[76px] px-[18px] pt-[15px] focus-within:ring-2 focus-within:ring-[#00765f]">
                <span className="block font-normal text-[13.44px] leading-[16.1px] tracking-[-0.18px] text-[#102e2e]">
                  Destination
                </span>
                <input
                  type="text"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="mt-[7px] w-full bg-transparent font-bold text-[17.28px] leading-[20.7px] tracking-[-0.18px] text-[#102e2e] outline-none"
                />
              </label>

              <label className="block bg-white rounded-[12px] h-[76px] px-[18px] pt-[15px] focus-within:ring-2 focus-within:ring-[#00765f]">
                <span className="block font-normal text-[13.44px] leading-[16.1px] tracking-[-0.18px] text-[#102e2e]">
                  Departure
                </span>
                <input
                  type="date"
                  required
                  value={departure}
                  onChange={(e) => setDeparture(e.target.value)}
                  className="mt-[7px] w-full bg-transparent font-bold text-[17.28px] leading-[20.7px] tracking-[-0.18px] text-[#102e2e] outline-none"
                />
              </label>

              <label className="block bg-white rounded-[12px] h-[74px] px-[18px] pt-[15px] focus-within:ring-2 focus-within:ring-[#00765f]">
                <span className="block font-normal text-[13.44px] leading-[16.1px] tracking-[-0.18px] text-[#102e2e]">
                  Group size
                </span>
                <input
                  type="number"
                  min={2}
                  max={30}
                  required
                  value={groupSize}
                  onChange={(e) => setGroupSize(e.target.value)}
                  className="mt-[7px] w-full bg-transparent font-bold text-[17.28px] leading-[20.7px] tracking-[-0.18px] text-[#102e2e] outline-none"
                />
              </label>

              <label className="block bg-white rounded-[12px] h-[74px] px-[18px] pt-[15px] focus-within:ring-2 focus-within:ring-[#00765f]">
                <span className="block font-normal text-[13.44px] leading-[16.1px] tracking-[-0.18px] text-[#102e2e]">
                  Budget per person (BDT)
                </span>
                <input
                  type="number"
                  min={500}
                  step={100}
                  required
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="mt-[7px] w-full bg-transparent font-bold text-[17.28px] leading-[20.7px] tracking-[-0.18px] text-[#102e2e] outline-none"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-[12px] w-full sm:w-[374px] h-[48px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] disabled:opacity-60 text-white font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] flex items-center justify-center transition-colors cursor-pointer"
            >
              {submitting
                ? "Creating trip..."
                : isAuthenticated
                  ? "Create trip"
                  : "Sign in to create trip"}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
