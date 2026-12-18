import { clearStoredAuth, getStoredAuth, setStoredAuth } from './authStorage';
import type {
  AuthResponse,
  BookingInput,
  ChangePasswordInput,
  CustomTourInput,
  CustomTourRequest,
  DeletedResult,
  ForgotPasswordResult,
  ItineraryItem,
  ItineraryItemInput,
  LoginInput,
  MatchListParams,
  MessageResponse,
  ProposalInput,
  RegisterInput,
  RequestInput,
  ResetPasswordInput,
  Route,
  RouteInput,
  RouteListParams,
  Schedule,
  ScheduleInput,
  ScheduleListParams,
  Seat,
  Ticket,
  TicketDownload,
  Tour,
  TourBooking,
  TourBookingInput,
  TourInput,
  TourListParams,
  Transport,
  TransportBooking,
  TransportInput,
  TransportListParams,
  TravelGroup,
  TravelGroupMember,
  TravelMatch,
  TravelPreference,
  TravelPreferenceInput,
  TravelProposal,
  TravelRequest,
  TravelRequestListParams,
  UpdateProfileInput,
  UserProfile,
} from './types';

const API_BASE = '/api';
export const UNAUTHORIZED_EVENT = 'travelmate:unauthorized';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type QueryValue = string | number | boolean | null | undefined;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: object;
  responseType?: 'json' | 'blob';
}

// These endpoints never receive a Bearer token and never trigger a token refresh.
const PUBLIC_AUTH_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/refresh-token',
]);

function buildUrl(path: string, query?: object): string {
  let url = `${API_BASE}${path}`;
  if (!query) return url;

  const params = new URLSearchParams();
  for (const [key, raw] of Object.entries(query as Record<string, QueryValue>)) {
    if (raw === undefined || raw === null || raw === '') continue;
    params.append(key, String(raw));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

async function parseErrorMessage(response: Response): Promise<string> {
  const fallback = response.statusText || `Request failed (${response.status})`;
  try {
    const text = await response.text();
    if (!text) return fallback;

    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      return text.slice(0, 200);
    }

    if (data && typeof data === 'object') {
      const body = data as Record<string, unknown>;

      if (typeof body.error === 'string' && body.error.trim()) return body.error;

      // ASP.NET Core ValidationProblemDetails: { title, errors: { Field: ["message"] } }
      if (body.errors && typeof body.errors === 'object') {
        const messages: string[] = [];
        for (const value of Object.values(body.errors as Record<string, unknown>)) {
          if (Array.isArray(value)) {
            for (const item of value) if (typeof item === 'string' && item.trim()) messages.push(item);
          } else if (typeof value === 'string' && value.trim()) {
            messages.push(value);
          }
        }
        if (messages.length > 0) return messages.join(' ');
      }

      if (typeof body.title === 'string' && body.title.trim()) return body.title;
      if (typeof body.message === 'string' && body.message.trim()) return body.message;
      if (typeof body.detail === 'string' && body.detail.trim()) return body.detail;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function notifyUnauthorized(): void {
  clearStoredAuth();
  window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
}

// Single-flight refresh: concurrent 401s await the same refresh request.
let refreshInFlight: Promise<AuthResponse | null> | null = null;

function refreshAccessToken(): Promise<AuthResponse | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async (): Promise<AuthResponse | null> => {
    const stored = getStoredAuth();
    if (!stored?.refreshToken) return null;

    try {
      const response = await fetch(buildUrl('/auth/refresh-token'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ refreshToken: stored.refreshToken }),
      });
      if (!response.ok) return null;

      const data = (await response.json()) as AuthResponse;
      if (!data?.accessToken || !data?.refreshToken || !data?.user) return null;

      setStoredAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        expiresAt: data.expiresAt,
        user: data.user,
      });
      return data;
    } catch {
      return null;
    }
  })().then((result) => {
    refreshInFlight = null;
    if (!result) notifyUnauthorized();
    return result;
  });

  return refreshInFlight;
}

function send(path: string, options: RequestOptions, accessToken: string | null): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: options.responseType === 'blob' ? '*/*' : 'application/json',
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let body: BodyInit | undefined;
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  return fetch(buildUrl(path, options.query), {
    method: options.method ?? 'GET',
    headers,
    body,
  });
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const isPublic = PUBLIC_AUTH_PATHS.has(path);
  const token = isPublic ? null : (getStoredAuth()?.accessToken ?? null);

  let response = await send(path, options, token);

  if (response.status === 401 && !isPublic) {
    const current = getStoredAuth();
    let freshToken: string | null = null;

    if (current?.accessToken && current.accessToken !== token) {
      // Another request already refreshed the session while this one was in flight.
      freshToken = current.accessToken;
    } else if (current?.refreshToken) {
      const refreshed = await refreshAccessToken();
      freshToken = refreshed?.accessToken ?? null;
    }

    if (freshToken) {
      response = await send(path, options, freshToken);
      if (response.status === 401) notifyUnauthorized();
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, await parseErrorMessage(response));
  }

  if (options.responseType === 'blob') {
    return (await response.blob()) as T;
  }

  if (response.status === 204) return undefined as T;
  const text = await response.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

