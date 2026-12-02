export type RoomStatus = "vacant" | "rented";

export interface House {
  id: string;
  name: string;
  address: string;
  rentDueDay: number; // 1 to 28
  rentDueDayUpdatedAt: string; // ISO date and time. A change asks tenants to accept the rules again.
}
export interface HouseSummary extends House {
  flatCount: number;
  roomCount: number;
  rentedCount: number;
}

export interface Flat {
  id: string;
  houseId: string;
  name: string;
}

export interface FlatSummary extends Flat {
  roomCount: number;
  rentedCount: number;
}

export interface FlatOption extends Flat {
  houseName: string;
}

export interface Tenant {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  moveInDate: string; // ISO date, e.g. "2026-03-01"
  advancePaid: number;
  citizenshipCardUrl: string | null; // null until it is uploaded
}

export interface Room {
  id: string;
  flatId: string;
  name: string;
  description?: string;
  monthlyRent: number;
  status: RoomStatus;
  photos: string[];
  tenant: Tenant | null; // only set when status is "rented"
}

export interface RoomOverview extends Room {
  houseId: string;
  houseName: string;
  flatName: string;
}

export interface NewRoomInput {
  flatId: string;
  name: string;
  description: string;
  monthlyRent: number;
  photos: File[]; // first photo is the cover
}

// A tenant login account. Owner creates it with phone and email; the rest can be added later.
export interface TenantAccount {
  id: string;
  phone: string;
  email: string;
  fullName: string | null;
  citizenshipCardUrl: string | null;
  active: boolean;
  mustChangePassword: boolean;
  dateOfBirth?: string | null; // ISO date
  address?: string | null;
  occupation?: string | null;
  emergencyName?: string | null;
  emergencyPhone?: string | null;
  citizenshipNumber?: string | null;
}

export interface RoomRef {
  id: string;
  houseId: string;
  name: string;
  flatName: string;
  houseName: string;
}

export interface TenantListItem extends TenantAccount {
  rooms: RoomRef[]; // every room this tenant lives in now
}

// One person's stay in one room. endDate is null while they still live there.
export interface Tenancy {
  id: string;
  roomId: string;
  tenantId: string; // links the stay to a tenant account, so one tenant can have many rooms
  tenantName: string;
  phone: string;
  email: string;
  startDate: string; // ISO date
  endDate: string | null;
}

// Electricity and water bills. Rent is separate because it can be paid in parts.
export type BillType = "electricity" | "water";

export interface Bill {
  amount: number;
  paid: boolean;
}

export interface RentRecord {
  amount: number; // rent due for the month
  paidAmount: number; // received so far, can be partial
}

export interface Payment {
  id: string;
  tenancyId: string;
  month: string; // "2026-11"
  rent: RentRecord | null;
  electricity: Bill | null; // set manually by the owner
  water: Bill | null; // set manually by the owner
}

// One change to a room's monthly price. oldPrice is null for the first price.
export interface PriceChange {
  id: string;
  roomId: string;
  date: string; // ISO date
  oldPrice: number | null;
  newPrice: number;
}

export interface RoomAssignment {
  roomId: string;
  advancePaid: number;
}

export type Role = "owner" | "tenant";

export interface Session {
  role: Role;
  token: string;
  tenantId?: string;
  displayName: string;
  mustChangePassword: boolean;
}

// What a tenant sees about a room they rent. Nothing about earlier tenants.
export interface MyRoom {
  tenancyId: string;
  roomId: string;
  roomName: string;
  flatName: string;
  houseName: string;
  houseAddress: string;
  description?: string;
  photos: string[];
  monthlyRent: number;
  startDate: string;
  advancePaid: number;
}

export interface RentReminder {
  id: string;
  tenancyId: string;
  level: "overdue" | "due";
  month: string; // "2026-11"
  dueDate: string; // ISO date
  pending: number;
  roomName: string;
  houseName: string;
}

export interface TenantOutletContext {
  tenantId: string;
  rooms: MyRoom[];
  roomsLoading: boolean;
  roomsError?: string;
  selectedRoom?: MyRoom;
  selectRoom: (tenancyId: string) => void;
  refreshRules: () => Promise<void>;
}

export interface TenantProfileInput {
  fullName: string;
  dateOfBirth: string; // "" when not given
  address: string;
  occupation: string;
  emergencyName: string;
  emergencyPhone: string;
  citizenshipNumber: string;
  newCitizenshipCard: File | null; // null keeps the current photo
}

export type MemberType = "family" | "friend";

// A person who lives with the tenant. Added and managed by the tenant.
export interface Member {
  id: string;
  tenantId: string;
  fullName: string;
  type: MemberType;
  relationship: string; // for example "Wife", "Brother", "College friend"
  phone: string | null;
  dateOfBirth: string | null; // ISO date
  occupation: string | null;
}

export interface MemberInput {
  fullName: string;
  type: MemberType;
  relationship: string;
  phone: string;
  dateOfBirth: string; // "" when not given
  occupation: string;
}

export type ComplaintStatus = "pending" | "in_progress" | "completed";
export type ComplaintCategory = "plumbing" | "electrical" | "water" | "cleaning" | "noise" | "other";

// One change made by the owner. The tenant sees these as the complaint's progress.
export interface ComplaintUpdate {
  id: string;
  status: ComplaintStatus;
  note: string | null;
  date: string; // ISO date and time
}

export interface Complaint {
  id: string;
  tenantId: string;
  tenancyId: string; // which room the complaint is about
  category: ComplaintCategory;
  title: string;
  description: string;
  status: ComplaintStatus;
  createdAt: string; // ISO date and time
  updates: ComplaintUpdate[]; // oldest first
}

// A complaint with the names the screens need.
export interface ComplaintView extends Complaint {
  tenantName: string;
  tenantPhone: string;
  roomName: string;
  flatName: string;
  houseName: string;
}

export interface ComplaintInput {
  tenancyId: string;
  category: ComplaintCategory;
  title: string;
  description: string;
}

// One item in the owner's notification panel.
export interface OwnerNotification {
  id: string;
  kind: "complaint" | "rent";
  title: string;
  detail: string;
  link: string;
}

// One month of one tenant's stay in a room, for the owner's payment history.
export interface RoomPaymentRow {
  id: string;
  month: string; // "2025-03"
  tenancyId: string;
  tenantName: string;
  tenantPhone: string;
  rent: RentRecord | null;
  electricity: Bill | null;
  water: Bill | null;
}

// A rule written by the owner. houseId is null when it applies to every house.
export interface Rule {
  id: string;
  houseId: string | null;
  title: string;
  details: string;
  updatedAt: string; // ISO date and time
}

export interface RuleInput {
  houseId: string | null;
  title: string;
  details: string;
}

export type RuleStatus = "accepted" | "outdated" | "not_accepted";

export interface RuleAcceptance {
  tenantId: string;
  houseId: string;
  acceptedAt: string; // ISO date and time
}

export interface RuleAcceptanceRow {
  tenantId: string;
  tenantName: string;
  tenantPhone: string;
  status: RuleStatus;
  acceptedAt: string | null;
}

export interface MyRulebook {
  houseId: string;
  houseName: string;
  rentDueDay: number;
  rules: Rule[];
  status: RuleStatus;
  acceptedAt: string | null;
}