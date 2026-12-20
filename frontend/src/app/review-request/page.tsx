"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { BackToExplore } from "@/components/BackToExplore";
import { useAuth } from "@/context/AuthContext";
import {
  companionApi,
  getApiErrorMessage,
  type TravelProposalDto,
} from "@/lib/api";

function ReviewRequestContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, hydrated, user } = useAuth();

  const requestId = searchParams.get("requestId") || "";
  const proposalId = searchParams.get("proposalId") || "";
  const queryKey = `${user?.id ?? ""}:${requestId}:${proposalId}`;

  const [state, setState] = useState<{
    key: string;
    proposal: TravelProposalDto | null;
    error: string | null;
  } | null>(null);
  const [submitting, setSubmitting] = useState<"accept" | "reject" | null>(
    null
  );
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated || !isAuthenticated || !user?.id) return;
    let active = true;

    const load = async (): Promise<TravelProposalDto | null> => {
      if (requestId) {
        const list = await companionApi.getProposalsInbox(requestId);
        const found = proposalId
          ? list.find((p) => p.id === proposalId)
          : list.find((p) => p.status === "Pending") ?? list[0];
        return found ?? null;
      }

      const myHosted = await companionApi.myRequests();
      for (const req of myHosted) {
        const inbox = await companionApi.getProposalsInbox(req.id);
        const pending = inbox.find((p) => p.status === "Pending");
        if (pending) return pending;
      }
      return null;
    };

    load()
      .then((found) => {
        if (!active) return;
        setState({ key: queryKey, proposal: found, error: null });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          key: queryKey,
          proposal: null,
          error: getApiErrorMessage(err),
        });
      });

    return () => {
      active = false;
    };
  }, [hydrated, isAuthenticated, user?.id, requestId, proposalId, queryKey]);

  const loading =
    !hydrated || (isAuthenticated && Boolean(user?.id) && state?.key !== queryKey);
  const proposal = state?.key === queryKey ? state.proposal : null;
  const error = actionError ?? (state?.key === queryKey ? state.error : null);

  const handleAccept = async () => {
    if (!proposal) return;
    setSubmitting("accept");
    setActionError(null);
    try {
      const updated = await companionApi.acceptProposal(proposal.id);
      const query = new URLSearchParams({
        name: proposal.applicantName || "Traveler",
        destination: proposal.tripDestination || "your trip",
      });
      if (updated.travelGroupId || proposal.travelGroupId) {
        query.set(
          "groupId",
          updated.travelGroupId || proposal.travelGroupId || ""
        );
      }
      router.push(`/member-accepted?${query.toString()}`);
    } catch (err) {
      setActionError(getApiErrorMessage(err));
    } finally {
      setSubmitting(null);
    }
  };

  const handleReject = async () => {
    if (!proposal) return;
    setSubmitting("reject");
    setActionError(null);
    try {
      await companionApi.rejectProposal(proposal.id);
      router.push("/my-trips");
    } catch (err) {
      setActionError(getApiErrorMessage(err));
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <Header active="none" />

      <main className="w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px] pt-[28px] md:pt-[62px] pb-[64px] md:pb-[96px]">
        <BackToExplore />

        <section className="mx-auto max-w-[860px] rounded-[24px] bg-[#edf7f3] px-[24px] py-[40px] md:p-[50px]">
          {loading ? (
            <div className="h-[180px] rounded-[16px] bg-white/60 animate-pulse" />
          ) : !isAuthenticated ? (
            <div>
              <p className="font-bold text-[15.36px] text-[#00765f]">
                TRAVELMATE
              </p>
              <h1 className="mt-[20px] font-bold text-[28px] md:text-[36.48px] text-[#102e2e]">
                Sign in to review requests
              </h1>
              <button
                type="button"
                onClick={() => router.push("/login?next=/review-request")}
                className="mt-[24px] inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#00765f] text-white font-bold text-[15.36px] cursor-pointer"
              >
                Sign in →
              </button>
            </div>
          ) : !proposal ? (
            <div>
              <p className="font-bold text-[15.36px] text-[#00765f]">
                TRAVELMATE
              </p>
              <h1 className="mt-[20px] font-bold text-[28px] md:text-[36.48px] text-[#102e2e]">
                No pending requests
              </h1>
              <p className="mt-[16px] text-[16px] text-[#526968]">
                There are no pending join requests for your hosted trips right
                now.
              </p>
              <button
                type="button"
                onClick={() => router.push("/my-trips")}
                className="mt-[24px] inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#00765f] text-white font-bold text-[15.36px] cursor-pointer"
              >
                Back to my trips
              </button>
            </div>
          ) : (
            <>
              <p className="font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] text-[#00765f]">
                {proposal.tripDestination || "Group trip"} • Join request
              </p>
              <h1 className="mt-[25px] font-bold text-[28px] md:text-[36.48px] leading-[34px] md:leading-[43.7px] tracking-[-1.2px] md:tracking-[-1.78px] text-[#102e2e]">
                {proposal.applicantName || "Traveler"}
              </h1>
              <p className="mt-[24px] font-normal text-[16px] md:text-[18.24px] leading-[26px] md:leading-[29.5px] tracking-[-0.18px] text-[#526968]">
                “{proposal.message}”
              </p>

              {error && (
                <div className="mt-[18px] rounded-[12px] border border-[#f2c6c6] bg-white px-[16px] py-[12px] text-[14px] text-[#9b2c2c]">
                  {error}
                </div>
              )}

              <div className="mt-[26px] flex flex-wrap items-center gap-[12px]">
                <button
                  type="button"
                  disabled={submitting !== null}
                  onClick={handleAccept}
                  className="inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] disabled:opacity-60 text-white font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors cursor-pointer"
                >
                  {submitting === "accept" ? "Accepting..." : "Accept request"}
                </button>

                <button
                  type="button"
                  disabled={submitting !== null}
                  onClick={handleReject}
                  className="inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] border border-[#f2c6c6] bg-white hover:bg-[#fff5f5] disabled:opacity-60 text-[#9b2c2c] font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors cursor-pointer"
                >
                  {submitting === "reject"
                    ? "Deleting..."
                    : "Delete request"}
                </button>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default function ReviewRequestPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ReviewRequestContent />
    </Suspense>
  );
}
