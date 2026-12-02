// Fake API. When Spring Boot is ready, replace the bodies of these functions
// with fetch calls. Pages and components do not need to change.
import { CATEGORIES, STATUSES, statusLabels } from "../lib/complaints";
import { RENT_DUE_DAY } from "../lib/config";
import { currentMonth, today } from "../lib/format";
import { complaints, flats, houses, members, payments, priceHistory, rooms, ruleAcceptances, rules, tenancies, tenantAccounts } from "./mockData";
import type {
  BillType, Complaint, ComplaintInput, ComplaintStatus, ComplaintView, Flat, FlatOption, FlatSummary, House, HouseSummary,
  Member, MemberInput, MyRoom, NewRoomInput, OwnerNotification, Payment, PriceChange, RentReminder, Room, RoomAssignment,
  RoomOverview, RoomPaymentRow, Session, Tenancy, TenantAccount, TenantListItem, TenantProfileInput,
} from "./types";

const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

const DEMO_EMAIL = "owner@example.com";
const DEMO_PASSWORD = "password123";

// Fake only. A real backend never stores readable passwords, only a hash.
const passwords = new Map<string, string>(tenantAccounts.map((t) => [t.id, "tenant123"]));

const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const houseIdOf = (room: Room) => flats.find((f) => f.id === room.flatId)?.houseId;

const countRooms = (flatIds: string[]) => {
  const list = rooms.filter((r) => flatIds.includes(r.flatId));
  return { roomCount: list.length, rentedCount: list.filter((r) => r.status === "rented").length };
};

const assertAmount = (n: number) => {
  if (!Number.isFinite(n) || n <= 0) throw new Error("Enter an amount greater than zero.");
};

const assertMonth = (month: string) => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("Choose a valid month.");
};

const findRow = (tenancyId: string, month: string) =>
  payments.find((p) => p.tenancyId === tenancyId && p.month === month);

