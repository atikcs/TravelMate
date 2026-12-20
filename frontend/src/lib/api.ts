import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const rawBaseUrl =
  process.env.NEXT_PUBLIC_API_URL !== undefined
    ? process.env.NEXT_PUBLIC_API_URL
    : "https://localhost:7186";

export const API_BASE_URL = rawBaseUrl.replace(/\/$/, "");

export const AUTH_STORAGE_KEY = "travelmate_auth_v1";

export interface UserProfileDto {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  profileImageUrl: string | null;
  isActive: boolean;
  roles: string[];
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresAt: string;
  refreshToken: string;
  user: UserProfileDto;
}

export interface TransportDto {
  id: string;
  userId: string;
  operatorId: string;
  operatorName: string;
  name: string;
  code: string;
  mode: "Train" | "Bus" | string;
  totalSeats: number;
  isActive: boolean;
  createdAt: string;
}

export interface RouteDto {
  id: string;
  userId: string;
  origin: string;
  destination: string;
  distanceKm: number | null;
  estimatedMinutes: number | null;
  createdAt: string;
}

export interface ScheduleDto {
  id: string;
  userId: string;
  mode: "Train" | "Bus" | string;
  origin: string;
  destination: string;
  date: string;
  seats: number;
  transportId: string | null;
  routeId: string | null;
  departureTime: string | null;
  price: number;
  status: string;
  availableSeats: number;
  transportName: string;
}

export interface SeatDto {
  id: string;
  scheduleId: string;
  seatNumber: number;
  seatCode: string;
  class: string;
  status: "Available" | "Booked" | "Held" | string;
  heldUntil: string | null;
}

export interface TransportBookingDto {
  id: string;
  userId: string;
  scheduleId: string;
  seat: number;
  bookingReference: string;
  status: string;
  seatCount: number;
  totalAmount: number;
  seats: number[] | null;
  ticketId: string | null;
  expiresAt: string | null;
  createdAt: string;
  cancelledAt: string | null;
  origin: string;
  destination: string;
  travelDate: string | null;
  mode: string;
  transportName: string;
}

export interface TravelRequestDto {
  id: string;
  userId: string;
  destination: string;
  date: string;
  maxMembers: number;
  members: number;
  endDate: string | null;
  budget: number | null;
  description: string;
  status: string;
  travelGroupId: string | null;
  createdAt: string;
  hostName: string;
}

export interface TravelProposalDto {
  id: string;
  userId: string;
  travelRequestId: string;
  message: string;
  status: string;
  createdAt: string;
  respondedAt: string | null;
  travelGroupId: string | null;
  applicantName: string;
  tripDestination: string;
}

export interface TravelGroupMemberDto {
  id: string;
  travelGroupId: string;
  userId: string;
  email: string;
  role: string;
  joinedAt: string;
}

export interface TravelGroupDto {
  id: string;
  travelRequestId: string;
  ownerId: string;
  destination: string;
  date: string;
  maxMembers: number;
  memberCount: number;
  createdAt: string;
  members: TravelGroupMemberDto[];
}

export interface TravelGroupMessageDto {
  id: string;
  travelGroupId: string;
  userId: string;
  senderName: string;
  content: string;
  createdAt: string;
}

export interface StoredAuth {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: UserProfileDto;
}

type AuthListener = (auth: StoredAuth | null) => void;
const authListeners = new Set<AuthListener>();

let cachedRawAuth: string | null = null;
let cachedParsedAuth: StoredAuth | null = null;

export function subscribeAuthChange(listener: AuthListener) {
  authListeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      authListeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === AUTH_STORAGE_KEY) {
      cachedRawAuth = null;
      cachedParsedAuth = null;
      listener(readStoredAuth());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    authListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function readStoredAuth(): StoredAuth | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      cachedRawAuth = null;
      cachedParsedAuth = null;
      return null;
    }
    if (raw === cachedRawAuth && cachedParsedAuth) {
      return cachedParsedAuth;
    }
    const parsed = JSON.parse(raw) as StoredAuth;
    if (parsed?.accessToken) {
      cachedRawAuth = raw;
      cachedParsedAuth = parsed;
      return parsed;
    }
    cachedRawAuth = null;
    cachedParsedAuth = null;
    return null;
  } catch {
    cachedRawAuth = null;
    cachedParsedAuth = null;
    return null;
  }
}

