import Link from "next/link";

export function BackToExplore() {
  return (
    <div className="mb-[26px]">
      <Link
        href="/"
        className="inline-flex items-center font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] text-[#00765f] hover:text-[#005f4c] transition-colors"
      >
        ←&nbsp;&nbsp;&nbsp;Explore
      </Link>
    </div>
  );
}