const nextMonth = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`;
};

// Makes sure the current tenant has a rent row for every month from move-in until now,
// using the room's price. A real backend would do this with a job at the start of each month.
const ensureRentRows = (tenancyId: string) => {
  const tenancy = tenancies.find((t) => t.id === tenancyId);
  if (!tenancy || tenancy.endDate !== null) return;
  const room = rooms.find((r) => r.id === tenancy.roomId);
  if (!room) return;

  const last = currentMonth();
  for (let m = tenancy.startDate.slice(0, 7); m <= last; m = nextMonth(m)) {
    const row = findRow(tenancyId, m);
    if (!row) {
      payments.push({ id: `${tenancyId}-${m}`, tenancyId, month: m, rent: { amount: room.monthlyRent, paidAmount: 0 }, electricity: null, water: null });
    } else if (!row.rent) {
      row.rent = { amount: room.monthlyRent, paidAmount: 0 };
    }
  }
};

// Sets a room's price and records it in the price history. Returns false if the price is unchanged.
// Past months keep their rent. The current month follows the new price only if nothing has been paid on it.
const setRoomPrice = (room: Room, amount: number): boolean => {
  if (room.monthlyRent === amount) return false;
  priceHistory.push({ id: newId("p"), roomId: room.id, date: today(), oldPrice: room.monthlyRent, newPrice: amount });
  room.monthlyRent = amount;

  const tenancy = tenancies.find((t) => t.roomId === room.id && t.endDate === null);
  const rent = tenancy ? findRow(tenancy.id, currentMonth())?.rent : null;
  if (rent && rent.paidAmount === 0) rent.amount = amount;
  return true;
};

// Fake only. A real backend generates this, stores only a hash, and returns it once.
const makePassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => chars[b % chars.length]).join("");
};

// The tenant APIs below take tenantId only because this fake has no server.
// A real backend must read the tenant from the login token and never trust an id sent by the browser.
const ownTenancy = (tenantId: string, tenancyId: string) => {
  const t = tenancies.find((y) => y.id === tenancyId && y.tenantId === tenantId);
  if (!t) throw new Error("Not found.");
  return t;
};

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// This fake keeps the tenant's name and card copied in several places, so a profile change must update them all.
// A real database stores each fact once and joins it when needed.
const syncTenantCopies = (t: TenantAccount) => {
  const name = t.fullName ?? "Name not added yet";
  tenancies.filter((y) => y.tenantId === t.id).forEach((y) => {
    y.tenantName = name;
  });
  rooms.forEach((r) => {
    if (r.tenant?.id === t.id) {
      r.tenant.fullName = name;
      r.tenant.citizenshipCardUrl = t.citizenshipCardUrl;
    }
  });
};

const MAX_MEMBERS = 15;

const cleanMember = (input: MemberInput) => {
  const fullName = input.fullName.trim();
  if (!fullName) throw new Error("Enter the member's name.");
  if (input.type !== "family" && input.type !== "friend") throw new Error("Choose family member or friend.");
  const phone = input.phone.replace(/[\s-]/g, "");
  if (phone && !/^\+?\d{7,15}$/.test(phone)) throw new Error("Enter a valid phone number, or leave it empty.");
  if (input.dateOfBirth && (!/^\d{4}-\d{2}-\d{2}$/.test(input.dateOfBirth) || input.dateOfBirth > today())) {
    throw new Error("Enter a valid date of birth, or leave it empty.");
  }
  return {
    fullName,
    type: input.type,
    relationship: input.relationship.trim(),
    phone: phone || null,
    dateOfBirth: input.dateOfBirth || null,
    occupation: input.occupation.trim() || null,
  };
};

// Throws if this tenant already has a member with the same name and type (ignoring the member being edited).
const assertNotDuplicate = (tenantId: string, fullName: string, type: string, ignoreId?: string) => {
  const same = members.some(
    (m) => m.tenantId === tenantId && m.id !== ignoreId && m.type === type && m.fullName.toLowerCase() === fullName.toLowerCase(),
  );
  if (same) throw new Error(`You have already added ${fullName}.`);
};

const STATUS_RANK: Record<ComplaintStatus, number> = { pending: 0, in_progress: 1, completed: 2 };

const complaintView = (c: Complaint): ComplaintView => {
  const tenancy = tenancies.find((y) => y.id === c.tenancyId);
  const room = tenancy ? rooms.find((r) => r.id === tenancy.roomId) : undefined;
  const flat = room ? flats.find((f) => f.id === room.flatId) : undefined;
  const house = flat ? houses.find((h) => h.id === flat.houseId) : undefined;
  const tenant = tenantAccounts.find((t) => t.id === c.tenantId);
  return {
    ...structuredClone(c),
    tenantName: tenant?.fullName ?? "Name not added yet",
    tenantPhone: tenant?.phone ?? "",
    roomName: room?.name ?? "",
    flatName: flat?.name ?? "",
    houseName: house?.name ?? "",
  };
};
// The day rent is due in the house this room belongs to.
const dueDayOf = (room?: Room) => houses.find((h) => h.id === (room ? houseIdOf(room) : undefined))?.rentDueDay ?? DEFAULT_RENT_DUE_DAY;

// Rules that apply to a house: rules for every house first, then rules for this house only.
const rulesFor = (houseId: string) => {
  const list = rules.filter((r) => r.houseId === null || r.houseId === houseId);
  return [...list.filter((r) => r.houseId === null), ...list.filter((r) => r.houseId !== null)];
};

// When the rules of a house last changed, including its rent due day.
const lastRuleChange = (houseId: string) =>
  [houses.find((h) => h.id === houseId)?.rentDueDayUpdatedAt ?? "", ...rulesFor(houseId).map((r) => r.updatedAt)].sort().at(-1) ?? "";

const ruleStatus = (tenantId: string, houseId: string): RuleStatus => {
  const accepted = ruleAcceptances.find((a) => a.tenantId === tenantId && a.houseId === houseId);
  if (!accepted) return "not_accepted";
  return accepted.acceptedAt >= lastRuleChange(houseId) ? "accepted" : "outdated";
};

// The house a tenant lives in now. A tenant rents in one house only.
const tenantHouseId = (tenantId: string) => {
  const stay = tenancies.find((t) => t.tenantId === tenantId && t.endDate === null);
  const room = stay ? rooms.find((r) => r.id === stay.roomId) : undefined;
  return room ? houseIdOf(room) : undefined;
};

const cleanRule = (input: RuleInput, ignoreId?: string) => {
  const title = input.title.trim();
  const details = input.details.trim();
  if (title.length < 3) throw new Error("Enter a short title, at least 3 characters.");
  if (title.length > 100) throw new Error("The title can be up to 100 characters.");
  if (details.length < 5) throw new Error("Explain the rule in at least 5 characters.");
  if (details.length > 1000) throw new Error("The explanation can be up to 1000 characters.");
  if (input.houseId !== null && !houses.some((h) => h.id === input.houseId)) throw new Error("Choose a house.");
  if (rules.some((r) => r.id !== ignoreId && r.houseId === input.houseId && r.title.toLowerCase() === title.toLowerCase())) {
    throw new Error(`There is already a rule called "${title}".`);
  }
  return { houseId: input.houseId, title, details };
};
export const api = {
  // ---- Login ----

  async login(identifier: string, password: string): Promise<Session> {
    await delay();
    if (identifier.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD) {
      return { role: "owner", token: "fake-owner-token", displayName: "Owner", mustChangePassword: false };
    }
    const email = identifier.trim().toLowerCase();
    const phone = identifier.replace(/[\s-]/g, "");
    const tenant = tenantAccounts.find((t) => t.email === email || t.phone === phone);
    if (!tenant || passwords.get(tenant.id) !== password) throw new Error("Phone, email or password is incorrect.");
    if (!tenant.active) throw new Error("This account is inactive. Please contact the owner.");
    return {
      role: "tenant",
      token: `fake-tenant-${tenant.id}`,
      tenantId: tenant.id,
      displayName: tenant.fullName ?? tenant.phone,
      mustChangePassword: tenant.mustChangePassword,
    };
  },

  async changePassword(tenantId: string, current: string, next: string): Promise<void> {
    await delay(400);
    const tenant = tenantAccounts.find((t) => t.id === tenantId);
    if (!tenant) throw new Error("Account not found.");
    if (passwords.get(tenantId) !== current) throw new Error("Your current password is incorrect.");
    if (next.length < 8) throw new Error("The new password must be at least 8 characters.");
    if (next === current) throw new Error("The new password must be different from the current one.");
    passwords.set(tenantId, next);
    tenant.mustChangePassword = false;
  },

  // ---- Houses, flats, rooms (owner) ----

  async getHouses(): Promise<HouseSummary[]> {
    await delay();
    return houses.map((house) => {
      const houseFlats = flats.filter((f) => f.houseId === house.id);
      return { ...house, flatCount: houseFlats.length, ...countRooms(houseFlats.map((f) => f.id)) };
    });
  },

  async getHouse(houseId: string): Promise<House> {
    await delay(200);
    const house = houses.find((h) => h.id === houseId);
    if (!house) throw new Error("House not found.");
    return house;
  },

  async addHouse(name: string, address: string): Promise<House> {
    await delay(300);
    const cleanName = name.trim();
    const cleanAddress = address.trim();
    if (!cleanName) throw new Error("Enter a house name.");
    if (!cleanAddress) throw new Error("Enter the house address.");
    if (houses.some((h) => h.name.toLowerCase() === cleanName.toLowerCase())) {
      throw new Error(`You already have a house named "${cleanName}".`);
    }
    const house: House = { id: newId("h"), name: cleanName, address: cleanAddress, rentDueDay: DEFAULT_RENT_DUE_DAY, rentDueDayUpdatedAt: new Date().toISOString() };    houses.push(house);
    return { ...house };
  },

  async getFlats(houseId: string): Promise<FlatSummary[]> {
    await delay();
    return flats
      .filter((f) => f.houseId === houseId)
      .map((flat) => ({ ...flat, ...countRooms([flat.id]) }));
  },

  // Every flat with its house name, for dropdowns.
  async getFlatOptions(): Promise<FlatOption[]> {
    await delay(200);
    return flats.map((f) => ({ ...f, houseName: houses.find((h) => h.id === f.houseId)?.name ?? "" }));
  },

  async getFlat(flatId: string): Promise<Flat> {
    await delay(200);
    const flat = flats.find((f) => f.id === flatId);
    if (!flat) throw new Error("Flat not found.");
    return flat;
  },

  async addFlat(houseId: string, name: string): Promise<Flat> {
    await delay(300);
    const clean = name.trim();
    if (!clean) throw new Error("Enter a flat name.");
    if (!houses.some((h) => h.id === houseId)) throw new Error("Choose a house.");
    if (flats.some((f) => f.houseId === houseId && f.name.toLowerCase() === clean.toLowerCase())) {
      throw new Error(`This house already has a flat named "${clean}".`);
    }
    const flat: Flat = { id: newId("f"), houseId, name: clean };
    flats.push(flat);
    return { ...flat };
  },

  async getRooms(flatId: string): Promise<Room[]> {
    await delay();
    return rooms.filter((r) => r.flatId === flatId).map((r) => structuredClone(r));
  },

  // Every room with its house and flat name, for the price page and room pickers.
  async getRoomsOverview(): Promise<RoomOverview[]> {
    await delay(300);
    return rooms.map((r) => {
      const flat = flats.find((f) => f.id === r.flatId);
      const house = houses.find((h) => h.id === flat?.houseId);
      return { ...structuredClone(r), flatName: flat?.name ?? "", houseId: house?.id ?? "", houseName: house?.name ?? "" };
    });
  },

  // A real backend receives this as multipart/form-data and stores the photos itself.
  // Here the browser keeps the files in memory, so they disappear when the page is refreshed.
  async addRoom(input: NewRoomInput): Promise<Room> {
    await delay(500);
    const name = input.name.trim();
    if (!name) throw new Error("Enter a room name.");
    assertAmount(input.monthlyRent);
    if (!flats.some((f) => f.id === input.flatId)) throw new Error("Choose a flat.");
    if (rooms.some((r) => r.flatId === input.flatId && r.name.toLowerCase() === name.toLowerCase())) {
      throw new Error(`This flat already has a room named "${name}".`);
    }
    const room: Room = {
      id: newId("r"),
      flatId: input.flatId,
      name,
      description: input.description.trim(),
      monthlyRent: input.monthlyRent,
      status: "vacant",
      photos: input.photos.map((file) => URL.createObjectURL(file)),
      tenant: null,
    };
    rooms.push(room);
    priceHistory.push({ id: newId("p"), roomId: room.id, date: today(), oldPrice: null, newPrice: room.monthlyRent });
    return structuredClone(room);
  },

  async updateRoomPrice(roomId: string, amount: number): Promise<void> {
    await delay(250);
    assertAmount(amount);
    const room = rooms.find((r) => r.id === roomId);
    if (!room) throw new Error("Room not found.");
    if (!setRoomPrice(room, amount)) throw new Error(`The price is already Rs. ${amount.toLocaleString()}.`);
  },

  // All or nothing: if any room is missing, no price changes.
  async updateRoomPrices(roomIds: string[], amount: number): Promise<{ changed: number; unchanged: number }> {
    await delay(300);
    assertAmount(amount);
    const ids = [...new Set(roomIds)];
    if (ids.length === 0) throw new Error("Select at least one room.");
    const targets = rooms.filter((r) => ids.includes(r.id));
    if (targets.length !== ids.length) throw new Error("Some selected rooms no longer exist. Reload and try again.");
    const changed = targets.filter((room) => setRoomPrice(room, amount)).length;
    return { changed, unchanged: targets.length - changed };
  },

  // Every price change of a room, newest first. Owner only.
  async getPriceHistory(roomId: string): Promise<PriceChange[]> {
    await delay(250);
    return priceHistory
      .filter((p) => p.roomId === roomId)
      .map((p, i) => ({ p, i }))
      .sort((a, b) => b.p.date.localeCompare(a.p.date) || b.i - a.i)
      .map(({ p }) => ({ ...p }));
  },

  // ---- Tenants (owner) ----

  async getTenants(): Promise<TenantListItem[]> {
    await delay();
    return tenantAccounts.map((t) => {
      const roomRefs = tenancies
        .filter((y) => y.tenantId === t.id && y.endDate === null)
        .flatMap((y) => {
          const room = rooms.find((r) => r.id === y.roomId);
          const flat = room ? flats.find((f) => f.id === room.flatId) : undefined;
          const house = flat ? houses.find((h) => h.id === flat.houseId) : undefined;
          return room && flat && house
            ? [{ id: room.id, houseId: house.id, name: room.name, flatName: flat.name, houseName: house.name }]
            : [];
        });
      return { ...t, rooms: roomRefs };
    });
  },

  async createTenant(input: { phone: string; email: string; fullName: string; citizenshipCard: File | null }): Promise<{ tenant: TenantAccount; defaultPassword: string }> {
    await delay(500);
    const phone = input.phone.replace(/[\s-]/g, "");
    const email = input.email.trim().toLowerCase();
    if (!/^\+?\d{7,15}$/.test(phone)) throw new Error("Enter a valid phone number using digits only.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
    if (tenantAccounts.some((t) => t.phone === phone)) throw new Error("A tenant with this phone number already exists.");
    if (tenantAccounts.some((t) => t.email === email)) throw new Error("A tenant with this email already exists.");

    const tenant: TenantAccount = {
      id: newId("t"),
      phone,
      email,
      fullName: input.fullName.trim() || null,
      citizenshipCardUrl: input.citizenshipCard ? URL.createObjectURL(input.citizenshipCard) : null,
      active: true,
      mustChangePassword: true,
    };
    tenantAccounts.push(tenant);
    const defaultPassword = makePassword();
    passwords.set(tenant.id, defaultPassword);
    return { tenant: { ...tenant }, defaultPassword };
  },

  async setTenantActive(tenantId: string, active: boolean): Promise<void> {
    await delay(200);
    const tenant = tenantAccounts.find((t) => t.id === tenantId);
    if (!tenant) throw new Error("Tenant not found.");
    tenant.active = active;
  },

  // Gives one tenant one or more vacant rooms, all in one house. All or nothing: if anything is not valid, nothing is assigned.
  async assignRooms(tenantId: string, startDate: string, items: RoomAssignment[]): Promise<number> {
    await delay(400);
    const tenant = tenantAccounts.find((t) => t.id === tenantId);
    if (!tenant) throw new Error("Choose a tenant.");
    if (!tenant.active) throw new Error("Activate this account before assigning rooms.");
    if (items.length === 0) throw new Error("Select at least one room.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) throw new Error("Choose a move-in date.");

    const seen = new Set<string>();
    const targets = items.map((item) => {
      if (seen.has(item.roomId)) throw new Error("A room was selected twice.");
      seen.add(item.roomId);
      const room = rooms.find((r) => r.id === item.roomId);
      if (!room) throw new Error("A selected room no longer exists. Reload and try again.");
      if (room.status === "rented") throw new Error(`${room.name} is already rented. Reload and try again.`);
      if (!Number.isFinite(item.advancePaid) || item.advancePaid < 0) throw new Error(`Advance for ${room.name} cannot be negative.`);
      return { room, advancePaid: item.advancePaid };
    });

    // A tenant can rent rooms in only one house: the one they already live in, or the one chosen now.
    const houseIds = new Set<string | undefined>(
      tenancies
        .filter((y) => y.tenantId === tenant.id && y.endDate === null)
        .map((y) => {
          const r = rooms.find((room) => room.id === y.roomId);
          return r ? houseIdOf(r) : undefined;
        }),
    );
    targets.forEach(({ room }) => houseIds.add(houseIdOf(room)));
    if (houseIds.size > 1) throw new Error("A tenant can rent rooms in only one house. Choose rooms from the same house.");

    const name = tenant.fullName ?? "Name not added yet";
    targets.forEach(({ room, advancePaid }) => {
      tenancies.push({ id: newId("y"), roomId: room.id, tenantId: tenant.id, tenantName: name, phone: tenant.phone, email: tenant.email, startDate, endDate: null });
      room.status = "rented";
      room.tenant = { id: tenant.id, fullName: name, phone: tenant.phone, email: tenant.email, moveInDate: startDate, advancePaid, citizenshipCardUrl: tenant.citizenshipCardUrl };
    });
    return targets.length;
  },

  // ---- Tenancies and payments (owner) ----

  // All stays in a room, newest first. The current tenant has endDate = null.
  async getTenancies(roomId: string): Promise<Tenancy[]> {
    await delay(300);
    return tenancies
      .filter((t) => t.roomId === roomId)
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  },

  // Monthly rows for one tenancy, newest first. Returns copies so the UI never edits the fake database directly.
  async getPayments(tenancyId: string): Promise<Payment[]> {
    await delay(300);
    ensureRentRows(tenancyId);
    return payments
      .filter((p) => p.tenancyId === tenancyId)
      .sort((a, b) => b.month.localeCompare(a.month))
      .map((p) => structuredClone(p));
  },

  async addBill(tenancyId: string, month: string, type: BillType, amount: number, paid: boolean): Promise<void> {
    await delay(250);
    assertAmount(amount);
    assertMonth(month);
    const existing = findRow(tenancyId, month);
    if (existing?.[type]) {
      throw new Error("This bill is already added for this month. Click its amount in the table to update it.");
    }
    const row: Payment = existing ?? { id: `${tenancyId}-${month}`, tenancyId, month, rent: null, electricity: null, water: null };
    row[type] = { amount, paid };
    if (!existing) payments.push(row);
  },

  async updateBill(paymentId: string, type: BillType, changes: { amount?: number; paid?: boolean }): Promise<void> {
    await delay(250);
    const bill = payments.find((p) => p.id === paymentId)?.[type];
    if (!bill) throw new Error("Bill not found.");
    if (changes.amount !== undefined) {
      assertAmount(changes.amount);
      bill.amount = changes.amount;
    }
    if (changes.paid !== undefined) bill.paid = changes.paid;
  },

  // Adds money received from the tenant against a month's rent. Can be called many times.
  async recordRentPayment(tenancyId: string, month: string, amount: number): Promise<void> {
    await delay(250);
    assertAmount(amount);
    const rent = findRow(tenancyId, month)?.rent;
    if (!rent) throw new Error("No rent is set for this month.");
    const pending = rent.amount - rent.paidAmount;
    if (amount > pending) throw new Error(`Only Rs. ${pending.toLocaleString()} is pending for this month.`);
    rent.paidAmount += amount;
  },

  // ---- Tenant portal (read only) ----

  // The rooms this tenant lives in now. No information about earlier tenants.
  async getMyRooms(tenantId: string): Promise<MyRoom[]> {
    await delay(300);
    return tenancies
      .filter((y) => y.tenantId === tenantId && y.endDate === null)
      .flatMap((y) => {
        const room = rooms.find((r) => r.id === y.roomId);
        const flat = room ? flats.find((f) => f.id === room.flatId) : undefined;
        const house = flat ? houses.find((h) => h.id === flat.houseId) : undefined;
        if (!room || !flat || !house) return [];
        return [{
          tenancyId: y.id,
          roomId: room.id,
          roomName: room.name,
          flatName: flat.name,
          houseName: house.name,
          houseAddress: house.address,
          description: room.description,
          photos: [...room.photos],
          monthlyRent: room.monthlyRent,
          startDate: y.startDate,
          advancePaid: room.tenant?.advancePaid ?? 0,
        }];
      });
  },

  // Price changes from this tenant's move-in date only, newest first.
  // The last row is the price in effect on the move-in day. Older prices are never sent.
  async getMyPriceHistory(tenantId: string, tenancyId: string): Promise<PriceChange[]> {
    await delay(250);
    const tenancy = ownTenancy(tenantId, tenancyId);
    const all = priceHistory
      .filter((p) => p.roomId === tenancy.roomId)
      .sort((a, b) => a.date.localeCompare(b.date));
    const atStart = all.filter((p) => p.date <= tenancy.startDate).at(-1);
    const after = all.filter((p) => p.date > tenancy.startDate).reverse();
    const first: PriceChange[] = atStart
      ? [{ id: `start-${tenancy.id}`, roomId: tenancy.roomId, date: tenancy.startDate, oldPrice: null, newPrice: atStart.newPrice }]
      : [];
    return [...after.map((p) => ({ ...p })), ...first];
  },

  async getMyPayments(tenantId: string, tenancyId: string): Promise<Payment[]> {
    await delay(300);
    ownTenancy(tenantId, tenancyId);
    ensureRentRows(tenancyId);
    return payments
      .filter((p) => p.tenancyId === tenancyId)
      .sort((a, b) => b.month.localeCompare(a.month))
      .map((p) => structuredClone(p));
  },

  // Rent that is unpaid or partly paid, for this month and earlier. Overdue first, then oldest month first.
  async getMyReminders(tenantId: string): Promise<RentReminder[]> {
    await delay(250);
    const now = today();
    const thisMonth = currentMonth();
    const list: RentReminder[] = [];

    for (const y of tenancies.filter((t) => t.tenantId === tenantId && t.endDate === null)) {
      ensureRentRows(y.id);
      const room = rooms.find((r) => r.id === y.roomId);
      const houseId = room ? houseIdOf(room) : undefined;
      const houseName = houses.find((h) => h.id === houseId)?.name ?? "";
      const dueDay = dueDayOf(room);

      for (const p of payments) {
        if (p.tenancyId !== y.id || p.month > thisMonth || !p.rent) continue;
        const pending = p.rent.amount - p.rent.paidAmount;
        if (pending <= 0) continue;
        // If someone moves in after the usual due day, rent is due on the move-in day.
        const usual = `${p.month}-${String(dueDay).padStart(2, "0")}`;
        const dueDate = usual < y.startDate ? y.startDate : usual;
        list.push({ id: p.id, tenancyId: y.id, level: now > dueDate ? "overdue" : "due", month: p.month, dueDate, pending, roomName: room?.name ?? "", houseName });      }
    }

    return list.sort((a, b) => (a.level === b.level ? a.month.localeCompare(b.month) : a.level === "overdue" ? -1 : 1));
  },

    async getMyProfile(tenantId: string): Promise<TenantAccount> {
    await delay(250);
    const tenant = tenantAccounts.find((t) => t.id === tenantId);
    if (!tenant) throw new Error("Account not found.");
    return { ...tenant };
  },

  // Phone, email and the active flag are not editable here. Only the owner changes those.
  async updateMyProfile(tenantId: string, input: TenantProfileInput): Promise<TenantAccount> {
    await delay(500);
    const tenant = tenantAccounts.find((t) => t.id === tenantId);
    if (!tenant) throw new Error("Account not found.");

    const fullName = input.fullName.trim();
    if (!fullName) throw new Error("Enter your full name.");
    if (input.dateOfBirth && (!/^\d{4}-\d{2}-\d{2}$/.test(input.dateOfBirth) || input.dateOfBirth > today())) {
      throw new Error("Enter a valid date of birth.");
    }
    const emergencyPhone = input.emergencyPhone.replace(/[\s-]/g, "");
    if (emergencyPhone && !/^\+?\d{7,15}$/.test(emergencyPhone)) throw new Error("Enter a valid emergency contact phone number.");
    const card = input.newCitizenshipCard;
    if (card && !IMAGE_TYPES.includes(card.type)) throw new Error("The citizenship card must be a JPG, PNG or WebP photo.");
    if (card && card.size > 5 * 1024 * 1024) throw new Error("The citizenship card photo must be smaller than 5 MB.");

    tenant.fullName = fullName;
    tenant.dateOfBirth = input.dateOfBirth || null;
    tenant.address = input.address.trim() || null;
    tenant.occupation = input.occupation.trim() || null;
    tenant.emergencyName = input.emergencyName.trim() || null;
    tenant.emergencyPhone = emergencyPhone || null;
    tenant.citizenshipNumber = input.citizenshipNumber.trim() || null;
    if (card) {
      if (tenant.citizenshipCardUrl?.startsWith("blob:")) URL.revokeObjectURL(tenant.citizenshipCardUrl);
      tenant.citizenshipCardUrl = URL.createObjectURL(card);
    }
    syncTenantCopies(tenant);
    return { ...tenant };
  },

    // ---- Members (tenant) ----

  async getMyMembers(tenantId: string): Promise<Member[]> {
    await delay(250);
    return members.filter((m) => m.tenantId === tenantId).map((m) => ({ ...m }));
  },

  async addMember(tenantId: string, input: MemberInput): Promise<Member> {
    await delay(350);
    const clean = cleanMember(input);
    if (members.filter((m) => m.tenantId === tenantId).length >= MAX_MEMBERS) {
      throw new Error(`You can add up to ${MAX_MEMBERS} members. Remove one first.`);
    }
    assertNotDuplicate(tenantId, clean.fullName, clean.type);
    const member: Member = { id: newId("m"), tenantId, ...clean };
    members.push(member);
    return { ...member };
  },

  async updateMember(tenantId: string, memberId: string, input: MemberInput): Promise<Member> {
    await delay(350);
    const member = members.find((m) => m.id === memberId && m.tenantId === tenantId);
    if (!member) throw new Error("This member no longer exists.");
    const clean = cleanMember(input);
    assertNotDuplicate(tenantId, clean.fullName, clean.type, memberId);
    Object.assign(member, clean);
    return { ...member };
  },

  async removeMember(tenantId: string, memberId: string): Promise<void> {
    await delay(300);
    const index = members.findIndex((m) => m.id === memberId && m.tenantId === tenantId);
    if (index === -1) throw new Error("This member was already removed.");
    members.splice(index, 1);
  },
    // ---- Complaints ----

  // The tenant's own complaints, newest first.
  async getMyComplaints(tenantId: string): Promise<ComplaintView[]> {
    await delay(300);
    return complaints
      .filter((c) => c.tenantId === tenantId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(complaintView);
  },

  async addComplaint(tenantId: string, input: ComplaintInput): Promise<ComplaintView> {
    await delay(400);
    const tenancy = ownTenancy(tenantId, input.tenancyId);
    if (tenancy.endDate !== null) throw new Error("You no longer rent this room.");
    const title = input.title.trim();
    const description = input.description.trim();
    if (!CATEGORIES.includes(input.category)) throw new Error("Choose a category.");
    if (title.length < 3) throw new Error("Enter a short title, at least 3 characters.");
    if (title.length > 100) throw new Error("The title can be up to 100 characters.");
    if (description.length < 10) throw new Error("Describe the problem in at least 10 characters.");
    if (description.length > 1000) throw new Error("The description can be up to 1000 characters.");

    const complaint: Complaint = {
      id: newId("c"),
      tenantId,
      tenancyId: tenancy.id,
      category: input.category,
      title,
      description,
      status: "pending",
      createdAt: new Date().toISOString(),
      updates: [],
    };
    complaints.unshift(complaint);
    return complaintView(complaint);
  },

  // Owner: every complaint. Unresolved ones come first, newest first within each status.
  async getAllComplaints(): Promise<ComplaintView[]> {
    await delay(300);
    return [...complaints]
      .sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || b.createdAt.localeCompare(a.createdAt))
      .map(complaintView);
  },

  // Owner: changes the status. The optional note is shown to the tenant in the progress timeline.
  async updateComplaintStatus(complaintId: string, status: ComplaintStatus, note: string): Promise<void> {
    await delay(300);
    if (!STATUSES.includes(status)) throw new Error("Choose a status.");
    const complaint = complaints.find((c) => c.id === complaintId);
    if (!complaint) throw new Error("This complaint no longer exists.");
    if (complaint.status === status) throw new Error(`This complaint is already ${statusLabels[status].toLowerCase()}.`);
    const cleanNote = note.trim();
    if (cleanNote.length > 300) throw new Error("The note can be up to 300 characters.");
    complaint.updates.push({ id: newId("u"), status, note: cleanNote || null, date: new Date().toISOString() });
    complaint.status = status;
  },  // Owner: things that need attention. New complaints first (newest first), then tenants with overdue rent.
  async getOwnerNotifications(): Promise<OwnerNotification[]> {
    await delay(250);
    const items: OwnerNotification[] = [];

    [...complaints]
      .filter((c) => c.status === "pending")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .forEach((c) => {
        const v = complaintView(c);
        items.push({
          id: `complaint-${c.id}`,
          kind: "complaint",
          title: `New complaint: ${v.title}`,
          detail: `${v.tenantName}, ${v.flatName}, ${v.roomName}`,
          link: "/complaints",
        });
      });

    const now = today();
    const thisMonth = currentMonth();
    for (const y of tenancies.filter((t) => t.endDate === null)) {
      ensureRentRows(y.id);
      const dueDay = dueDayOf(rooms.find((r) => r.id === y.roomId));
      let unpaid = 0;
      let months = 0;
      for (const p of payments) {
        if (p.tenancyId !== y.id || !p.rent || p.month > thisMonth) continue;
        const pending = p.rent.amount - p.rent.paidAmount;
        if (pending <= 0) continue;
        const usual = `${p.month}-${String(RENT_DUE_DAY).padStart(2, "0")}`;
        const dueDate = usual < y.startDate ? y.startDate : usual;
        if (now > dueDate) {
          unpaid += pending;
          months += 1;
        }
      }
      if (months === 0) continue;

      const room = rooms.find((r) => r.id === y.roomId);
      const flat = room ? flats.find((f) => f.id === room.flatId) : undefined;
      if (!room || !flat) continue;
      items.push({
        id: `rent-${y.id}`,
        kind: "rent",
        title: `Overdue rent: ${y.tenantName}`,
        detail: `${flat.name}, ${room.name}: Rs. ${unpaid.toLocaleString()} unpaid for ${months} ${months === 1 ? "month" : "months"}`,
        link: `/houses/${flat.houseId}/flats/${flat.id}`,
      });
    }
    return items;
  },
    // Owner: every monthly row for a room, from all tenants who ever rented it, newest month first.
  // Months when nobody rented the room have no row, so they never appear.
  async getRoomPaymentHistory(roomId: string): Promise<RoomPaymentRow[]> {
    await delay(300);
    const stays = tenancies.filter((y) => y.roomId === roomId);
    stays.forEach((y) => ensureRentRows(y.id));
    return payments
      .flatMap((p) => {
        const stay = stays.find((y) => y.id === p.tenancyId);
        return stay
          ? [{
              id: p.id,
              month: p.month,
              tenancyId: p.tenancyId,
              tenantName: stay.tenantName,
              tenantPhone: stay.phone,
              rent: structuredClone(p.rent),
              electricity: structuredClone(p.electricity),
              water: structuredClone(p.water),
            }]
          : [];
      })
      .sort((a, b) => b.month.localeCompare(a.month) || a.tenantName.localeCompare(b.tenantName));
  },
    // ---- Rule book ----

  // Owner: the rules that apply to a house, in the order tenants see them.
  async getRules(houseId: string): Promise<Rule[]> {
    await delay(250);
    return rulesFor(houseId).map((r) => ({ ...r }));
  },

  async addRule(input: RuleInput): Promise<Rule> {
    await delay(300);
    const rule: Rule = { id: newId("rl"), ...cleanRule(input), updatedAt: new Date().toISOString() };
    rules.push(rule);
    return { ...rule };
  },

  async updateRule(ruleId: string, input: RuleInput): Promise<Rule> {
    await delay(300);
    const rule = rules.find((r) => r.id === ruleId);
    if (!rule) throw new Error("This rule no longer exists.");
    Object.assign(rule, cleanRule(input, ruleId), { updatedAt: new Date().toISOString() });
    return { ...rule };
  },

  async deleteRule(ruleId: string): Promise<void> {
    await delay(250);
    const index = rules.findIndex((r) => r.id === ruleId);
    if (index === -1) throw new Error("This rule was already removed.");
    rules.splice(index, 1);
  },

  // Owner: the day of the month rent is due in a house. Changing it asks tenants to accept the rules again.
  async updateRentDueDay(houseId: string, day: number): Promise<void> {
    await delay(250);
    const house = houses.find((h) => h.id === houseId);
    if (!house) throw new Error("House not found.");
    if (!Number.isInteger(day) || day < 1 || day > 28) throw new Error("Choose a day from 1 to 28, so it exists in every month.");
    if (house.rentDueDay === day) return;
    house.rentDueDay = day;
    house.rentDueDayUpdatedAt = new Date().toISOString();
  },

  // Owner: who has accepted the rules, for the tenants who live in a house now.
  async getRuleAcceptances(houseId: string): Promise<RuleAcceptanceRow[]> {
    await delay(250);
    const seen = new Set<string>();
    const result: RuleAcceptanceRow[] = [];
    for (const stay of tenancies.filter((t) => t.endDate === null)) {
      const room = rooms.find((r) => r.id === stay.roomId);
      if (!room || houseIdOf(room) !== houseId || seen.has(stay.tenantId)) continue;
      seen.add(stay.tenantId);
      const accepted = ruleAcceptances.find((a) => a.tenantId === stay.tenantId && a.houseId === houseId);
      result.push({
        tenantId: stay.tenantId,
        tenantName: stay.tenantName,
        tenantPhone: stay.phone,
        status: ruleStatus(stay.tenantId, houseId),
        acceptedAt: accepted?.acceptedAt ?? null,
      });
    }
    return result.sort((a, b) => a.tenantName.localeCompare(b.tenantName));
  },

  // Tenant: the rule book of the house they live in. null when they have no room yet.
  async getMyRulebook(tenantId: string): Promise<MyRulebook | null> {
    await delay(250);
    const house = houses.find((h) => h.id === tenantHouseId(tenantId));
    if (!house) return null;
    const accepted = ruleAcceptances.find((a) => a.tenantId === tenantId && a.houseId === house.id);
    return {
      houseId: house.id,
      houseName: house.name,
      rentDueDay: house.rentDueDay,
      rules: rulesFor(house.id).map((r) => ({ ...r })),
      status: ruleStatus(tenantId, house.id),
      acceptedAt: accepted?.acceptedAt ?? null,
    };
  },

  // Tenant: only the status, for the badge in the menu. null when they have no room yet.
  async getMyRulesStatus(tenantId: string): Promise<RuleStatus | null> {
    await delay(150);
    const houseId = tenantHouseId(tenantId);
    return houseId ? ruleStatus(tenantId, houseId) : null;
  },

  async acceptMyRules(tenantId: string): Promise<void> {
    await delay(300);
    const houseId = tenantHouseId(tenantId);
    if (!houseId) throw new Error("You have no room yet, so there are no rules to accept.");
    const index = ruleAcceptances.findIndex((a) => a.tenantId === tenantId && a.houseId === houseId);
    if (index !== -1) ruleAcceptances.splice(index, 1);
    ruleAcceptances.push({ tenantId, houseId, acceptedAt: new Date().toISOString() });
  },
};