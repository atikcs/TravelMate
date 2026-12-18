"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { BackToExplore } from "@/components/BackToExplore";
import { useAuth } from "@/context/AuthContext";
import { companionApi, getApiErrorMessage } from "@/lib/api";
import {
  FALLBACK_GROUP_TRIPS,
  mapTravelRequestToGroupTrip,
  slugifyDestination,
  type GroupTrip,
} from "@/lib/travelmate-data";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function GroupTripDetailClient() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();

  const fallbackMatch =
    FALLBACK_GROUP_TRIPS.find((t) => t.slug === slug) ?? FALLBACK_GROUP_TRIPS[0];

  const [resolved, setResolved] = useState<{
    key: string;
    trip: GroupTrip;
    ownerId: string | null;
  } | null>(null);
  const [message, setMessage] = useState(
    "I’d love to join the group! I’m traveling from Dhaka."
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let active = true;

    const load = async () => {
      if (UUID_REGEX.test(slug)) {
        const req = await companionApi.getRequestById(slug);
        if (!active) return;
        setResolved({
          key: slug,
          trip: mapTravelRequestToGroupTrip(req),
          ownerId: req.userId,
        });
      } else {
        const list = await companionApi.listRequests();
        if (!active) return;
        const matched = list.find(
          (item) => slugifyDestination(item.destination) === slug
        );
        setResolved({
          key: slug,
          trip: matched ? mapTravelRequestToGroupTrip(matched) : fallbackMatch,
          ownerId: matched?.userId ?? null,
        });
      }
    };

    load().catch(() => {
      if (!active) return;
      setResolved({ key: slug, trip: fallbackMatch, ownerId: null });
    });

    return () => {
      active = false;
    };
  }, [slug, fallbackMatch]);

  const loading = Boolean(slug) && resolved?.key !== slug;
  const trip = resolved?.key === slug ? resolved.trip : fallbackMatch;
  const ownerId = resolved?.key === slug ? resolved.ownerId : null;
  const isOwner = Boolean(user?.id && ownerId && user.id === ownerId);

  const handleRequestJoin = async () => {
    if (!trip.id) {
      setError("Connect to the TravelMate backend to send a real join request.");
      return;
    }
    if (!isAuthenticated) {
      router.push(`/login?next=${encodeURIComponent(`/group-trips/${slug}`)}`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await companionApi.applyToRequest(trip.id, message.trim() || "Joining!");
      const query = new URLSearchParams({ trip: trip.title });
      router.push(`/request-sent?${query.toString()}`);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <Header active="none" />

      <main className="w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px] pt-[28px] md:pt-[62px] pb-[64px] md:pb-[96px]">
        <BackToExplore />

        <article className="grid grid-cols-1 lg:grid-cols-[minmax(0,614.5px)_minmax(0,558.6px)] gap-8 lg:gap-[74.9px] items-center">
          <div className="relative h-[300px] sm:h-[380px] lg:h-[500px] w-full overflow-hidden rounded-[22px]">
            <Image
              src={trip.image}
              alt={trip.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 615px"
              className="object-cover"
            />
          </div>

          <div>
            <p className="font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] text-[#00765f]">
              GROUP TRIP&nbsp;&nbsp;&nbsp;/ {trip.dates}
            </p>
            <h1 className="mt-[25px] font-bold text-[28px] md:text-[36.48px] leading-[34px] md:leading-[43.7px] tracking-[-1.2px] md:tracking-[-1.78px] text-[#102e2e]">
              {trip.title}
            </h1>
            <p className="mt-[24px] font-normal text-[16px] md:text-[18.24px] leading-[26px] md:leading-[29.5px] tracking-[-0.18px] text-[#526968]">
              From {trip.origin}&nbsp;&nbsp;•&nbsp;&nbsp;Hosted by {trip.host}
              &nbsp;&nbsp;•&nbsp;&nbsp;{trip.spotsLeft} spots left
            </p>
            <p className="mt-[26px] max-w-[535px] font-normal text-[16px] md:text-[18.24px] leading-[26px] md:leading-[29.5px] tracking-[-0.18px] text-[#526968]">
              {trip.description}
            </p>
            <p className="mt-[28px] font-bold text-[20px] md:text-[23.04px] leading-[27.6px] tracking-[-0.88px] text-[#102e2e]">
              BDT {trip.priceFormatted} per person
            </p>

            {!isOwner && (
              <label className="mt-[20px] block max-w-[460px]">
                <span className="block text-[13.44px] text-[#526968] mb-[6px]">
                  Note to host
                </span>
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={500}
                  className="w-full h-[46px] px-[14px] rounded-[12px] bg-[#f4f8f7] border border-[#dce7e4] text-[15px] text-[#102e2e] outline-none focus:border-[#00765f]"
                />
              </label>
            )}

            {error && (
              <div className="mt-[16px] max-w-[460px] rounded-[12px] border border-[#f2c6c6] bg-[#fff8f8] px-[14px] py-[10px] text-[14px] text-[#9b2c2c]">
                {error}
              </div>
            )}

            {isOwner ? (
              <button
                type="button"
                onClick={() => router.push("/my-trips")}
                className="mt-[24px] inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#e4f5ed] text-[#00765f] font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap cursor-pointer"
              >
                You host this trip · Manage in My trips
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting || loading}
                onClick={handleRequestJoin}
                className="mt-[24px] inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] disabled:opacity-60 text-white font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors cursor-pointer"
              >
                {submitting
                  ? "Sending request..."
                  : isAuthenticated
                    ? "Request to join →"
                    : "Sign in to request →"}
              </button>
            )}
          </div>
        </article>
      </main>
    </div>
  );
}
