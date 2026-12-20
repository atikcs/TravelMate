import type { TravelRequestDto } from "@/lib/api";

export interface GroupTrip {
  id?: string;
  slug: string;
  title: string;
  dates: string;
  origin: string;
  host: string;
  spotsLeft: number;
  priceBdt: number;
  priceFormatted: string;
  description: string;
  image: string;
}

export const CITIES = [
  "Dhaka",
  "Sylhet",
  "Chattogram",
  "Cox’s Bazar",
  "Srimangal",
  "Rajshahi",
  "Khulna",
] as const;

export const PASSENGER_OPTIONS = [
  { value: 1, label: "1 adult" },
  { value: 2, label: "2 adults" },
  { value: 3, label: "3 adults" },
  { value: 4, label: "4 adults" },
] as const;

export const FALLBACK_GROUP_TRIPS: GroupTrip[] = [
  {
    slug: "sajek-valley",
    title: "Sajek Valley",
    dates: "15–17 Jan",
    origin: "Dhaka",
    host: "Nabila",
    spotsLeft: 2,
    priceBdt: 5500,
    priceFormatted: "5,500",
    description:
      "Watch the sunrise over the valley, then hike to Konglak Hill with the group.",
    image: "/images/sajek-valley.png",
  },
  {
    slug: "coxs-bazar",
    title: "Cox’s Bazar",
    dates: "21–24 Jan",
    origin: "Dhaka",
    host: "Nabila",
    spotsLeft: 4,
    priceBdt: 6800,
    priceFormatted: "6,800",
    description: "Walk along Inani Beach and visit Himchari before sunset.",
    image: "/images/coxs-bazar.png",
  },
  {
    slug: "sylhet",
    title: "Sylhet",
    dates: "29–31 Jan",
    origin: "Dhaka",
    host: "Nabila",
    spotsLeft: 3,
    priceBdt: 4200,
    priceFormatted: "4,200",
    description:
      "Explore Jaflong by boat and spend an afternoon in the tea gardens.",
    image: "/images/sylhet.png",
  },
];

export function slugifyDestination(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getDestinationImage(destination: string): string {
  const lower = destination.toLowerCase();
  if (lower.includes("cox")) return "/images/coxs-bazar.png";
  if (lower.includes("sylhet") || lower.includes("srimangal")) {
    return "/images/sylhet.png";
  }
  return "/images/sajek-valley.png";
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatTripDates(startIso: string, endIso?: string | null): string {
  const parse = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return { y, m, d };
  };
  const s = parse(startIso);
  if (!s.d || !s.m) return startIso;
  const monthLabel = MONTHS[s.m - 1] ?? "";
  if (!endIso) return `${s.d} ${monthLabel}`;
  const e = parse(endIso);
  if (!e.d || !e.m) return `${s.d} ${monthLabel}`;
  if (s.m === e.m) return `${s.d}–${e.d} ${monthLabel}`;
  return `${s.d} ${monthLabel}–${e.d} ${MONTHS[e.m - 1] ?? ""}`;
}

export function mapTravelRequestToGroupTrip(req: TravelRequestDto): GroupTrip {
  const price = Math.round(req.budget ?? 4500);
  const slug = req.id || slugifyDestination(req.destination);
  return {
    id: req.id,
    slug,
    title: req.destination,
    dates: formatTripDates(req.date, req.endDate),
    origin: "Dhaka",
    host: req.hostName || "TravelMate Host",
    spotsLeft: Math.max(0, req.maxMembers - req.members),
    priceBdt: price,
    priceFormatted: price.toLocaleString("en-US"),
    description:
      req.description ||
      `Group trip to ${req.destination} leaving from Dhaka.`,
    image: getDestinationImage(req.destination),
  };
}

export function seatNumberToLabel(seatNumber: number): string {
  const rowIndex = Math.floor((seatNumber - 1) / 4);
  const colIndex = ((seatNumber - 1) % 4) + 1;
  const rowLetter = String.fromCharCode(65 + rowIndex);
  return `${rowLetter}${colIndex}`;
}

export function formatTimeRange(departureTime: string | null): string {
  if (!departureTime) return "06:30 – 13:00";
  const [hhStr, mmStr] = departureTime.split(":");
  const hh = Number(hhStr);
  const mm = Number(mmStr || "0");
  if (Number.isNaN(hh)) return departureTime;
  const arrH = (hh + 6) % 24;
  const arrM = (mm + 30) % 60;
  const carry = mm + 30 >= 60 ? 1 : 0;
  const finalArrH = (arrH + carry) % 24;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(hh)}:${pad(mm)} – ${pad(finalArrH)}:${pad(arrM)}`;
}

export function getInitials(fullName?: string | null): string {
  if (!fullName) return "AF";
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
