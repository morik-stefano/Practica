/**
 * Сгенерированные типы из OpenAPI спецификаций
 * Картинг-центр «Апекс»
 *
 * Ручная типизация по контрактам из 01-analysis/api/
 * При подключении openapi-typescript заменить на авто-генерацию
 */

// ── Общие типы ──

export interface PaginationMeta {
  limit: number;
  offset: number;
  total: number;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

// ── Auth ──

export interface RequestCodeRequest {
  phone: string;
}

export interface RequestCodeResponse {
  ttl_seconds: number;
  resend_after_seconds: number;
}

export interface VerifyCodeRequest {
  phone: string;
  code: string;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  expires_in: number;
}

export interface Client {
  id: string;
  name?: string | null;
  phone: string;
  created_at: string;
}

export interface VerifyCodeResponse {
  tokens: TokenPair;
  client: Client;
  is_new: boolean;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

export interface PushTokenRequest {
  token: string;
  platform: 'ios' | 'android';
}

// ── Slot ──

export type RouteType = 'novice' | 'experienced';

export interface Route {
  id: string;
  name: string;
  description?: string | null;
  type: RouteType;
  capacity_cap: number;
  duration_min: number;
}

export interface Instructor {
  id: string;
  name: string;
}

export type SlotStatus = 'scheduled' | 'cancelled';

export interface Slot {
  id: string;
  start_at: string;
  route: Route;
  instructor: Instructor;
  total_seats: number;
  free_seats: number;
  price: number;
  meeting_point: string;
  meeting_point_lat: number;
  meeting_point_lng: number;
  status: SlotStatus;
}

export interface SlotSummary {
  id: string;
  start_at: string;
  route: Route;
  instructor: Instructor;
  total_seats: number;
  free_seats: number;
  price: number;
  status: SlotStatus;
}

export interface SlotListResponse {
  items: SlotSummary[];
  meta: PaginationMeta;
}

export interface SlotListParams {
  date_from?: string;
  date_to?: string;
  route_type?: RouteType[];
  only_available?: boolean;
  limit?: number;
  offset?: number;
}

// ── Booking ──

export type BookingStatus = 'active' | 'cancelled' | 'late_cancel' | 'club_cancelled';

export interface CreateBookingRequest {
  slot_id: string;
  seats_count: number;
}

export interface Booking {
  id: string;
  slot_id: string;
  client_id: string;
  seats_count: number;
  status: BookingStatus;
  price_total: number;
  created_at: string;
  cancelled_at?: string | null;
  cancellation_reason?: string | null;
  slot?: Slot;
}

export interface CreateBookingResponse extends Booking {
  is_first_booking: boolean;
  reminder_hours: number[];
}

export interface BookingSummary {
  id: string;
  slot_id: string;
  seats_count: number;
  status: BookingStatus;
  price_total: number;
  created_at: string;
  cancelled_at?: string | null;
  cancellation_reason?: string | null;
  slot?: SlotSummary;
}

export interface BookingListResponse {
  items: BookingSummary[];
  meta: PaginationMeta;
}

export interface BookingListParams {
  status?: BookingStatus[];
  limit?: number;
  offset?: number;
}

// ── Profile ──

export type LoyaltyStatus = 'novice' | 'regular';

export interface ClientProfile extends Client {
  loyalty_status: LoyaltyStatus;
  trips_count: number;
  points: number;
}

export interface UpdateProfileRequest {
  name: string;
}

export interface InstructorListResponse {
  items: Instructor[];
  meta: PaginationMeta;
}