export function writeStoredAuth(auth: StoredAuth | null) {
  if (typeof window !== "undefined") {
    try {
      if (auth) {
        const serialized = JSON.stringify(auth);
        cachedRawAuth = serialized;
        cachedParsedAuth = auth;
        window.localStorage.setItem(AUTH_STORAGE_KEY, serialized);
      } else {
        cachedRawAuth = null;
        cachedParsedAuth = null;
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors.
    }
  }
  authListeners.forEach((fn) => fn(auth));
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const auth = readStoredAuth();
  if (auth?.accessToken) {
    config.headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  return config;
});

let refreshPromise: Promise<StoredAuth | null> | null = null;

async function refreshAccessToken(): Promise<StoredAuth | null> {
  const current = readStoredAuth();
  if (!current?.refreshToken) {
    writeStoredAuth(null);
    return null;
  }

  try {
    const res = await axios.post<AuthResponse>(
      `${API_BASE_URL}/api/auth/refresh-token`,
      { refreshToken: current.refreshToken },
      { headers: { "Content-Type": "application/json" } }
    );
    const updated: StoredAuth = {
      accessToken: res.data.accessToken,
      refreshToken: res.data.refreshToken,
      expiresAt: res.data.expiresAt,
      user: res.data.user,
    };
    writeStoredAuth(updated);
    return updated;
  } catch {
    writeStoredAuth(null);
    return null;
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/api/auth/")
    ) {
      originalRequest._retry = true;
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const nextAuth = await refreshPromise;
      if (nextAuth?.accessToken) {
        originalRequest.headers.Authorization = `Bearer ${nextAuth.accessToken}`;
        return api(originalRequest);
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err: unknown, fallback = "Something went wrong."): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { error?: string; message?: string; title?: string }
      | undefined;
    if (data?.error) return data.error;
    if (data?.message) return data.message;
    if (data?.title) return data.title;
    if (err.code === "ERR_NETWORK") {
      return `Cannot reach the TravelMate API at ${API_BASE_URL || window.location.origin}. Make sure the .NET backend is running.`;
    }
    if (err.response?.status === 429) {
      return "You're sending messages too fast. Please wait a moment and try again.";
    }
    return err.message || fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export const authApi = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/api/auth/login", {
      email,
      password,
    });
    return data;
  },
  async register(
    fullName: string,
    email: string,
    password: string
  ): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/api/auth/register", {
      fullName,
      email,
      password,
    });
    return data;
  },
  async logout(refreshToken?: string): Promise<void> {
    await api.post("/api/auth/logout", refreshToken ? { refreshToken } : {});
  },
  async getMe(): Promise<UserProfileDto> {
    const { data } = await api.get<UserProfileDto>("/api/users/me");
    return data;
  },
};

export const transportApi = {
  async listTransports(params?: {
    mode?: string;
    activeOnly?: boolean;
  }): Promise<TransportDto[]> {
    const { data } = await api.get<TransportDto[]>("/api/transports", {
      params,
    });
    return data;
  },
  async createTransport(payload: {
    name: string;
    mode: "Train" | "Bus";
    totalSeats: number;
    code?: string;
    operatorName?: string;
    isActive?: boolean;
  }): Promise<TransportDto> {
    const { data } = await api.post<TransportDto>("/api/transports", payload);
    return data;
  },
  async listRoutes(params?: {
    origin?: string;
    destination?: string;
  }): Promise<RouteDto[]> {
    const { data } = await api.get<RouteDto[]>("/api/routes", { params });
    return data;
  },
  async createRoute(payload: {
    origin: string;
    destination: string;
    distanceKm?: number;
    estimatedMinutes?: number;
  }): Promise<RouteDto> {
    const { data } = await api.post<RouteDto>("/api/routes", payload);
    return data;
  },
  async publishSchedule(payload: {
    mode: "Train" | "Bus";
    origin: string;
    destination: string;
    date: string;
    seats: number;
    transportId?: string;
    routeId?: string;
    departureTime?: string;
    price: number;
  }): Promise<ScheduleDto> {
    const { data } = await api.post<ScheduleDto>("/api/schedules", payload);
    return data;
  },
  async listSchedules(params?: {
    origin?: string;
    destination?: string;
    date?: string;
    mode?: string;
  }): Promise<ScheduleDto[]> {
    const { data } = await api.get<ScheduleDto[]>("/api/schedules", { params });
    return data;
  },
  async getSeats(scheduleId: string): Promise<SeatDto[]> {
    const { data } = await api.get<SeatDto[]>(`/api/schedules/${scheduleId}/seats`);
    return data;
  },
  async bookSeats(payload: {
    scheduleId: string;
    seats: number[];
    holdOnly?: boolean;
  }): Promise<TransportBookingDto> {
    const { data } = await api.post<TransportBookingDto>("/api/bookings", {
      scheduleId: payload.scheduleId,
      seat: payload.seats[0],
      seats: payload.seats,
      holdOnly: payload.holdOnly ?? false,
    });
    return data;
  },
  async myBookings(): Promise<TransportBookingDto[]> {
    const { data } = await api.get<TransportBookingDto[]>("/api/bookings/my");
    return data;
  },
};

