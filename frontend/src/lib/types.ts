// Types mirror TravelMate.BLL/DTOs/Requests.cs and Responses.cs.
// ASP.NET Core serializes to camelCase JSON. DateOnly/TimeOnly/DateTime arrive as ISO strings
// ("2026-12-19", "09:30:00", "2026-12-19T09:30:00Z").

export type TransportMode = 'Bus' | 'Train';
export type TourStatus = 'Published' | 'Draft' | 'Cancelled';
export type ProposalDecision = 'Accepted' | 'Rejected';

// ---------------------------------------------------------------------------
// Requests (inputs)
// ---------------------------------------------------------------------------

// Member 1 — Auth & User Management
export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  phoneNumber?: string | null;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LogoutInput {
  refreshToken?: string | null;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  newPassword: string;
  confirmPassword: string;
  email?: string | null;
}

export interface UpdateProfileInput {
  fullName: string;
  phoneNumber?: string | null;
  profileImageUrl?: string | null;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface TravelPreferenceInput {
  preferredSeatType?: string | null;
  preferredBusType?: string | null;
  budgetRange?: string | null;
  travelStyle?: string | null;
  preferredDepartureTime?: string | null;
  receivePromotions?: boolean;
  destination?: string | null;
}

// Member 2 — Bus & Train Ticket Booking
export interface TransportInput {
  name: string;
  mode: TransportMode;
  totalSeats: number;
  code?: string | null;
  operatorName?: string | null;
  isActive?: boolean;
}

export interface RouteInput {
  origin: string;
  destination: string;
  distanceKm?: number | null;
  estimatedMinutes?: number | null;
}

export interface ScheduleInput {
  mode?: TransportMode | null;
  origin?: string | null;
  destination?: string | null;
  date: string;
  seats?: number;
  transportId?: string | null;
  routeId?: string | null;
  departureTime?: string | null;
  price?: number;
}

export interface SeatInput {
  seat: number;
}

export interface BookingInput {
  scheduleId: string;
  seat?: number | null;
  seats?: number[] | null;
  holdOnly?: boolean;
}

// Member 3 — Tour Planning & Group Packages
export interface TourInput {
  destination: string;
  date: string;
  capacity: number;
  title?: string | null;
  description?: string | null;
  endDate?: string | null;
  price?: number;
  category?: string | null;
  status?: TourStatus | null;
}

export interface ItineraryItemInput {
  dayNumber: number;
  title: string;
  description?: string | null;
  location?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  sortOrder?: number;
}

export interface CustomTourInput {
  title: string;
  destination: string;
  startDate: string;
  participants: number;
  endDate?: string | null;
  budget?: number | null;
  category?: string | null;
  itineraryNotes?: string | null;
}

export interface TourBookingInput {
  tourId: string;
  participants?: number;
}

// Member 4 — Travel Companion Matching & Proposal System
export interface RequestInput {
  destination: string;
  date: string;
  maxMembers: number;
  endDate?: string | null;
  budget?: number | null;
  description?: string | null;
}

export interface ProposalInput {
  message: string;
}

export interface DecisionInput {
  status: ProposalDecision;
}

// ---------------------------------------------------------------------------
// Responses
// ---------------------------------------------------------------------------

// Member 1 — Auth & User Management
export interface UserProfile {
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
  user: UserProfile;
}

/** Development responses include resetToken/expiresAt; other environments return only message. */
export interface ForgotPasswordResult {
  message: string;
  resetToken?: string | null;
  expiresAt?: string | null;
}

export interface MessageResponse {
  message: string;
}

export interface TravelPreference {
  id: string;
  userId: string;
  preferredSeatType: string | null;
  preferredBusType: string | null;
  budgetRange: string | null;
  travelStyle: string | null;
  preferredDepartureTime: string | null;
  receivePromotions: boolean;
  updatedAt: string;
  destination: string;
}

// Member 2 — Bus & Train Ticket Booking
export interface Transport {
  id: string;
  userId: string;
  operatorId: string;
  operatorName: string;
  name: string;
  code: string;
  mode: string;
  totalSeats: number;
  isActive: boolean;
  createdAt: string;
}

export interface Route {
  id: string;
  userId: string;
  origin: string;
  destination: string;
  distanceKm: number | null;
  estimatedMinutes: number | null;
  createdAt: string;
}

export interface Schedule {
  id: string;
  userId: string;
  mode: string;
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
}

export interface Seat {
  id: string;
  scheduleId: string;
  seatNumber: number;
  seatCode: string;
  class: string;
  status: string;
  heldUntil: string | null;
}

export interface TransportBooking {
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
}

export interface Ticket {
  id: string;
  transportBookingId: string;
  userId: string;
  scheduleId: string;
  ticketNumber: string;
  passengerEmail: string;
  origin: string;
  destination: string;
  travelDate: string;
  mode: string;
  seatsSummary: string;
  totalAmount: number;
  status: string;
  issuedAt: string;
}

// Member 3 — Tour Planning & Group Packages
export interface Tour {
  id: string;
  userId: string;
  destination: string;
  date: string;
  capacity: number;
  booked: number;
  title: string;
  description: string;
  endDate: string | null;
  price: number;
  category: string;
  status: string;
  destinationId: string | null;
  categoryId: string | null;
  createdAt: string;
}

export interface ItineraryItem {
  id: string;
  tourId: string;
  dayNumber: number;
  title: string;
  description: string;
  location: string;
  startTime: string | null;
  endTime: string | null;
  sortOrder: number;
}

export interface CustomTourRequest {
  id: string;
  userId: string;
  title: string;
  destination: string;
  category: string;
  startDate: string;
  endDate: string | null;
  participants: number;
  budget: number | null;
  itineraryNotes: string;
  status: string;
  destinationId: string | null;
  categoryId: string | null;
  createdAt: string;
  submittedAt: string | null;
}

export interface TourBooking {
  id: string;
  userId: string;
  tourId: string;
  participants: number;
  totalPrice: number;
  status: string;
  bookedAt: string;
}

// Member 4 — Travel Companion Matching & Proposal System
export interface TravelRequest {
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
}

export interface TravelProposal {
  id: string;
  userId: string;
  travelRequestId: string;
  message: string;
  status: string;
  createdAt: string;
  respondedAt: string | null;
  travelGroupId: string | null;
}

export interface TravelMatch {
  id: string;
  userId: string;
  destination: string;
  date: string;
  endDate: string | null;
  budget: number | null;
  description: string;
  maxMembers: number;
  members: number;
  status: string;
  travelGroupId: string | null;
  matchScore: number;
  matchReason: string;
}

export interface TravelGroupMember {
  id: string;
  travelGroupId: string;
  userId: string;
  email: string;
  role: string;
  joinedAt: string;
}

export interface TravelGroup {
  id: string;
  travelRequestId: string;
  ownerId: string;
  destination: string;
  date: string;
  maxMembers: number;
  memberCount: number;
  createdAt: string;
  members: TravelGroupMember[];
}

// ---------------------------------------------------------------------------
// Query parameter types
// ---------------------------------------------------------------------------

export interface TourListParams {
  destination?: string;
  category?: string;
  date?: string;
  maxPrice?: number;
}

export interface TransportListParams {
  mode?: string;
  activeOnly?: boolean;
}

export interface RouteListParams {
  origin?: string;
  destination?: string;
}

export interface ScheduleListParams {
  origin?: string;
  destination?: string;
  date?: string;
  mode?: string;
}

export interface TravelRequestListParams {
  destination?: string;
  date?: string;
  openOnly?: boolean;
}

export interface MatchListParams {
  requestId?: string;
  destination?: string;
  date?: string;
  flexDays?: number;
}

export interface DeletedResult {
  deleted: true;
  id: string;
}

export interface TicketDownload {
  blob: Blob;
  filename: string;
}
