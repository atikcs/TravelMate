"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { chatbotApi, getApiErrorMessage, type ChatbotTurn } from "@/lib/api";

const STARTER_PROMPTS = [
  "Show open group trips",
  "Trains from Dhaka to Sylhet",
  "Buses to Rajshahi",
];

function renderInlineFormatting(text: string): React.ReactNode[] {
  // Parse safe relative markdown links [label](/path) and **bold** spans.
  const tokenRegex = /(\[([^\]]+)\]\((\/[^\s)]+)\)|\*\*([^*]+)\*\*)/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    if (match[2] && match[3]) {
      nodes.push(
        <Link
          key={`link-${key++}`}
          href={match[3]}
          className="font-bold text-[#00765f] underline underline-offset-2 hover:text-[#005f4c]"
        >
          {match[2]}
        </Link>
      );
    } else if (match[4]) {
      nodes.push(
        <strong key={`bold-${key++}`} className="font-bold">
          {match[4]}
        </strong>
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function DotNetAiWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatbotTurn[]>([
    {
      role: "assistant",
      content:
        "Hi! I'm **dotnetai**. Ask me to find open group trips or bus & train tickets anywhere in Bangladesh.",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, loading, open]);

  const sendPrompt = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const userTurn: ChatbotTurn = { role: "user", content: text };
    // Send conversation starting from the first user turn (Gemini requires user-first).
    const updated = [...messages, userTurn];
    const firstUserIdx = updated.findIndex((m) => m.role === "user");
    const payload = firstUserIdx >= 0 ? updated.slice(firstUserIdx) : [userTurn];

    setMessages(updated);
    setDraft("");
    setError(null);
    setLoading(true);

    try {
      const reply = await chatbotApi.ask(payload);
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(draft);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end">
      {open && (
        <section
          aria-label="dotnetai travel assistant"
          className="mb-3 flex flex-col w-[calc(100vw-32px)] sm:w-[390px] h-[520px] max-h-[78vh] rounded-[20px] border border-[#dce7e4] bg-white shadow-[0_18px_48px_rgba(16,46,46,0.18)] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-[#00765f] px-[18px] py-[14px] text-white">
            <div>
              <h2 className="font-bold text-[16px] leading-[20px] tracking-[-0.2px]">
                dotnetai
              </h2>
              <p className="text-[12.5px] text-[#dfff82]">
                Find group trips, buses &amp; trains
              </p>
            </div>
            <button
              type="button"
              aria-label="Close dotnetai chat"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center size-[32px] rounded-full bg-white/15 hover:bg-white/25 text-white text-[18px] font-bold transition-colors cursor-pointer"
            >
              ×
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-[14px] flex flex-col gap-[10px] bg-[#f8fbfa]"
            aria-live="polite"
          >
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={idx}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[86%] rounded-[16px] px-[13px] py-[9px] text-[14px] leading-[20px] whitespace-pre-wrap break-words ${
                      isUser
                        ? "rounded-br-[4px] bg-[#00765f] text-white"
                        : "rounded-bl-[4px] bg-white border border-[#dce7e4] text-[#102e2e]"
                    }`}
                  >
                    {isUser
                      ? msg.content
                      : renderInlineFormatting(msg.content)}
                  </div>
                </div>
              );
            })}

            {messages.length === 1 && !loading && (
              <div className="mt-1 flex flex-wrap gap-[6px]">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendPrompt(prompt)}
                    className="rounded-full border border-[#dce7e4] bg-white hover:bg-[#e4f5ed] px-[12px] py-[6px] text-[12.5px] font-bold text-[#00765f] transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="self-start rounded-[16px] rounded-bl-[4px] border border-[#dce7e4] bg-white px-[13px] py-[9px] text-[13.5px] text-[#526968]">
                dotnetai is searching...
              </div>
            )}

            {error && (
              <div className="rounded-[12px] border border-[#f2c6c6] bg-white px-[12px] py-[8px] text-[13px] text-[#9b2c2c]">
                {error}
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-[8px] border-t border-[#dce7e4] bg-white p-[10px]"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={1000}
              placeholder="Ask dotnetai about trips or tickets..."
              className="h-[42px] min-w-0 flex-1 rounded-[12px] bg-[#f4f8f7] px-[13px] text-[14px] text-[#102e2e] outline-none focus:ring-2 focus:ring-[#00765f]"
            />
            <button
              type="submit"
              disabled={loading || !draft.trim()}
              className="h-[42px] shrink-0 rounded-[12px] bg-[#00765f] hover:bg-[#00624f] disabled:opacity-50 px-[15px] text-[13.5px] font-bold text-white transition-colors cursor-pointer"
            >
              Send
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-[8px] h-[50px] px-[20px] rounded-full bg-[#00765f] hover:bg-[#00624f] text-white font-bold text-[14.5px] shadow-[0_10px_28px_rgba(0,118,95,0.32)] transition-transform hover:scale-[1.02] cursor-pointer"
      >
        <span
          aria-hidden="true"
          className="inline-block size-[9px] rounded-full bg-[#dfff82]"
        />
        <span>{open ? "Close dotnetai" : "Ask dotnetai"}</span>
      </button>
    </div>
  );
}
