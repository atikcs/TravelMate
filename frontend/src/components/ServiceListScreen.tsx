"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { BackToExplore } from "@/components/BackToExplore";
import { getApiErrorMessage, transportApi, type ScheduleDto } from "@/lib/api";
import { formatTimeRange } from "@/lib/travelmate-data";

interface ServiceListScreenProps {
  mode: "train" | "bus";
}

export function ServiceListScreen({ mode }: ServiceListScreenProps) {
  const searchParams = useSearchParams();
  const from = searchParams.get("from") || "Dhaka";
  const to = searchParams.get("to") || "Sylhet";
  const date = searchParams.get("date") || "2027-01-15";
  const passengers = Number(searchParams.get("passengers") || "1") || 1;

  const queryKey = `${mode}:${from}:${to}:${date}`;
  const [result, setResult] = useState<{
    key: string;
    schedules: ScheduleDto[];
    error: string | null;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const apiMode = mode === "train" ? "Train" : "Bus";

    transportApi
      .listSchedules({ origin: from, destination: to, date, mode: apiMode })
      .then((data) => {
        if (!active) return;
        setResult({ key: queryKey, schedules: data, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setResult({
          key: queryKey,
          schedules: [],
          error: getApiErrorMessage(err),
        });
      });

    return () => {
      active = false;
    };
  }, [from, to, date, mode, queryKey]);

  const loading = result?.key !== queryKey;
  const schedules = result?.key === queryKey ? result.schedules : [];
  const error = result?.key === queryKey ? result.error : null;

  return (
    <div className="min-h-screen bg-white">
      <Header active="none" />

      <main className="w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px] pt-[28px] md:pt-[62px] pb-[64px] md:pb-[96px]">
        <BackToExplore />

        <h1 className="font-bold text-[28px] md:text-[36.48px] leading-[34px] md:leading-[43.7px] tracking-[-1.2px] md:tracking-[-1.78px] text-[#102e2e]">
          {from} → {to}
        </h1>
        <p className="mt-[18px] font-normal text-[15.36px] leading-[24.8px] tracking-[-0.18px] text-[#526968]">
          {date} • {passengers} passenger(s)&nbsp;&nbsp;•&nbsp;&nbsp;
          {mode === "train" ? "Train" : "Bus"} departures
        </p>

        {error && (
          <div className="mt-[24px] rounded-[16px] border border-[#f2c6c6] bg-[#fff8f8] px-[20px] py-[16px] text-[15px] text-[#9b2c2c]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-[26px] flex flex-col gap-[18px]">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[110px] rounded-[20px] border border-[#dce7e4] bg-[#f4f8f7] animate-pulse"
              />
            ))}
          </div>
        ) : schedules.length === 0 && !error ? (
          <div className="mt-[26px] rounded-[20px] bg-[#edf7f3] p-[32px]">
            <h2 className="font-bold text-[22px] text-[#102e2e]">
              No {mode} departures found for {from} → {to} on {date}
            </h2>
            <p className="mt-[10px] text-[15.36px] text-[#526968]">
              Try searching Dhaka → Sylhet on 2027-01-15, or seed demo schedules
              in the backend.
            </p>
            <Link
              href={`/${mode === "train" ? "trains" : "buses"}?from=Dhaka&to=Sylhet&date=2027-01-15&passengers=${passengers}`}
              className="mt-[20px] inline-flex items-center justify-center h-[44px] px-[20px] rounded-[12px] bg-[#00765f] text-white font-bold text-[15px]"
            >
              Show Dhaka → Sylhet (2027-01-15)
            </Link>
          </div>
        ) : (
          <div className="mt-[26px] flex flex-col gap-[18px]">
            {schedules.map((schedule) => {
              const serviceName = schedule.transportName || `${schedule.mode} Service`;
              const seatParams = new URLSearchParams({
                scheduleId: schedule.id,
                mode,
                service: serviceName,
                from: schedule.origin,
                to: schedule.destination,
                date: schedule.date,
                passengers: String(passengers),
                fare: String(Math.round(schedule.price)),
              });

              return (
                <div
                  key={schedule.id}
                  className="bg-white border border-[#dce7e4] rounded-[20px] px-[20px] py-[22px] md:px-[30px] md:py-0 md:h-[110px] flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div className="md:w-[320px]">
                    <h2 className="font-bold text-[20px] md:text-[23.04px] leading-[27.6px] tracking-[-0.88px] text-[#102e2e]">
                      {serviceName}
                    </h2>
                  </div>

                  <div className="font-normal text-[15.36px] leading-[24.8px] tracking-[-0.18px] text-[#526968]">
                    {formatTimeRange(schedule.departureTime)}
                  </div>

                  <div className="font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] text-[#00765f]">
                    BDT {Math.round(schedule.price)}
                  </div>

                  <Link
                    href={`/seats?${seatParams.toString()}`}
                    className="inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] text-white font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors"
                  >
                    Select seats
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
