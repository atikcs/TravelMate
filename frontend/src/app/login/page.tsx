"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { BackToExplore } from "@/components/BackToExplore";
import { useAuth } from "@/context/AuthContext";
import { getApiErrorMessage } from "@/lib/api";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";
  const { login, register } = useAuth();

  const [tab, setTab] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (tab === "login") {
        await login(email, password);
      } else {
        await register(fullName, email, password);
      }
      router.push(nextUrl);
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

        <section className="mx-auto max-w-[620px] rounded-[24px] bg-[#edf7f3] px-[24px] py-[40px] md:p-[50px]">
          <p className="font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] text-[#00765f]">
            TRAVELMATE
          </p>
          <h1 className="mt-[20px] font-bold text-[28px] md:text-[36.48px] leading-[34px] md:leading-[43.7px] tracking-[-1.2px] md:tracking-[-1.78px] text-[#102e2e]">
            {tab === "login" ? "Sign in to continue" : "Create your account"}
          </h1>
          <p className="mt-[14px] font-normal text-[16px] md:text-[18.24px] leading-[26px] md:leading-[29.5px] tracking-[-0.18px] text-[#526968]">
            Book rides, join group trips, and manage your plans.
          </p>

          <div className="mt-[24px] flex items-center gap-[8px]">
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setError(null);
              }}
              className={`h-[40px] px-[20px] rounded-[12px] font-bold text-[14.5px] transition-colors cursor-pointer ${
                tab === "login"
                  ? "bg-[#00765f] text-white"
                  : "bg-white text-[#526968] hover:text-[#102e2e]"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setError(null);
              }}
              className={`h-[40px] px-[20px] rounded-[12px] font-bold text-[14.5px] transition-colors cursor-pointer ${
                tab === "register"
                  ? "bg-[#00765f] text-white"
                  : "bg-white text-[#526968] hover:text-[#102e2e]"
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="mt-[20px] rounded-[12px] border border-[#f2c6c6] bg-white px-[16px] py-[12px] text-[14px] text-[#9b2c2c]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-[22px] flex flex-col gap-[12px]">
            {tab === "register" && (
              <label className="block bg-white rounded-[12px] h-[74px] px-[18px] pt-[14px] focus-within:ring-2 focus-within:ring-[#00765f]">
                <span className="block font-normal text-[13.44px] leading-[16.1px] tracking-[-0.18px] text-[#526968]">
                  Full name
                </span>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Atik Farhan"
                  className="mt-[6px] w-full bg-transparent font-bold text-[16.5px] text-[#102e2e] outline-none"
                />
              </label>
            )}

            <label className="block bg-white rounded-[12px] h-[74px] px-[18px] pt-[14px] focus-within:ring-2 focus-within:ring-[#00765f]">
              <span className="block font-normal text-[13.44px] leading-[16.1px] tracking-[-0.18px] text-[#526968]">
                Email
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-[6px] w-full bg-transparent font-bold text-[16.5px] text-[#102e2e] outline-none"
              />
            </label>

            <label className="block bg-white rounded-[12px] h-[74px] px-[18px] pt-[14px] focus-within:ring-2 focus-within:ring-[#00765f]">
              <span className="block font-normal text-[13.44px] leading-[16.1px] tracking-[-0.18px] text-[#526968]">
                Password
              </span>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters with letters & numbers"
                className="mt-[6px] w-full bg-transparent font-bold text-[16.5px] text-[#102e2e] outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-[8px] h-[48px] w-full rounded-[12px] bg-[#00765f] hover:bg-[#00624f] disabled:opacity-60 text-white font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] transition-colors cursor-pointer"
            >
              {submitting
                ? "Please wait..."
                : tab === "login"
                  ? "Sign in →"
                  : "Create account →"}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <LoginContent />
    </Suspense>
  );
}