export const companionApi = {
  async listRequests(params?: {
    destination?: string;
    date?: string;
    openOnly?: boolean;
  }): Promise<TravelRequestDto[]> {
    const { data } = await api.get<TravelRequestDto[]>("/api/travel-requests", {
      params,
    });
    return data;
  },
  async getRequestById(id: string): Promise<TravelRequestDto> {
    const { data } = await api.get<TravelRequestDto>(`/api/travel-requests/${id}`);
    return data;
  },
  async createRequest(payload: {
    destination: string;
    date: string;
    maxMembers: number;
    budget?: number;
    description?: string;
  }): Promise<TravelRequestDto> {
    const { data } = await api.post<TravelRequestDto>("/api/travel-requests", payload);
    return data;
  },
  async myRequests(): Promise<TravelRequestDto[]> {
    const { data } = await api.get<TravelRequestDto[]>("/api/travel-requests/my");
    return data;
  },
  async applyToRequest(
    requestId: string,
    message: string
  ): Promise<TravelProposalDto> {
    const { data } = await api.post<TravelProposalDto>(
      `/api/travel-requests/${requestId}/proposals`,
      { message }
    );
    return data;
  },
  async myProposals(): Promise<TravelProposalDto[]> {
    const { data } = await api.get<TravelProposalDto[]>("/api/proposals/my");
    return data;
  },
  async getProposalsInbox(requestId: string): Promise<TravelProposalDto[]> {
    const { data } = await api.get<TravelProposalDto[]>(
      `/api/travel-requests/${requestId}/proposals`
    );
    return data;
  },
  async acceptProposal(proposalId: string): Promise<TravelProposalDto> {
    const { data } = await api.post<TravelProposalDto>(
      `/api/proposals/${proposalId}/accept`
    );
    return data;
  },
  async rejectProposal(proposalId: string): Promise<TravelProposalDto> {
    const { data } = await api.post<TravelProposalDto>(
      `/api/proposals/${proposalId}/reject`
    );
    return data;
  },
  async getGroup(groupId: string): Promise<TravelGroupDto> {
    const { data } = await api.get<TravelGroupDto>(
      `/api/travel-groups/${groupId}`
    );
    return data;
  },
  async getGroupMessages(
    groupId: string,
    after?: string
  ): Promise<TravelGroupMessageDto[]> {
    const { data } = await api.get<TravelGroupMessageDto[]>(
      `/api/travel-groups/${groupId}/messages`,
      { params: after ? { after } : undefined }
    );
    return data;
  },
  async sendGroupMessage(
    groupId: string,
    content: string
  ): Promise<TravelGroupMessageDto> {
    const { data } = await api.post<TravelGroupMessageDto>(
      `/api/travel-groups/${groupId}/messages`,
      { content }
    );
    return data;
  },
};

export interface ChatbotTurn {
  role: "user" | "assistant";
  content: string;
}

export const chatbotApi = {
  async ask(messages: ChatbotTurn[]): Promise<string> {
    const { data } = await api.post<{ reply: string }>(
      "/api/chatbot/ask",
      { messages },
      { timeout: 60000 }
    );
    return data.reply;
  },
};
