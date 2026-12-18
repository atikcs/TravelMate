import Image from "next/image";
import Link from "next/link";
import type { GroupTrip } from "@/lib/travelmate-data";

interface GroupTripCardProps {
  trip: GroupTrip;
}

export function GroupTripCard({ trip }: GroupTripCardProps) {
  return (
    <Link
      href={`/group-trips/${trip.slug}`}
      className="group block bg-white border border-[#dce7e4] rounded-[20px] overflow-hidden transition-all hover:border-[#b7d4cc] hover:shadow-[0_10px_30px_rgba(16,46,46,0.06)]"
    >
      <div className="relative h-[205px] w-full overflow-hidden">
        <Image
          src={trip.image}
          alt={trip.title}
          fill
          sizes="(max-width: 768px) 100vw, 400px"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute left-[16px] top-[16px] inline-flex items-center justify-center h-[29px] md:h-[31px] px-[15.7px] rounded-full bg-white text-[#00765f] font-bold text-[11.232px] md:text-[12.768px] leading-[15.295px] tracking-[-0.18px]">
          {trip.spotsLeft} spots left
        </span>
      </div>

      <div className="p-[20px]">
        <h3 className="font-bold text-[20.16px] md:text-[23.04px] leading-[24.15px] md:leading-[27.6px] tracking-[-0.88px] text-[#102e2e]">
          {trip.title}
        </h3>
        <p className="mt-[6px] font-normal text-[13.44px] md:text-[15.36px] leading-[21.7px] md:leading-[24.8px] tracking-[-0.18px] text-[#526968]">
          {trip.dates} •&nbsp;&nbsp;From {trip.origin}
        </p>
        <div className="mt-[16px] flex items-center justify-between h-[31px]">
          <span className="font-bold text-[13.44px] md:text-[15.36px] leading-[16.1px] md:leading-[18.4px] tracking-[-0.18px] text-[#00765f]">
            BDT {trip.priceFormatted} / person
          </span>
          <span className="font-bold text-[24.96px] leading-[29.9px] tracking-[-0.18px] text-[#00765f] transition-transform group-hover:translate-x-1">
            →
          </span>
        </div>
      </div>
    </Link>
  );
}
