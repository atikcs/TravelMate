"use client";

import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { getInitials } from "@/lib/travelmate-data";

export type NavSection =
  | "explore"
  | "group-trips"
  | "my-trips"
  | "plan-trip"
  | "admin"
  | "none";

interface HeaderProps {
  active?: NavSection;
}

export function Header({ active = "none" }: HeaderProps) {
  const { user, isAuthenticated, hydrated } = useAuth();
  const initials = hydrated && user ? getInitials(user.fullName) : "AF";
  const isManager =
    hydrated &&
    Boolean(
      user?.roles?.some(
        (role) => role === "Admin" || role === "Transport Operator"
      )
    );

  return (
    <header className="w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px]">
      {/* Desktop Header (88px height) */}
      <div className="hidden md:flex items-center justify-between h-[88px]">
        <Link
          href="/"
          className="flex items-center gap-[9px] rounded-[12px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00765f]"
        >
          <span className="flex items-center justify-center w-[36px] h-[36px] shrink-0">
            <Image
              src="/images/paper-plane.svg"
              alt=""
              width={26}
              height={26}
              className="block"
            />
          </span>
          <span className="font-bold text-[26.88px] leading-[32.2px] tracking-[-1.58px] text-[#102e2e] whitespace-nowrap">
            TravelMate
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-[14px]">
          <Link
            href="/"
            className={`flex items-center justify-center h-[48px] px-[23px] rounded-[12px] font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors ${
              active === "explore"
                ? "text-[#00765f]"
                : "text-[#526968] hover:text-[#102e2e]"
            }`}
          >
            Explore
          </Link>
          <Link
            href="/group-trips"
            className={`flex items-center justify-center h-[48px] px-[23px] rounded-[12px] font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors ${
              active === "group-trips"
                ? "text-[#00765f]"
                : "text-[#526968] hover:text-[#102e2e]"
            }`}
          >
            Group trips
          </Link>
          <Link
            href="/my-trips"
            className={`flex items-center justify-center h-[48px] px-[23px] rounded-[12px] font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors ${
              active === "my-trips"
                ? "text-[#00765f]"
                : "text-[#526968] hover:text-[#102e2e]"
            }`}
          >
            My trips
          </Link>
          {isManager && (
            <Link
              href="/admin"
              className={`flex items-center justify-center h-[48px] px-[23px] rounded-[12px] font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors ${
                active === "admin"
                  ? "text-[#00765f]"
                  : "text-[#526968] hover:text-[#102e2e]"
              }`}
            >
              Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-[14px]">
          <Link
            href="/plan-trip"
            className="flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] text-white font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors"
          >
            +&nbsp;&nbsp;&nbsp;Plan a trip
          </Link>
          {hydrated && !isAuthenticated ? (
            <Link
              href="/login"
              className="flex items-center justify-center h-[46px] px-[18px] rounded-full bg-[#e4f5ed] hover:bg-[#d5efe3] text-[#00765f] font-bold text-[14.5px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors"
            >
              Sign in
            </Link>
          ) : (
            <Link
              href="/my-trips"
              aria-label="My trips profile"
              title={user ? `${user.fullName} (${user.email})` : "My trips"}
              className="flex items-center justify-center size-[46px] rounded-full bg-[#e4f5ed] hover:bg-[#d5efe3] text-[#00765f] font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] transition-colors"
            >
              {initials}
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Header (matches Figma Mobile explore 4:929) */}
      <div className="flex flex-col md:hidden pt-[14px] pb-[12px]">
        <div className="flex items-center justify-between h-[42px]">
          <Link
            href="/"
            className="flex items-center gap-[9px] rounded-[12px]"
          >
            <span className="flex items-center justify-center w-[26px] h-[26px] shrink-0 overflow-hidden">
              <span className="scale-[0.72] origin-center inline-flex">
                <Image
                  src="/images/paper-plane.svg"
                  alt=""
                  width={26}
                  height={26}
                  className="block"
                />
              </span>
            </span>
            <span className="font-bold text-[21.12px] leading-[25.3px] tracking-[-1.58px] text-[#102e2e] whitespace-nowrap">
              TravelMate
            </span>
          </Link>

          <div className="flex items-center gap-[8px]">
            {hydrated && !isAuthenticated && (
              <Link
                href="/login"
                className="flex items-center justify-center h-[42px] px-[12px] rounded-[12px] bg-[#e4f5ed] text-[#00765f] font-bold text-[13.44px] leading-[16.1px] tracking-[-0.18px] whitespace-nowrap"
              >
                Sign in
              </Link>
            )}
            <Link
              href="/plan-trip"
              className="flex items-center justify-center h-[42px] px-[13px] rounded-[12px] bg-[#00765f] text-white font-bold text-[13.44px] leading-[16.1px] tracking-[-0.18px] whitespace-nowrap"
            >
              +&nbsp;&nbsp;&nbsp;Plan a trip
            </Link>
          </div>
        </div>

        <nav
          aria-label="Mobile Primary"
          className="flex items-center justify-between h-[36px] mt-[12px]"
        >
          <Link
            href="/"
            className={`flex items-center h-[36px] px-[10px] rounded-[12px] font-bold text-[13.44px] leading-[16.1px] tracking-[-0.18px] whitespace-nowrap ${
              active === "explore" ? "text-[#00765f]" : "text-[#526968]"
            }`}
          >
            Explore
          </Link>
          <Link
            href="/group-trips"
            className={`flex items-center h-[36px] px-[10px] rounded-[12px] font-bold text-[13.44px] leading-[16.1px] tracking-[-0.18px] whitespace-nowrap ${
              active === "group-trips" ? "text-[#00765f]" : "text-[#526968]"
            }`}
          >
            Group trips
          </Link>
          <Link
            href="/my-trips"
            className={`flex items-center h-[36px] px-[10px] rounded-[12px] font-bold text-[13.44px] leading-[16.1px] tracking-[-0.18px] whitespace-nowrap ${
              active === "my-trips" ? "text-[#00765f]" : "text-[#526968]"
            }`}
          >
            My trips
          </Link>
          {isManager && (
            <Link
              href="/admin"
              className={`flex items-center h-[36px] px-[10px] rounded-[12px] font-bold text-[13.44px] leading-[16.1px] tracking-[-0.18px] whitespace-nowrap ${
                active === "admin" ? "text-[#00765f]" : "text-[#526968]"
              }`}
            >
              Admin
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
