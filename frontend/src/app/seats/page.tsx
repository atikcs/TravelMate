"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { BackToExplore } from "@/components/BackToExplore";
import { useAuth } from "@/context/AuthContext";
import { getApiErrorMessage, transportApi, type SeatDto } from "@/lib/api";
import { seatNumberToLabel } from "@/lib/travelmate-data";

function SeatsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useAuth();

  const scheduleId = searchParams.get("scheduleId") || "";
  const service = searchParams.get("service") || "Parabat Express";
  const from = searchParams.get("from") || "Dhaka";
  const to = searchParams.get("to") || "Sylhet";
  const date = searchParams.get("date") || "2027-01-15";
  const passengers = Math.max(
    1,
    Number(searchParams.get("passengers") || "1") || 1
  );
  const farePerSeat = Math.max(
    1,
    Number(searchParams.get("fare") || "750") || 750
  );

  const [seatState, setSeatState] = useState<{
    key: string;
    seats: SeatDto[];
    error: string | null;
  } | null>(null);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!scheduleId) return;
    let active = true;
    transportApi
      .getSeats(scheduleId)
      .then((data) => {
        if (!active) return;
        setSeatState({ key: scheduleId, seats: data, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setSeatState({
          key: scheduleId,
          seats: [],
          error: getApiErrorMessage(err),
        });
      });
    return () => {
      active = false;
    };
  }, [scheduleId]);

  const loading = Boolean(scheduleId) && seatState?.key !== scheduleId;
  const seats = seatState?.key === scheduleId ? seatState.seats : [];
  const loadError = seatState?.key === scheduleId ? seatState.error : null;
  const error = actionError ?? loadError;

  const fallbackSeats: SeatDto[] = Array.from({ length: 16 }, (_, idx) => ({
    id: `seat-${idx + 1}`,
    scheduleId,
    seatNumber: idx + 1,
    seatCode: seatNumberToLabel(idx + 1),
    class: "Standard",
    status: "Available",
    heldUntil: null,
  }));

  const displaySeats = seats.length > 0 ? seats : fallbackSeats;

  const toggleSeat = (seat: SeatDto) => {
    if (seat.status !== "Available") return;
    setActionError(null);
    setSelectedNumbers((prev) => {
      if (prev.includes(seat.seatNumber)) {
        return prev.filter((item) => item !== seat.seatNumber);
      }
      if (passengers === 1) {
        return [seat.seatNumber];
      }
      if (prev.length >= passengers) {
        return [...prev.slice(1), seat.seatNumber];
      }
      return [...prev, seat.seatNumber];
    });
  };

  const firstAvailable =
    displaySeats.find((s) => s.status === "Available")?.seatNumber ?? 1;
  const effectiveNumbers =
    selectedNumbers.length > 0 ? selectedNumbers : [firstAvailable];
  const totalFare = farePerSeat * effectiveNumbers.length;

  const handleSaveBooking = async () => {
    if (!scheduleId) {
      setActionError("Select a departure schedule first.");
      return;
    }
    if (!isAuthenticated) {
      const current = `${window.location.pathname}${window.location.search}`;
      router.push(`/login?next=${encodeURIComponent(current)}`);
      return;
    }

    setSubmitting(true);
    setActionError(null);
    try {
      const booking = await transportApi.bookSeats({
        scheduleId,
        seats: effectiveNumbers,
      });
      const seatLabels = effectiveNumbers.map(seatNumberToLabel).join(", ");
      const params = new URLSearchParams({
        from,
        to,
        date,
        service,
        seats: seatLabels,
        total: String(Math.round(booking.totalAmount || totalFare)),
        ref: booking.bookingReference || "",
      });
      router.push(`/booking-saved?${params.toString()}`);
    } catch (err) {
      setActionError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <Header active="none" />

      <main className="w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px] pt-[28px] md:pt-[62px] pb-[64px] md:pb-[96px]">
        <BackToExplore />

        <section className="mx-auto max-w-[860px] rounded-[24px] bg-[#edf7f3] px-[24px] py-[40px] md:px-[50px] md:py-[74px]">
          <h1 className="font-bold text-[28px] md:text-[36.48px] leading-[34px] md:leading-[43.7px] tracking-[-1.2px] md:tracking-[-1.78px] text-[#102e2e]">
            Choose your seats
          </h1>
          <p className="mt-[24px] font-normal text-[16px] md:text-[18.24px] leading-[26px] md:leading-[29.5px] tracking-[-0.18px] text-[#526968]">
            {from} → {to} • {service} • Select {passengers}
          </p>

          {error && (
            <div className="mt-[20px] rounded-[12px] border border-[#f2c6c6] bg-white px-[16px] py-[12px] text-[14px] text-[#9b2c2c]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-[26px] grid grid-cols-4 gap-[12px] max-w-[360px]">
              {Array.from({ length: 16 }, (_, i) => (
                <div
                  key={i}
                  className="h-[48px] rounded-[12px] bg-white/70 animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div
              role="group"
              aria-label="Seat grid"
              className="mt-[26px] grid grid-cols-4 gap-[12px] max-w-[360px]"
            >
              {displaySeats.map((seat) => {
                const isSelected = selectedNumbers.includes(seat.seatNumber);
                const isUnavailable = seat.status !== "Available";
                const label = seatNumberToLabel(seat.seatNumber);

                return (
                  <button
                    key={seat.id}
                    type="button"
                    disabled={isUnavailable}
                    aria-pressed={isSelected}
                    title={isUnavailable ? `${label} (${seat.status})` : label}
                    onClick={() => toggleSeat(seat)}
                    className={`h-[48px] rounded-[12px] font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] transition-colors ${
                      isUnavailable
                        ? "bg-[#dce7e4] text-[#526968] opacity-60 cursor-not-allowed line-through"
                        : isSelected
                          ? "bg-[#00765f] text-white cursor-pointer"
                          : "bg-white text-[#102e2e] hover:bg-[#e4f5ed] cursor-pointer"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            disabled={submitting || loading}
            onClick={handleSaveBooking}
            className="mt-[32px] inline-flex items-center justify-center h-[48px] px-[28px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] disabled:opacity-60 text-white font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors cursor-pointer"
          >
            {submitting
              ? "Saving booking..."
              : isAuthenticated
                ? `Confirm booking · BDT ${totalFare}`
                : `Sign in to book · BDT ${totalFare}`}
          </button>
        </section>
      </main>
    </div>
  );
}

export default function SeatsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <SeatsContent />
    </Suspense>
  );
}
