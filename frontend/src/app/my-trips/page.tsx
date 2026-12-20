"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { BackToExplore } from "@/components/BackToExplore";
import { useAuth } from "@/context/AuthContext";
import {
  companionApi,
  getApiErrorMessage,
  transportApi,
  type TransportBookingDto,
  type TravelProposalDto,
  type TravelRequestDto,
} from "@/lib/api";
import { seatNumberToLabel } from "@/lib/travelmate-data";

export default function MyTripsPage() {
  const router = useRouter();
  const { user, isAuthenticated, hydrated, logout } = useAuth();

  const [data, setData] = useState<{
    userId: string;
    bookings: TransportBookingDto[];
    proposals: TravelProposalDto[];
    hostedTrips: TravelRequestDto[];
    pendingInbox: TravelProposalDto[];
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (!hydrated || !isAuthenticated || !user?.id) return;
    let active = true;
    const currentUserId = user.id;

    Promise.all([
      transportApi.myBookings(),
      companionApi.myProposals(),
      companionApi.myRequests(),
    ])
      .then(async ([myBookings, myProposals, myHosted]) => {
        if (!active) return;
        const inboxLists = await Promise.all(
          myHosted.map((req) =>
            companionApi.getProposalsInbox(req.id).catch(() => [])
          )
        );
        if (!active) return;
        setData({
          userId: currentUserId,
          bookings: myBookings,
          proposals: myProposals,
          hostedTrips: myHosted,
          pendingInbox: inboxLists.flat().filter((p) => p.status === "Pending"),
          error: null,
        });
      })
      .catch((err) => {
        if (!active) return;
        setData({
          userId: currentUserId,
          bookings: [],
          proposals: [],
          hostedTrips: [],
          pendingInbox: [],
          error: getApiErrorMessage(err),
        });
      });

    return () => {
      active = false;
    };
  }, [hydrated, isAuthenticated, user?.id]);

  const loading =
    !hydrated ||
    (isAuthenticated && Boolean(user?.id) && data?.userId !== user?.id);
  const bookings = data?.userId === user?.id ? data?.bookings ?? [] : [];
  const proposals = data?.userId === user?.id ? data?.proposals ?? [] : [];
  const hostedTrips = data?.userId === user?.id ? data?.hostedTrips ?? [] : [];
  const pendingInbox =
    data?.userId === user?.id ? data?.pendingInbox ?? [] : [];
  const error = data?.userId === user?.id ? data?.error ?? null : null;

  const handleSignOut = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-white">
      <Header active="my-trips" />

      <main className="w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px] pt-[28px] md:pt-[62px] pb-[64px] md:pb-[96px]">
        <BackToExplore />

        <section className="mx-auto max-w-[860px] rounded-[24px] bg-[#edf7f3] px-[24px] py-[40px] md:px-[50px] md:pt-[74px] md:pb-[50px]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="font-bold text-[28px] md:text-[36.48px] leading-[34px] md:leading-[43.7px] tracking-[-1.2px] md:tracking-[-1.78px] text-[#102e2e]">
              My trips
            </h1>

            {isAuthenticated && user && (
              <div className="flex items-center gap-3">
                <span className="text-[14px] font-medium text-[#526968]">
                  {user.fullName}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="h-[36px] px-[14px] rounded-[10px] bg-white text-[#526968] hover:text-[#102e2e] font-bold text-[13.5px] cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="mt-[26px] flex flex-col gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-[32px] w-3/4 rounded-[10px] bg-white/70 animate-pulse"
                />
              ))}
            </div>
          ) : !isAuthenticated ? (
            <div className="mt-[24px]">
              <p className="font-normal text-[16px] md:text-[18.24px] leading-[26px] md:leading-[29.5px] tracking-[-0.18px] text-[#526968]">
                Sign in to view your booked rides, join requests, and hosted
                group trips.
              </p>
              <Link
                href="/login?next=/my-trips"
                className="mt-[24px] inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] text-white font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px]"
              >
                Sign in →
              </Link>
            </div>
          ) : (
            <>
              {error && (
                <div className="mt-[20px] rounded-[12px] border border-[#f2c6c6] bg-white px-[16px] py-[12px] text-[14px] text-[#9b2c2c]">
                  {error}
                </div>
              )}

              <div className="mt-[24px] flex flex-col gap-[18px]">
                {bookings.length === 0 && proposals.length === 0 && (
                  <p className="font-normal text-[16px] md:text-[18.24px] leading-[26px] md:leading-[29.5px] tracking-[-0.18px] text-[#526968]">
                    No transport bookings or join requests yet.
                  </p>
                )}

                {bookings.map((booking) => {
                  const seatLabels = (booking.seats ?? [booking.seat])
                    .map(seatNumberToLabel)
                    .join(", ");
                  return (
                    <p
                      key={booking.id}
                      className="font-normal text-[16px] md:text-[18.24px] leading-[26px] md:leading-[29.5px] tracking-[-0.18px] text-[#526968]"
                    >
                      {booking.origin || "Dhaka"} →{" "}
                      {booking.destination || "Sylhet"} •{" "}
                      {booking.travelDate || ""} •{" "}
                      {booking.transportName || booking.mode} • {seatLabels} •
                      BDT {Math.round(booking.totalAmount)}
                    </p>
                  );
                })}

                {proposals.map((prop) => (
                  <div
                    key={prop.id}
                    className="flex flex-wrap items-center justify-between gap-3"
                  >
                    <p className="font-normal text-[16px] md:text-[18.24px] leading-[26px] md:leading-[29.5px] tracking-[-0.18px] text-[#526968]">
                      {prop.tripDestination || "Group trip"} •{" "}
                      {prop.status === "Pending"
                        ? "Request pending"
                        : prop.status === "Rejected"
                          ? "Request declined"
                          : prop.status}
                    </p>
                    {prop.status === "Accepted" && prop.travelGroupId && (
                      <Link
                        href={`/chat?group=${prop.travelGroupId}`}
                        className="inline-flex items-center justify-center h-[38px] px-[16px] rounded-[10px] bg-[#00765f] hover:bg-[#00624f] text-white font-bold text-[13.5px] whitespace-nowrap transition-colors"
                      >
                        Open group chat →
                      </Link>
                    )}
                  </div>
                ))}
              </div>

              {hostedTrips.length > 0 && (
                <div className="mt-[28px] flex flex-col gap-[24px]">
                  {hostedTrips.map((trip) => (
                    <div
                      key={trip.id}
                      className="flex flex-wrap items-start justify-between gap-4"
                    >
                      <div>
                        <h2 className="font-bold text-[20px] md:text-[23.04px] leading-[27.6px] tracking-[-0.88px] text-[#102e2e]">
                          Hosting · {trip.destination}
                        </h2>
                        <p className="mt-[10px] font-normal text-[16px] md:text-[18.24px] leading-[26px] md:leading-[29.5px] tracking-[-0.18px] text-[#526968]">
                          {trip.date} • {trip.members} of {trip.maxMembers}{" "}
                          travelers
                          {trip.budget
                            ? ` • BDT ${Math.round(trip.budget)} each`
                            : ""}
                        </p>
                      </div>
                      {trip.travelGroupId && (
                        <Link
                          href={`/chat?group=${trip.travelGroupId}`}
                          className="inline-flex items-center justify-center h-[42px] px-[18px] rounded-[12px] bg-white hover:bg-[#e4f5ed] text-[#00765f] border border-[#dce7e4] font-bold text-[14px] whitespace-nowrap transition-colors"
                        >
                          Group chat →
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {pendingInbox.length > 0 && (
                <div className="mt-[26px] flex flex-wrap gap-3">
                  {pendingInbox.map((req) => (
                    <Link
                      key={req.id}
                      href={`/review-request?requestId=${req.travelRequestId}&proposalId=${req.id}`}
                      className="inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] text-white font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors"
                    >
                      Review request from {req.applicantName || "traveler"}
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
