import type { Complaint, Flat, House, Member, Payment, PriceChange, Room, Rule, RuleAcceptance, Tenancy, TenantAccount } from "./types";
// Stable number from a seed, used to pick a colour per image.
const lockOf = (seed: string) => [...seed].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 10000, 7);

const colors = ["#0f766e", "#b45309", "#4338ca", "#be123c", "#475569", "#15803d"];

// Builds an image locally (no internet needed), returned as a data URL.
const makeImage = (label: string, seed: string, w: number, h: number) => {
  const color = colors[lockOf(seed) % colors.length];
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<rect width="100%" height="100%" fill="${color}"/>` +
    `<text x="50%" y="50%" fill="white" font-family="sans-serif" font-size="${Math.round(w / 16)}" ` +
    `text-anchor="middle" dominant-baseline="middle">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const photo = (seed: string) => makeImage(`Room photo ${seed}`, seed, 900, 600);
const idCard = (seed: string) => makeImage("Citizenship card", seed, 600, 380);
export const houses: House[] = [
  { id: "h1", name: "Green View House", address: "Baneshwor, Kathmandu", rentDueDay: 5, rentDueDayUpdatedAt: "2026-01-01T00:00:00.000Z" },
  { id: "h2", name: "Lake Side House", address: "Lakeside, Pokhara", rentDueDay: 5, rentDueDayUpdatedAt: "2026-01-01T00:00:00.000Z" },
];

export const flats: Flat[] = [
  { id: "f1", houseId: "h1", name: "Flat 1" },
  { id: "f2", houseId: "h1", name: "Flat 2" },
  { id: "f3", houseId: "h1", name: "Flat 3" },
  { id: "f4", houseId: "h2", name: "Flat 1" },
  { id: "f5", houseId: "h2", name: "Flat 2" },
];

export const rooms: Room[] = [
  {
    id: "r1", flatId: "f1", name: "Room 101", monthlyRent: 12000, status: "rented",
    photos: [photo("101a"), photo("101b"), photo("101c")],
    tenant: { id: "t1", fullName: "Ram Sharma", phone: "9841000001", email: "ram.sharma@gmail.com", moveInDate: "2026-03-01", advancePaid: 24000, citizenshipCardUrl: idCard("card-ram") },
  },
  { id: "r2", flatId: "f1", name: "Room 102", monthlyRent: 11000, status: "vacant", photos: [photo("102a"), photo("102b")], tenant: null },
  {
    id: "r3", flatId: "f2", name: "Room 201", monthlyRent: 13500, status: "rented",
    photos: [photo("201a"), photo("201b"), photo("201c"), photo("201d")],
    tenant: { id: "t2", fullName: "Sita Thapa", phone: "9841000002", email: "sita.thapa@gmail.com", moveInDate: "2026-06-15", advancePaid: 0, citizenshipCardUrl: idCard("card-sita") },
  },
    {
    id: "r4", flatId: "f2", name: "Room 202", monthlyRent: 13000, status: "rented",
    photos: [photo("202a"), photo("202b")],
    tenant: { id: "t1", fullName: "Ram Sharma", phone: "9841000001", email: "ram.sharma@gmail.com", moveInDate: "2026-08-01", advancePaid: 0, citizenshipCardUrl: idCard("card-ram") },
  },
  { id: "r5", flatId: "f3", name: "Room 301", monthlyRent: 15000, status: "vacant", photos: [], tenant: null },
  { id: "r6", flatId: "f4", name: "Ground Floor Room", monthlyRent: 9000, status: "vacant", photos: [photo("gfa")], tenant: null },
  {
    id: "r7", flatId: "f5", name: "Upper Room", monthlyRent: 10000, status: "rented",
    photos: [photo("upa"), photo("upb")],
    tenant: { id: "t3", fullName: "Hari Gurung", phone: "9841000003", email: "hari.gurung@gmail.com", moveInDate: "2026-09-10", advancePaid: 10000, citizenshipCardUrl: idCard("card-hari") },
  },
];

export const tenancies: Tenancy[] = [
  { id: "y1", roomId: "r1", tenantId: "t4", tenantName: "Bikash Rai", phone: "9841000011", email: "bikash.rai@gmail.com", startDate: "2025-09-01", endDate: "2026-02-15" },
  { id: "y2", roomId: "r1", tenantId: "t1", tenantName: "Ram Sharma", phone: "9841000001", email: "ram.sharma@gmail.com", startDate: "2026-03-01", endDate: null },
  { id: "y3", roomId: "r3", tenantId: "t5", tenantName: "Anita KC", phone: "9841000012", email: "anita.kc@gmail.com", startDate: "2025-12-01", endDate: "2026-06-01" },
  { id: "y4", roomId: "r3", tenantId: "t2", tenantName: "Sita Thapa", phone: "9841000002", email: "sita.thapa@gmail.com", startDate: "2026-06-15", endDate: null },
  { id: "y5", roomId: "r2", tenantId: "t6", tenantName: "Prakash Karki", phone: "9841000013", email: "prakash.karki@gmail.com", startDate: "2025-02-01", endDate: "2025-08-31" },
  { id: "y6", roomId: "r2", tenantId: "t7", tenantName: "Maya Tamang", phone: "9841000014", email: "maya.tamang@gmail.com", startDate: "2025-09-10", endDate: "2026-01-20" },
  { id: "y7", roomId: "r7", tenantId: "t3", tenantName: "Hari Gurung", phone: "9841000003", email: "hari.gurung@gmail.com", startDate: "2026-09-10", endDate: null },
  { id: "y8", roomId: "r4", tenantId: "t1", tenantName: "Ram Sharma", phone: "9841000001", email: "ram.sharma@gmail.com", startDate: "2026-08-01", endDate: null },
  { id: "y9", roomId: "r1", tenantId: "t8", tenantName: "Kiran Adhikari", phone: "9841000015", email: "kiran.adhikari@gmail.com", startDate: "2024-01-01", endDate: "2025-03-31" },
];

// type Paid = boolean | [rent: boolean, electricity: boolean, water: boolean];
type Row = [
  month: string,
  electricity: number | null,
  water: number | null,
  rentPaid: boolean | number,
  utilitiesPaid?: boolean | [electricity: boolean, water: boolean],
];

const pays = (tenancyId: string, rent: number, rows: Row[]): Payment[] =>
  rows.map(([month, electricity, water, rentPaid, utilitiesPaid = true]) => {
    const [electricityPaid, waterPaid] = Array.isArray(utilitiesPaid) ? utilitiesPaid : [utilitiesPaid, utilitiesPaid];
    return {
      id: `${tenancyId}-${month}`,
      tenancyId,
      month,
      rent: { amount: rent, paidAmount: typeof rentPaid === "number" ? rentPaid : rentPaid ? rent : 0 },
      electricity: electricity === null ? null : { amount: electricity, paid: electricityPaid },
      water: water === null ? null : { amount: water, paid: waterPaid },
    };
  });

export const payments: Payment[] = [
  ...pays("y1", 11500, [["2025-09", 700, 250, true], ["2025-10", 650, 250, true], ["2025-11", 900, 300, true], ["2025-12", 1100, 300, true], ["2026-01", 1200, 300, true], ["2026-02", 800, 250, true]]),
  ...pays("y2", 12000, [["2026-03", 750, 250, true], ["2026-04", 700, 250, true], ["2026-05", 800, 300, true], ["2026-06", 950, 300, true], ["2026-07", 1000, 350, true], ["2026-08", 1050, 350, true], ["2026-09", 900, 300, true], ["2026-10", 850, 300, true], ["2026-11", 780, null, 6000, false]]),
  ...pays("y3", 13000, [["2025-12", 1000, 300, true], ["2026-01", 1150, 300, true], ["2026-02", 900, 300, true], ["2026-03", 800, 300, true], ["2026-04", 750, 300, true], ["2026-05", 850, 300, true]]),
  ...pays("y4", 13500, [["2026-06", 600, 200, true], ["2026-07", 900, 300, true], ["2026-08", 950, 300, true], ["2026-09", 880, 300, true], ["2026-10", 820, 300, true, [true, false]]]),
  ...pays("y7", 10000, [["2026-09", 500, 200, true], ["2026-10", 640, 250, true]]),
  ...pays("y8", 12500, [["2026-08", 600, 200, true], ["2026-09", 650, 250, true]]),
  ...pays("y8", 13000, [["2026-10", 700, 250, true]]),
  ...pays("y9", 10800, [["2024-01", 600, 250, true], ["2024-02", 550, 250, true], ["2024-03", 520, 250, true], ["2024-04", 480, 250, true], ["2024-05", 700, 300, true], ["2024-06", 820, 300, true], ["2024-07", 900, 350, true], ["2024-08", 950, 350, true], ["2024-09", 800, 300, true], ["2024-10", 650, 280, true], ["2024-11", 700, 300, 8000, [true, false]], ["2024-12", 1000, 300, true], ["2025-01", 1150, 300, true], ["2025-02", 900, 280, true], ["2025-03", 700, 250, true]]),
];

export const tenantAccounts: TenantAccount[] = [
  { id: "t1", phone: "9841000001", email: "ram.sharma@gmail.com", fullName: "Ram Sharma", citizenshipCardUrl: idCard("card-ram"), active: true, mustChangePassword: false },
  { id: "t2", phone: "9841000002", email: "sita.thapa@gmail.com", fullName: "Sita Thapa", citizenshipCardUrl: idCard("card-sita"), active: true, mustChangePassword: false },
  { id: "t3", phone: "9841000003", email: "hari.gurung@gmail.com", fullName: "Hari Gurung", citizenshipCardUrl: idCard("card-hari"), active: true, mustChangePassword: false },
  { id: "t4", phone: "9841000011", email: "bikash.rai@gmail.com", fullName: "Bikash Rai", citizenshipCardUrl: idCard("card-bikash"), active: false, mustChangePassword: false },
  { id: "t5", phone: "9841000012", email: "anita.kc@gmail.com", fullName: "Anita KC", citizenshipCardUrl: idCard("card-anita"), active: false, mustChangePassword: false },
  { id: "t6", phone: "9841000013", email: "prakash.karki@gmail.com", fullName: "Prakash Karki", citizenshipCardUrl: idCard("card-prakash"), active: false, mustChangePassword: false },
  { id: "t7", phone: "9841000014", email: "maya.tamang@gmail.com", fullName: "Maya Tamang", citizenshipCardUrl: idCard("card-maya"), active: false, mustChangePassword: false },
  { id: "t8", phone: "9841000015", email: "kiran.adhikari@gmail.com", fullName: "Kiran Adhikari", citizenshipCardUrl: idCard("card-kiran"), active: false, mustChangePassword: false },
];

const ph = (id: string, roomId: string, date: string, oldPrice: number | null, newPrice: number): PriceChange => ({ id, roomId, date, oldPrice, newPrice });

export const priceHistory: PriceChange[] = [
  ph("p1", "r1", "2025-09-01", null, 11500),
  ph("p2", "r1", "2026-03-01", 11500, 12000),
  ph("p3", "r2", "2025-02-01", null, 10000),
  ph("p4", "r2", "2025-09-01", 10000, 10500),
  ph("p5", "r2", "2026-01-01", 10500, 11000),
  ph("p6", "r3", "2025-12-01", null, 13000),
  ph("p7", "r3", "2026-06-01", 13000, 13500),
  ph("p8", "r4", "2026-01-01", null, 12500),
  ph("p9", "r5", "2026-01-01", null, 15000),
  ph("p10", "r6", "2025-06-01", null, 9000),
  ph("p11", "r7", "2025-06-01", null, 10000),
  ph("p12", "r4", "2026-10-01", 12500, 13000),
  ph("p1", "r1", "2024-01-01", null, 10800),
  ph("p13", "r1", "2025-09-01", 10800, 11500),
];

export const members: Member[] = [
  { id: "m1", tenantId: "t1", fullName: "Gita Sharma", type: "family", relationship: "Wife", phone: "9841000101", dateOfBirth: "1995-04-12", occupation: "Teacher" },
  { id: "m2", tenantId: "t1", fullName: "Aarav Sharma", type: "family", relationship: "Son", phone: null, dateOfBirth: "2020-08-03", occupation: null },
  { id: "m3", tenantId: "t1", fullName: "Suman Basnet", type: "friend", relationship: "Friend", phone: "9841000102", dateOfBirth: null, occupation: "Engineer" },
];

export const complaints: Complaint[] = [
  {
    id: "c1", tenantId: "t1", tenancyId: "y2", category: "plumbing", title: "Kitchen tap is leaking",
    description: "The kitchen tap has been dripping since Monday and the water is pooling under the sink.",
    status: "pending", createdAt: "2026-11-24T09:30:00.000Z", updates: [],
  },
  {
    id: "c2", tenantId: "t1", tenancyId: "y8", category: "electrical", title: "Bedroom light not working",
    description: "The main light in the bedroom stopped working. The switch clicks but nothing happens.",
    status: "in_progress", createdAt: "2026-11-18T14:10:00.000Z",
    updates: [{ id: "u1", status: "in_progress", note: "An electrician will visit on Saturday morning.", date: "2026-11-20T08:00:00.000Z" }],
  },
  {
    id: "c3", tenantId: "t2", tenancyId: "y4", category: "water", title: "No water in the morning",
    description: "There has been no water in the tap between 6 and 9 in the morning for three days.",
    status: "completed", createdAt: "2026-11-05T07:45:00.000Z",
    updates: [
      { id: "u2", status: "in_progress", note: "Checking the tank and the pump.", date: "2026-11-06T10:00:00.000Z" },
      { id: "u3", status: "completed", note: "The pump motor was replaced. Water is back.", date: "2026-11-08T16:20:00.000Z" },
    ],
  },
  {
    id: "c4", tenantId: "t3", tenancyId: "y7", category: "cleaning", title: "Stairs are not being cleaned",
    description: "The stairs and the entrance have not been cleaned for over a week and are getting dirty.",
    status: "pending", createdAt: "2026-11-26T18:05:00.000Z", updates: [],
  },
];

export const rules: Rule[] = [
  { id: "rl1", houseId: null, title: "Keep shared areas clean", details: "Keep the stairs, entrance and shared bathrooms clean after you use them. Put rubbish in the bins provided.", updatedAt: "2026-01-10T08:00:00.000Z" },
  { id: "rl2", houseId: null, title: "Tell the owner about overnight guests", details: "Please tell the owner before a guest stays overnight, and do not let guests stay for more than a few days.", updatedAt: "2026-01-10T08:00:00.000Z" },
  { id: "rl3", houseId: "h1", title: "Paint the room when you leave", details: "Before moving out, repaint the room walls in the same colour they had when you moved in. If the room is not repainted, the owner may have it done and deduct the cost from your advance.", updatedAt: "2026-11-10T09:00:00.000Z" },
  { id: "rl4", houseId: "h1", title: "Quiet hours", details: "No loud music or noise between 10 pm and 6 am.", updatedAt: "2026-01-10T08:00:00.000Z" },
  { id: "rl5", houseId: "h2", title: "Switch off the water pump", details: "Switch off the pump when the tank is full, and report any leaking tap or pipe to the owner.", updatedAt: "2026-02-01T08:00:00.000Z" },
];

export const ruleAcceptances: RuleAcceptance[] = [
  { tenantId: "t1", houseId: "h1", acceptedAt: "2026-06-01T10:00:00.000Z" }, // before the 10 Nov change, so Ram must review
  { tenantId: "t2", houseId: "h1", acceptedAt: "2026-11-20T10:00:00.000Z" },
];