function parseFilename(header: string | null): string | null {
  if (!header) return null;
  const extended = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(header);
  if (extended?.[1]) {
    const value = extended[1].trim().replace(/^"|"$/g, '');
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(header);
  return plain?.[1]?.trim() || null;
}

async function downloadTicket(ticketId: string): Promise<TicketDownload> {
  const path = `/tickets/${ticketId}/download`;
  const token = getStoredAuth()?.accessToken ?? null;

  let response = await fetch(buildUrl(path), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (response.status === 401) {
    const current = getStoredAuth();
    let freshToken: string | null = null;
    if (current?.accessToken && current.accessToken !== token) {
      freshToken = current.accessToken;
    } else if (current?.refreshToken) {
      const refreshed = await refreshAccessToken();
      freshToken = refreshed?.accessToken ?? null;
    }

    if (freshToken) {
      response = await fetch(buildUrl(path), {
        headers: { Authorization: `Bearer ${freshToken}` },
      });
      if (response.status === 401) notifyUnauthorized();
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, await parseErrorMessage(response));
  }

  const blob = await response.blob();
  const filename = parseFilename(response.headers.get('Content-Disposition')) ?? `ticket-${ticketId}.txt`;
  return { blob, filename };
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const authApi = {
  register: (input: RegisterInput) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: input }),
  login: (input: LoginInput) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: input }),
  refreshToken: (refreshToken: string) =>
    request<AuthResponse>('/auth/refresh-token', { method: 'POST', body: { refreshToken } }),
  logout: (refreshToken?: string | null) =>
    request<MessageResponse>('/auth/logout', {
      method: 'POST',
      body: refreshToken ? { refreshToken } : undefined,
    }),
  forgotPassword: (email: string) =>
    request<ForgotPasswordResult>('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (input: ResetPasswordInput) =>
    request<MessageResponse>('/auth/reset-password', { method: 'POST', body: input }),
};

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export const usersApi = {
  me: () => request<UserProfile>('/users/me'),
  updateMe: (input: UpdateProfileInput) =>
    request<UserProfile>('/users/me', { method: 'PUT', body: input }),
  changePassword: (input: ChangePasswordInput) =>
    request<MessageResponse>('/users/me/password', { method: 'PUT', body: input }),
  getById: (id: string) => request<UserProfile>(`/users/${encodeURIComponent(id)}`),
  getPreferences: () => request<TravelPreference>('/users/me/travel-preferences'),
  updatePreferences: (input: TravelPreferenceInput) =>
    request<TravelPreference>('/users/me/travel-preferences', { method: 'PUT', body: input }),
};

// ---------------------------------------------------------------------------
// Tours & custom tours
// ---------------------------------------------------------------------------

