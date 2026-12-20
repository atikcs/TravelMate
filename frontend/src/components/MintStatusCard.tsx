import Link from "next/link";
import { Header } from "@/components/Header";
import { BackToExplore } from "@/components/BackToExplore";

interface MintStatusCardProps {
  eyebrow: string;
  title: string;
  description: string;
  actionLabel: string;
  actionHref?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  secondaryActionHref?: string;
}

export function MintStatusCard({
  eyebrow,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  secondaryActionLabel,
  secondaryActionHref,
}: MintStatusCardProps) {
  const buttonClasses =
    "inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] text-white font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors cursor-pointer";
  const secondaryButtonClasses =
    "inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-white hover:bg-[#e4f5ed] text-[#00765f] border border-[#dce7e4] font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] whitespace-nowrap transition-colors cursor-pointer";

  return (
    <div className="min-h-screen bg-white">
      <Header active="none" />

      <main className="w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px] pt-[28px] md:pt-[62px] pb-[64px] md:pb-[96px]">
        <BackToExplore />

        <section className="mx-auto max-w-[860px] rounded-[24px] bg-[#edf7f3] px-[24px] py-[40px] md:p-[50px]">
          <p className="font-bold text-[15.36px] leading-[18.4px] tracking-[-0.18px] text-[#00765f]">
            {eyebrow}
          </p>
          <h1 className="mt-[25px] font-bold text-[28px] md:text-[36.48px] leading-[34px] md:leading-[43.7px] tracking-[-1.2px] md:tracking-[-1.78px] text-[#102e2e]">
            {title}
          </h1>
          <p className="mt-[24px] font-normal text-[16px] md:text-[18.24px] leading-[26px] md:leading-[29.5px] tracking-[-0.18px] text-[#526968]">
            {description}
          </p>

          <div className="mt-[26px] flex flex-wrap items-center gap-[12px]">
            {actionHref ? (
              <Link href={actionHref} className={buttonClasses}>
                {actionLabel}
              </Link>
            ) : (
              <button type="button" onClick={onAction} className={buttonClasses}>
                {actionLabel}
              </button>
            )}

            {secondaryActionLabel && secondaryActionHref && (
              <Link href={secondaryActionHref} className={secondaryButtonClasses}>
                {secondaryActionLabel}
              </Link>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
