"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { useAuth } from "@/context/AuthContext";
import {
  companionApi,
  getApiErrorMessage,
  type TravelGroupDto,
  type TravelGroupMessageDto,
} from "@/lib/api";

const POLL_INTERVAL_MS = 3000;

interface ChatState {
  groupId: string;
  group: TravelGroupDto | null;
  messages: TravelGroupMessageDto[];
  error: string | null;
}

function mergeMessages(
  current: TravelGroupMessageDto[],
  incoming: TravelGroupMessageDto[]
): TravelGroupMessageDto[] {
  const seen = new Set(current.map((m) => m.id));
  const added = incoming.filter((m) => !seen.has(m.id));
  if (added.length === 0) return current;
  return [...current, ...added].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );
}

// The API returns UTC timestamps without a trailing "Z".
function formatChatTime(iso: string): string {
  const date = new Date(/(Z|[+-]\d\d:\d\d)$/.test(iso) ? iso : `${iso}Z`);
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function ChatContent() {
  const searchParams = useSearchParams();
  const groupId = searchParams.get("group") || "";
  const { user, isAuthenticated, hydrated } = useAuth();

  const [chat, setChat] = useState<ChatState | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hydrated || !isAuthenticated || !groupId) return;

    let active = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    let lastCreatedAt: string | undefined;

    const poll = () => {
      if (document.hidden) return;
      companionApi
        .getGroupMessages(groupId, lastCreatedAt)
        .then((fresh) => {
          if (!active || fresh.length === 0) return;
          lastCreatedAt = fresh[fresh.length - 1].createdAt;
          setChat((prev) =>
            prev && prev.groupId === groupId
              ? { ...prev, messages: mergeMessages(prev.messages, fresh) }
              : prev
          );
        })
        .catch(() => {
          // Ignore transient polling errors; the next tick will retry.
        });
    };

    Promise.all([
      companionApi.getGroup(groupId),
      companionApi.getGroupMessages(groupId),
    ])
      .then(([group, messages]) => {
        if (!active) return;
        lastCreatedAt = messages.length
          ? messages[messages.length - 1].createdAt
          : undefined;
        setChat({ groupId, group, messages, error: null });
        timer = setInterval(poll, POLL_INTERVAL_MS);
      })
      .catch((err) => {
        if (!active) return;
        setChat({
          groupId,
          group: null,
          messages: [],
          error: getApiErrorMessage(err),
        });
      });

    return () => {
      active = false;
      if (timer) clearInterval(timer);
    };
  }, [hydrated, isAuthenticated, groupId, user?.id]);

  const messageCount = chat?.messages.length ?? 0;
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messageCount]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending || !groupId) return;

    setSending(true);
    setSendError(null);
    try {
      const sent = await companionApi.sendGroupMessage(groupId, text);
      setDraft("");
      setChat((prev) =>
        prev && prev.groupId === groupId
          ? { ...prev, messages: mergeMessages(prev.messages, [sent]) }
          : prev
      );
    } catch (err) {
      setSendError(getApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const loading =
    !hydrated || (isAuthenticated && Boolean(groupId) && chat?.groupId !== groupId);
  const current = chat?.groupId === groupId ? chat : null;
  const group = current?.group ?? null;
  const messages = current?.messages ?? [];

  return (
    <div className="min-h-screen bg-white">
      <Header active="my-trips" />

      <main className="w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px] pt-[28px] md:pt-[40px] pb-[64px] md:pb-[96px]">
        <div className="mb-[22px]">
          <Link
            href="/my-trips"
            className="inline-flex items-center font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] text-[#00765f] hover:text-[#005f4c] transition-colors"
          >
            ←&nbsp;&nbsp;&nbsp;My trips
          </Link>
        </div>

        <section className="mx-auto max-w-[860px] rounded-[24px] bg-[#edf7f3] px-[16px] py-[24px] md:px-[36px] md:py-[34px]">
          {!hydrated ? (
            <div className="h-[200px] rounded-[16px] bg-white/60 animate-pulse" />
          ) : !isAuthenticated ? (
            <div>
              <p className="font-bold text-[15.36px] text-[#00765f]">
                GROUP CHAT
              </p>
              <h1 className="mt-[16px] font-bold text-[28px] md:text-[34px] tracking-[-1.2px] text-[#102e2e]">
                Sign in to chat with your group
              </h1>
              <Link
                href={`/login?next=${encodeURIComponent(`/chat?group=${groupId}`)}`}
                className="mt-[22px] inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] text-white font-bold text-[15.36px]"
              >
                Sign in →
              </Link>
            </div>
          ) : !groupId ? (
            <p className="text-[16px] text-[#526968]">
              No group selected. Open a group chat from the My trips page.
            </p>
          ) : loading ? (
            <div className="h-[420px] rounded-[16px] bg-white/60 animate-pulse" />
          ) : current?.error ? (
            <div>
              <p className="font-bold text-[15.36px] text-[#00765f]">
                GROUP CHAT
              </p>
              <h1 className="mt-[16px] font-bold text-[26px] md:text-[32px] tracking-[-1.2px] text-[#102e2e]">
                Can’t open this chat
              </h1>
              <p className="mt-[12px] text-[16px] text-[#526968]">
                {current.error}
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3 px-[4px]">
                <div>
                  <p className="font-bold text-[14px] tracking-[-0.18px] text-[#00765f]">
                    GROUP CHAT
                  </p>
                  <h1 className="mt-[6px] font-bold text-[26px] md:text-[34px] leading-[1.15] tracking-[-1.2px] text-[#102e2e]">
                    {group?.destination ?? "Trip group"}
                  </h1>
                </div>
                {group && (
                  <p className="text-[14.5px] font-medium text-[#526968]">
                    {group.memberCount} of {group.maxMembers} members
                    {group.date ? ` • ${group.date}` : ""}
                  </p>
                )}
              </div>

              {group && (
                <div className="mt-[14px] flex flex-wrap gap-[8px] px-[4px]">
                  {group.members.map((member) => (
                    <span
                      key={member.id}
                      className="inline-flex items-center gap-[6px] rounded-full bg-white px-[12px] py-[5px] text-[13px] font-bold text-[#102e2e]"
                    >
                      {member.email.split("@")[0]}
                      {member.role === "Owner" && (
                        <span className="rounded-full bg-[#e4f5ed] px-[7px] py-[1px] text-[11px] text-[#00765f]">
                          Host
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              )}

              <div
                ref={scrollRef}
                className="mt-[18px] h-[420px] overflow-y-auto rounded-[18px] bg-white p-[16px] flex flex-col gap-[10px]"
                aria-live="polite"
              >
                {messages.length === 0 ? (
                  <p className="m-auto text-center text-[15px] text-[#526968]">
                    No messages yet. Say hi to your group 👋
                  </p>
                ) : (
                  messages.map((msg) => {
                    const mine = msg.userId === user?.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                      >
                        {!mine && (
                          <span className="mb-[2px] px-[6px] text-[12.5px] font-bold text-[#526968]">
                            {msg.senderName}
                          </span>
                        )}
                        <div
                          className={`max-w-[82%] rounded-[16px] px-[14px] py-[9px] text-[15px] leading-[21px] whitespace-pre-wrap break-words ${
                            mine
                              ? "rounded-br-[4px] bg-[#00765f] text-white"
                              : "rounded-bl-[4px] bg-[#edf7f3] text-[#102e2e]"
                          }`}
                        >
                          {msg.content}
                        </div>
                        <span className="mt-[2px] px-[6px] text-[11.5px] text-[#8aa09e]">
                          {formatChatTime(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              {sendError && (
                <div className="mt-[12px] rounded-[12px] border border-[#f2c6c6] bg-white px-[14px] py-[10px] text-[14px] text-[#9b2c2c]">
                  {sendError}
                </div>
              )}

              <form onSubmit={handleSend} className="mt-[12px] flex gap-[10px]">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={1000}
                  placeholder="Write a message to the group..."
                  className="h-[50px] min-w-0 flex-1 rounded-[14px] bg-white px-[16px] text-[15.5px] text-[#102e2e] outline-none focus:ring-2 focus:ring-[#00765f]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="h-[50px] shrink-0 rounded-[14px] bg-[#00765f] px-[22px] text-[15px] font-bold text-white transition-colors hover:bg-[#00624f] disabled:opacity-50 cursor-pointer"
                >
                  {sending ? "Sending..." : "Send"}
                </button>
              </form>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <ChatContent />
    </Suspense>
  );
}