export const toursApi = {
  list: (params?: TourListParams) => request<Tour[]>('/tours', { query: params }),
  get: (id: string) => request<Tour>(`/tours/${encodeURIComponent(id)}`),
  create: (input: TourInput) => request<Tour>('/tours', { method: 'POST', body: input }),
  update: (id: string, input: TourInput) =>
    request<Tour>(`/tours/${encodeURIComponent(id)}`, { method: 'PUT', body: input }),
  remove: (id: string) =>
    request<DeletedResult>(`/tours/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  itinerary: (tourId: string) =>
    request<ItineraryItem[]>(`/tours/${encodeURIComponent(tourId)}/itinerary`),
  addItinerary: (tourId: string, input: ItineraryItemInput) =>
    request<ItineraryItem>(`/tours/${encodeURIComponent(tourId)}/itinerary`, {
      method: 'POST',
      body: input,
    }),
  updateItineraryItem: (id: string, input: ItineraryItemInput) =>
    request<ItineraryItem>(`/itinerary-items/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: input,
    }),
  createCustom: (input: CustomTourInput) =>
    request<CustomTourRequest>('/custom-tours', { method: 'POST', body: input }),
  myCustom: () => request<CustomTourRequest[]>('/custom-tours/my'),
  getCustom: (id: string) =>
    request<CustomTourRequest>(`/custom-tours/${encodeURIComponent(id)}`),
  updateCustom: (id: string, input: CustomTourInput) =>
    request<CustomTourRequest>(`/custom-tours/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: input,
    }),
  submitCustom: (id: string) =>
    request<CustomTourRequest>(`/custom-tours/${encodeURIComponent(id)}/submit`, {
      method: 'POST',
    }),
  book: (input: TourBookingInput) =>
    request<TourBooking>('/tour-bookings', { method: 'POST', body: input }),
  myBookings: () => request<TourBooking[]>('/tour-bookings/my'),
};

// ---------------------------------------------------------------------------
// Transport: bus & train
// ---------------------------------------------------------------------------

export const transportApi = {
  listTransports: (params?: TransportListParams) =>
    request<Transport[]>('/transports', { query: params }),
  getTransport: (id: string) => request<Transport>(`/transports/${encodeURIComponent(id)}`),
  createTransport: (input: TransportInput) =>
    request<Transport>('/transports', { method: 'POST', body: input }),
  updateTransport: (id: string, input: TransportInput) =>
    request<Transport>(`/transports/${encodeURIComponent(id)}`, { method: 'PUT', body: input }),
  listRoutes: (params?: RouteListParams) => request<Route[]>('/routes', { query: params }),
  createRoute: (input: RouteInput) =>
    request<Route>('/routes', { method: 'POST', body: input }),
  listSchedules: (params?: ScheduleListParams) =>
    request<Schedule[]>('/schedules', { query: params }),
  publishSchedule: (input: ScheduleInput) =>
    request<Schedule>('/schedules', { method: 'POST', body: input }),
  seats: (scheduleId: string) =>
    request<Seat[]>(`/schedules/${encodeURIComponent(scheduleId)}/seats`),
  book: (input: BookingInput) =>
    request<TransportBooking>('/bookings', { method: 'POST', body: input }),
  myBookings: () => request<TransportBooking[]>('/bookings/my'),
  cancelBooking: (id: string) =>
    request<TransportBooking>(`/bookings/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),
  getTicket: (id: string) => request<Ticket>(`/tickets/${encodeURIComponent(id)}`),
  downloadTicket: (ticketId: string) => downloadTicket(ticketId),
};

// ---------------------------------------------------------------------------
// Travel companions & proposals
// ---------------------------------------------------------------------------

export const companionsApi = {
  createRequest: (input: RequestInput) =>
    request<TravelRequest>('/travel-requests', { method: 'POST', body: input }),
  listRequests: (params?: TravelRequestListParams) =>
    request<TravelRequest[]>('/travel-requests', { query: params }),
  getRequest: (id: string) =>
    request<TravelRequest>(`/travel-requests/${encodeURIComponent(id)}`),
  myRequests: () => request<TravelRequest[]>('/travel-requests/my'),
  updateRequest: (id: string, input: RequestInput) =>
    request<TravelRequest>(`/travel-requests/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: input,
    }),
  deleteRequest: (id: string) =>
    request<DeletedResult>(`/travel-requests/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  matches: (params?: MatchListParams) =>
    request<TravelMatch[]>('/travel-requests/matches', { query: params }),
  apply: (requestId: string, input: ProposalInput) =>
    request<TravelProposal>(`/travel-requests/${encodeURIComponent(requestId)}/proposals`, {
      method: 'POST',
      body: input,
    }),
  inbox: (requestId: string) =>
    request<TravelProposal[]>(`/travel-requests/${encodeURIComponent(requestId)}/proposals`),
  myProposals: () => request<TravelProposal[]>('/proposals/my'),
  acceptProposal: (id: string) =>
    request<TravelProposal>(`/proposals/${encodeURIComponent(id)}/accept`, { method: 'POST' }),
  rejectProposal: (id: string) =>
    request<TravelProposal>(`/proposals/${encodeURIComponent(id)}/reject`, { method: 'POST' }),
  getGroup: (id: string) =>
    request<TravelGroup>(`/travel-groups/${encodeURIComponent(id)}`),
  groupMembers: (id: string) =>
    request<TravelGroupMember[]>(`/travel-groups/${encodeURIComponent(id)}/members`),
  leaveGroup: (id: string) =>
    request<{ left: true; travelGroupId: string }>(
      `/travel-groups/${encodeURIComponent(id)}/leave`,
      { method: 'POST' },
    ),
  removeMember: (groupId: string, userId: string) =>
    request<{ removed: true; travelGroupId: string; userId: string }>(
      `/travel-groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(userId)}/remove`,
      { method: 'POST' },
    ),
};
