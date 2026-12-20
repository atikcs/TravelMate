"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { BackToExplore } from "@/components/BackToExplore";
import { useAuth } from "@/context/AuthContext";
import {
  getApiErrorMessage,
  transportApi,
  type RouteDto,
  type ScheduleDto,
  type TransportDto,
} from "@/lib/api";
import { CITIES, formatTimeRange } from "@/lib/travelmate-data";

export default function AdminPage() {
  const { user, isAuthenticated, hydrated } = useAuth();
  const isManager = Boolean(
    user?.roles?.some(
      (role) => role === "Admin" || role === "Transport Operator"
    )
  );

  const [transports, setTransports] = useState<TransportDto[]>([]);
  const [routes, setRoutes] = useState<RouteDto[]>([]);
  const [schedules, setSchedules] = useState<ScheduleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState<"All" | "Train" | "Bus">("All");

  // Publish Schedule state
  const [schedMode, setSchedMode] = useState<"Train" | "Bus">("Train");
  const [schedTransportId, setSchedTransportId] = useState("");
  const [schedOrigin, setSchedOrigin] = useState("Dhaka");
  const [schedDestination, setSchedDestination] = useState("Rajshahi");
  const [schedDate, setSchedDate] = useState("2027-01-15");
  const [schedTime, setSchedTime] = useState("08:00");
  const [schedSeats, setSchedSeats] = useState("16");
  const [schedPrice, setSchedPrice] = useState("750");

  // Create Transport state
  const [newTransportName, setNewTransportName] = useState("");
  const [newTransportMode, setNewTransportMode] = useState<"Train" | "Bus">(
    "Train"
  );
  const [newTransportSeats, setNewTransportSeats] = useState("16");
  const [newTransportOperator, setNewTransportOperator] = useState("");
  const [newTransportCode, setNewTransportCode] = useState("");

  // Create Route state
  const [routeOrigin, setRouteOrigin] = useState("Dhaka");
  const [routeDestination, setRouteDestination] = useState("Khulna");
  const [routeDistance, setRouteDistance] = useState("");
  const [routeMinutes, setRouteMinutes] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    const [tList, rList, sList] = await Promise.all([
      transportApi.listTransports(),
      transportApi.listRoutes(),
      transportApi.listSchedules(),
    ]);
    setTransports(tList);
    setRoutes(rList);
    setSchedules(sList);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      transportApi.listTransports(),
      transportApi.listRoutes(),
      transportApi.listSchedules(),
    ])
      .then(([tList, rList, sList]) => {
        if (!active) return;
        setTransports(tList);
        setRoutes(rList);
        setSchedules(sList);
      })
      .catch(() => {
        // Ignore initial load error when offline.
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const modeTransports = transports.filter((t) => t.mode === schedMode);

  const handlePublishSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting("schedule");
    try {
      const timeWithSeconds =
        schedTime.length === 5 ? `${schedTime}:00` : schedTime;
      const created = await transportApi.publishSchedule({
        mode: schedMode,
        origin: schedOrigin.trim(),
        destination: schedDestination.trim(),
        date: schedDate,
        seats: Math.max(1, Number(schedSeats) || 16),
        transportId: schedTransportId || undefined,
        departureTime: timeWithSeconds || undefined,
        price: Math.max(0, Number(schedPrice) || 0),
      });
      await refreshData();
      setFeedback({
        type: "success",
        text: `Published ${created.mode} schedule: ${created.origin} → ${created.destination} on ${created.date} (${created.seats} seats, BDT ${Math.round(created.price)}).`,
      });
    } catch (err) {
      setFeedback({ type: "error", text: getApiErrorMessage(err) });
    } finally {
      setSubmitting(null);
    }
  };

  const handleCreateTransport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTransportName.trim()) return;
    setFeedback(null);
    setSubmitting("transport");
    try {
      const created = await transportApi.createTransport({
        name: newTransportName.trim(),
        mode: newTransportMode,
        totalSeats: Math.max(1, Number(newTransportSeats) || 16),
        operatorName: newTransportOperator.trim() || undefined,
        code: newTransportCode.trim() || undefined,
      });
      setNewTransportName("");
      setNewTransportCode("");
      await refreshData();
      setFeedback({
        type: "success",
        text: `Added ${created.mode} transport "${created.name}" (${created.code}, ${created.totalSeats} seats).`,
      });
    } catch (err) {
      setFeedback({ type: "error", text: getApiErrorMessage(err) });
    } finally {
      setSubmitting(null);
    }
  };

  const handleCreateRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting("route");
    try {
      const created = await transportApi.createRoute({
        origin: routeOrigin.trim(),
        destination: routeDestination.trim(),
        distanceKm: routeDistance ? Number(routeDistance) : undefined,
        estimatedMinutes: routeMinutes ? Number(routeMinutes) : undefined,
      });
      setRouteDistance("");
      setRouteMinutes("");
      await refreshData();
      setFeedback({
        type: "success",
        text: `Added route ${created.origin} → ${created.destination}.`,
      });
    } catch (err) {
      setFeedback({ type: "error", text: getApiErrorMessage(err) });
    } finally {
      setSubmitting(null);
    }
  };

  const visibleSchedules =
    filterMode === "All"
      ? schedules
      : schedules.filter((s) => s.mode === filterMode);

  return (
    <div className="min-h-screen bg-white">
      <Header active="admin" />

      <main className="w-full max-w-[1440px] mx-auto px-[15.6px] md:px-12 xl:px-[96px] pt-[28px] md:pt-[62px] pb-[64px] md:pb-[96px]">
        <BackToExplore />

        {!hydrated ? (
          <div className="h-[240px] rounded-[24px] bg-[#edf7f3] animate-pulse" />
        ) : !isAuthenticated ? (
          <section className="mx-auto max-w-[860px] rounded-[24px] bg-[#edf7f3] px-[24px] py-[40px] md:p-[50px]">
            <p className="font-bold text-[15.36px] text-[#00765f]">ADMIN</p>
            <h1 className="mt-[20px] font-bold text-[28px] md:text-[36.48px] leading-[34px] md:leading-[43.7px] tracking-[-1.2px] md:tracking-[-1.78px] text-[#102e2e]">
              Sign in as Admin
            </h1>
            <p className="mt-[16px] text-[16px] md:text-[18.24px] text-[#526968]">
              Sign in with an Admin or Transport Operator account to publish
              train and bus schedules, routes, and vehicles.
            </p>
            <Link
              href="/login?next=/admin"
              className="mt-[24px] inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] text-white font-bold text-[15.36px]"
            >
              Sign in →
            </Link>
          </section>
        ) : !isManager ? (
          <section className="mx-auto max-w-[860px] rounded-[24px] bg-[#edf7f3] px-[24px] py-[40px] md:p-[50px]">
            <p className="font-bold text-[15.36px] text-[#00765f]">
              ACCESS RESTRICTED
            </p>
            <h1 className="mt-[20px] font-bold text-[28px] md:text-[36.48px] text-[#102e2e]">
              Admin role required
            </h1>
            <p className="mt-[16px] text-[16px] md:text-[18.24px] text-[#526968]">
              You are signed in as {user?.fullName} ({user?.roles?.join(", ")}).
              Sign in with the Admin account (`admin@travelmate.demo`) to manage
              schedules and routes.
            </p>
            <Link
              href="/login?next=/admin"
              className="mt-[24px] inline-flex items-center justify-center h-[48px] px-[23px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] text-white font-bold text-[15.36px]"
            >
              Switch account →
            </Link>
          </section>
        ) : (
          <div className="flex flex-col gap-[32px]">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-bold text-[15.36px] text-[#00765f]">
                  ADMIN CONSOLE · {user?.roles?.join(" / ")}
                </p>
                <h1 className="mt-[10px] font-bold text-[28px] md:text-[36.48px] leading-[34px] md:leading-[43.7px] tracking-[-1.2px] md:tracking-[-1.78px] text-[#102e2e]">
                  Manage schedules & fleet
                </h1>
              </div>
              <div className="flex items-center gap-3 text-[14px] font-bold text-[#526968]">
                <span className="px-[14px] py-[8px] rounded-[12px] bg-[#edf7f3] text-[#00765f]">
                  {schedules.length} schedules
                </span>
                <span className="px-[14px] py-[8px] rounded-[12px] bg-[#edf7f3] text-[#00765f]">
                  {routes.length} routes
                </span>
                <span className="px-[14px] py-[8px] rounded-[12px] bg-[#edf7f3] text-[#00765f]">
                  {transports.length} vehicles
                </span>
              </div>
            </div>

            {feedback && (
              <div
                className={`rounded-[16px] border px-[20px] py-[14px] text-[15px] font-medium ${
                  feedback.type === "success"
                    ? "border-[#b7dfd3] bg-[#edf7f3] text-[#00765f]"
                    : "border-[#f2c6c6] bg-[#fff8f8] text-[#9b2c2c]"
                }`}
              >
                {feedback.text}
              </div>
            )}

            {/* Publish Schedule Form */}
            <section className="rounded-[24px] bg-[#edf7f3] p-[24px] md:p-[36px]">
              <h2 className="font-bold text-[22px] md:text-[26px] tracking-[-0.8px] text-[#102e2e]">
                Publish train or bus schedule
              </h2>
              <p className="mt-[6px] text-[15px] text-[#526968]">
                Creates the route automatically if it does not exist yet and
                generates bookable seats.
              </p>

              <form
                onSubmit={handlePublishSchedule}
                className="mt-[22px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[12px]"
              >
                <label className="block bg-white rounded-[12px] h-[74px] px-[16px] pt-[12px]">
                  <span className="block text-[13px] text-[#526968]">Mode</span>
                  <select
                    value={schedMode}
                    onChange={(e) => {
                      setSchedMode(e.target.value as "Train" | "Bus");
                      setSchedTransportId("");
                    }}
                    className="mt-[6px] w-full bg-transparent font-bold text-[16px] text-[#102e2e] outline-none cursor-pointer"
                  >
                    <option value="Train">Train</option>
                    <option value="Bus">Bus</option>
                  </select>
                </label>

                <label className="block bg-white rounded-[12px] h-[74px] px-[16px] pt-[12px]">
                  <span className="block text-[13px] text-[#526968]">
                    Vehicle / Service
                  </span>
                  <select
                    value={schedTransportId}
                    onChange={(e) => setSchedTransportId(e.target.value)}
                    className="mt-[6px] w-full bg-transparent font-bold text-[16px] text-[#102e2e] outline-none cursor-pointer"
                  >
                    <option value="">Auto ({schedMode})</option>
                    {modeTransports.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block bg-white rounded-[12px] h-[74px] px-[16px] pt-[12px]">
                  <span className="block text-[13px] text-[#526968]">
                    Origin
                  </span>
                  <input
                    list="bd-cities"
                    required
                    value={schedOrigin}
                    onChange={(e) => setSchedOrigin(e.target.value)}
                    className="mt-[6px] w-full bg-transparent font-bold text-[16px] text-[#102e2e] outline-none"
                  />
                </label>

                <label className="block bg-white rounded-[12px] h-[74px] px-[16px] pt-[12px]">
                  <span className="block text-[13px] text-[#526968]">
                    Destination
                  </span>
                  <input
                    list="bd-cities"
                    required
                    value={schedDestination}
                    onChange={(e) => setSchedDestination(e.target.value)}
                    className="mt-[6px] w-full bg-transparent font-bold text-[16px] text-[#102e2e] outline-none"
                  />
                </label>

                <label className="block bg-white rounded-[12px] h-[74px] px-[16px] pt-[12px]">
                  <span className="block text-[13px] text-[#526968]">Date</span>
                  <input
                    type="date"
                    required
                    value={schedDate}
                    onChange={(e) => setSchedDate(e.target.value)}
                    className="mt-[6px] w-full bg-transparent font-bold text-[16px] text-[#102e2e] outline-none"
                  />
                </label>

                <label className="block bg-white rounded-[12px] h-[74px] px-[16px] pt-[12px]">
                  <span className="block text-[13px] text-[#526968]">
                    Departure time
                  </span>
                  <input
                    type="time"
                    required
                    value={schedTime}
                    onChange={(e) => setSchedTime(e.target.value)}
                    className="mt-[6px] w-full bg-transparent font-bold text-[16px] text-[#102e2e] outline-none"
                  />
                </label>

                <label className="block bg-white rounded-[12px] h-[74px] px-[16px] pt-[12px]">
                  <span className="block text-[13px] text-[#526968]">
                    Seats
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={schedSeats}
                    onChange={(e) => setSchedSeats(e.target.value)}
                    className="mt-[6px] w-full bg-transparent font-bold text-[16px] text-[#102e2e] outline-none"
                  />
                </label>

                <label className="block bg-white rounded-[12px] h-[74px] px-[16px] pt-[12px]">
                  <span className="block text-[13px] text-[#526968]">
                    Fare (BDT)
                  </span>
                  <input
                    type="number"
                    min={50}
                    step={10}
                    required
                    value={schedPrice}
                    onChange={(e) => setSchedPrice(e.target.value)}
                    className="mt-[6px] w-full bg-transparent font-bold text-[16px] text-[#102e2e] outline-none"
                  />
                </label>

                <div className="sm:col-span-2 lg:col-span-4 mt-[4px]">
                  <button
                    type="submit"
                    disabled={submitting === "schedule"}
                    className="h-[48px] px-[26px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] disabled:opacity-60 text-white font-bold text-[15.36px] transition-colors cursor-pointer"
                  >
                    {submitting === "schedule"
                      ? "Publishing..."
                      : "Publish schedule →"}
                  </button>
                </div>
              </form>
            </section>

            {/* Add Transport & Add Route */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-[24px]">
              <section className="rounded-[24px] border border-[#dce7e4] bg-white p-[24px] md:p-[32px]">
                <h2 className="font-bold text-[22px] tracking-[-0.6px] text-[#102e2e]">
                  Add train or bus vehicle
                </h2>
                <form
                  onSubmit={handleCreateTransport}
                  className="mt-[18px] grid grid-cols-1 sm:grid-cols-2 gap-[12px]"
                >
                  <label className="block bg-[#f4f8f7] rounded-[12px] h-[72px] px-[16px] pt-[12px]">
                    <span className="block text-[13px] text-[#526968]">
                      Vehicle name
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Padma Express"
                      value={newTransportName}
                      onChange={(e) => setNewTransportName(e.target.value)}
                      className="mt-[6px] w-full bg-transparent font-bold text-[15.5px] text-[#102e2e] outline-none"
                    />
                  </label>

                  <label className="block bg-[#f4f8f7] rounded-[12px] h-[72px] px-[16px] pt-[12px]">
                    <span className="block text-[13px] text-[#526968]">
                      Mode
                    </span>
                    <select
                      value={newTransportMode}
                      onChange={(e) =>
                        setNewTransportMode(e.target.value as "Train" | "Bus")
                      }
                      className="mt-[6px] w-full bg-transparent font-bold text-[15.5px] text-[#102e2e] outline-none"
                    >
                      <option value="Train">Train</option>
                      <option value="Bus">Bus</option>
                    </select>
                  </label>

                  <label className="block bg-[#f4f8f7] rounded-[12px] h-[72px] px-[16px] pt-[12px]">
                    <span className="block text-[13px] text-[#526968]">
                      Total seats
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      required
                      value={newTransportSeats}
                      onChange={(e) => setNewTransportSeats(e.target.value)}
                      className="mt-[6px] w-full bg-transparent font-bold text-[15.5px] text-[#102e2e] outline-none"
                    />
                  </label>

                  <label className="block bg-[#f4f8f7] rounded-[12px] h-[72px] px-[16px] pt-[12px]">
                    <span className="block text-[13px] text-[#526968]">
                      Operator (optional)
                    </span>
                    <input
                      type="text"
                      placeholder="Bangladesh Railway"
                      value={newTransportOperator}
                      onChange={(e) => setNewTransportOperator(e.target.value)}
                      className="mt-[6px] w-full bg-transparent font-bold text-[15.5px] text-[#102e2e] outline-none"
                    />
                  </label>

                  <div className="sm:col-span-2 mt-[4px]">
                    <button
                      type="submit"
                      disabled={submitting === "transport"}
                      className="h-[46px] px-[22px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] disabled:opacity-60 text-white font-bold text-[15px] cursor-pointer"
                    >
                      {submitting === "transport"
                        ? "Adding..."
                        : "Add vehicle"}
                    </button>
                  </div>
                </form>
              </section>

              <section className="rounded-[24px] border border-[#dce7e4] bg-white p-[24px] md:p-[32px]">
                <h2 className="font-bold text-[22px] tracking-[-0.6px] text-[#102e2e]">
                  Add city route
                </h2>
                <form
                  onSubmit={handleCreateRoute}
                  className="mt-[18px] grid grid-cols-1 sm:grid-cols-2 gap-[12px]"
                >
                  <label className="block bg-[#f4f8f7] rounded-[12px] h-[72px] px-[16px] pt-[12px]">
                    <span className="block text-[13px] text-[#526968]">
                      Origin city
                    </span>
                    <input
                      list="bd-cities"
                      required
                      value={routeOrigin}
                      onChange={(e) => setRouteOrigin(e.target.value)}
                      className="mt-[6px] w-full bg-transparent font-bold text-[15.5px] text-[#102e2e] outline-none"
                    />
                  </label>

                  <label className="block bg-[#f4f8f7] rounded-[12px] h-[72px] px-[16px] pt-[12px]">
                    <span className="block text-[13px] text-[#526968]">
                      Destination city
                    </span>
                    <input
                      list="bd-cities"
                      required
                      value={routeDestination}
                      onChange={(e) => setRouteDestination(e.target.value)}
                      className="mt-[6px] w-full bg-transparent font-bold text-[15.5px] text-[#102e2e] outline-none"
                    />
                  </label>

                  <label className="block bg-[#f4f8f7] rounded-[12px] h-[72px] px-[16px] pt-[12px]">
                    <span className="block text-[13px] text-[#526968]">
                      Distance km (optional)
                    </span>
                    <input
                      type="number"
                      min={1}
                      placeholder="245"
                      value={routeDistance}
                      onChange={(e) => setRouteDistance(e.target.value)}
                      className="mt-[6px] w-full bg-transparent font-bold text-[15.5px] text-[#102e2e] outline-none"
                    />
                  </label>

                  <label className="block bg-[#f4f8f7] rounded-[12px] h-[72px] px-[16px] pt-[12px]">
                    <span className="block text-[13px] text-[#526968]">
                      Est. minutes (optional)
                    </span>
                    <input
                      type="number"
                      min={1}
                      placeholder="360"
                      value={routeMinutes}
                      onChange={(e) => setRouteMinutes(e.target.value)}
                      className="mt-[6px] w-full bg-transparent font-bold text-[15.5px] text-[#102e2e] outline-none"
                    />
                  </label>

                  <div className="sm:col-span-2 mt-[4px]">
                    <button
                      type="submit"
                      disabled={submitting === "route"}
                      className="h-[46px] px-[22px] rounded-[12px] bg-[#00765f] hover:bg-[#00624f] disabled:opacity-60 text-white font-bold text-[15px] cursor-pointer"
                    >
                      {submitting === "route" ? "Adding..." : "Add route"}
                    </button>
                  </div>
                </form>
              </section>
            </div>

            {/* Live Schedules List */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-bold text-[24px] tracking-[-0.8px] text-[#102e2e]">
                  Published schedules
                </h2>
                <div className="flex items-center gap-[8px]">
                  {(["All", "Train", "Bus"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setFilterMode(tab)}
                      className={`h-[38px] px-[16px] rounded-[12px] font-bold text-[14px] cursor-pointer transition-colors ${
                        filterMode === tab
                          ? "bg-[#e4f5ed] text-[#00765f]"
                          : "bg-[#f4f8f7] text-[#526968] hover:text-[#102e2e]"
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="mt-[18px] h-[140px] rounded-[20px] bg-[#f4f8f7] animate-pulse" />
              ) : (
                <div className="mt-[18px] flex flex-col gap-[12px]">
                  {visibleSchedules.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-[16px] border border-[#dce7e4] bg-white px-[20px] py-[16px] flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <span className="inline-block px-[10px] py-[3px] rounded-full bg-[#e4f5ed] text-[#00765f] font-bold text-[12px] mr-2">
                          {s.mode}
                        </span>
                        <span className="font-bold text-[18px] text-[#102e2e]">
                          {s.transportName || s.mode}
                        </span>
                        <p className="mt-[4px] text-[14.5px] text-[#526968]">
                          {s.origin} → {s.destination} • {s.date} •{" "}
                          {formatTimeRange(s.departureTime)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-[15.36px] text-[#00765f]">
                          BDT {Math.round(s.price)}
                        </p>
                        <p className="text-[13.5px] text-[#526968]">
                          {s.availableSeats} / {s.seats} seats open
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        <datalist id="bd-cities">
          {CITIES.map((city) => (
            <option key={city} value={city} />
          ))}
        </datalist>
      </main>
    </div>
  );
}
