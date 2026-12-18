import type {
  AttendanceStatus,
  DailyTrendPoint,
  Department,
  Dialect,
  PunchMethod,
  ShiftStatus,
  ZoneKind,
} from "./types";

/** Deterministic PRNG so screenshots, charts, and DB seeds are 100% repeatable. */
export function seededRandom(seed: number): () => number {
  let s = (seed || 1) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const RESORT = {
  company: "AVEN",
  name: "AVEN · Baybayin Cove Resort",
  shortName: "Baybayin Cove",
  location: "Sitio Dalampasigan, Brgy. Look",
  cluster: "AVEN Coastal Hospitality · Brgy. Look",
  baseLat: 13.8162,
  baseLng: 120.6291,
  geofenceRadiusM: 150,
  tzOffset: 8,
} as const;

export const DEPARTMENTS: Department[] = [
  "Lifeguard",
  "Front Desk",
  "Housekeeping",
  "Boatman",
  "Kitchen",
  "Waiter",
  "Maintenance",
  "Tour Guide",
];

export interface ZoneSeed {
  slug: string;
  name: string;
  kind: ZoneKind;
  capacity: number;
  posX: number;
  posZ: number;
  radiusM: number;
  accent: string;
  latOffset: number;
  lngOffset: number;
  note: string;
}

/** 6 Zones directly mapped to the AVEN Baybayin Cove aerial layout. */
export const zoneSeeds: ZoneSeed[] = [
  {
    slug: "beach",
    name: "Sitio Dalampasigan Beach",
    kind: "beach",
    capacity: 8,
    posX: -2.4,
    posZ: 2.3,
    radiusM: 150,
    accent: "#1F7A8C",
    latOffset: 0.0018,
    lngOffset: -0.0021,
    note: "Crescent surf line, lifeguard flags & shore patrol.",
  },
  {
    slug: "pool",
    name: "Lagoon Pools & Watchtower",
    kind: "pool",
    capacity: 6,
    posX: -0.2,
    posZ: 0.9,
    radiusM: 150,
    accent: "#7FC8B5",
    latOffset: 0.0009,
    lngOffset: -0.0004,
    note: "Curved lagoon deck, tower lookout & poolside service.",
  },
  {
    slug: "kitchen",
    name: "Kusina ni AVEN",
    kind: "kitchen",
    capacity: 10,
    posX: 1.4,
    posZ: 0.4,
    radiusM: 150,
    accent: "#FF6B4A",
    latOffset: 0.0004,
    lngOffset: 0.0011,
    note: "Open-air main pavilion kitchen & Hapunan Rush line.",
  },
  {
    slug: "rooms",
    name: "Cove Villas & Rooms",
    kind: "rooms",
    capacity: 12,
    posX: 2.5,
    posZ: -1.3,
    radiusM: 150,
    accent: "#A98B5B",
    latOffset: -0.0013,
    lngOffset: 0.002,
    note: "Hillside tiled villas & Tanghali Turnover crew.",
  },
  {
    slug: "boats",
    name: "Bangca Mooring & Cove",
    kind: "boats",
    capacity: 6,
    posX: -2.9,
    posZ: -0.9,
    radiusM: 150,
    accent: "#2E8199",
    latOffset: -0.0008,
    lngOffset: -0.0026,
    note: "Outrigger mooring, headland snorkeling & island trips.",
  },
  {
    slug: "gate",
    name: "Arrival Gate & Front",
    kind: "gate",
    capacity: 8,
    posX: 0.5,
    posZ: -2.4,
    radiusM: 150,
    accent: "#1E3B2F",
    latOffset: -0.0022,
    lngOffset: 0.0006,
    note: "Fountain bridge, reception pavilion & guest welcome.",
  },
];

export const zoneBySlug = (slug: string): ZoneSeed =>
  zoneSeeds.find((z) => z.slug === slug) ?? zoneSeeds[0];

export interface WorkerSeed {
  code: string;
  fullName: string;
  role: string;
  department: Department;
  zoneSlug: string;
  age: number;
  barangay: string;
  emergencyContact: string;
  pin: string;
  phone: string;
  dialect: Dialect;
  hourlyRate: number;
  fairnessScore: number;
  punctualityScore: number;
  weekendShifts: number;
  holidayShifts: number;
  nightShifts: number;
  status: "active" | "on_leave" | "break";
  tenureMonths: number;
  avatarHue: number;
  certifications: string[];
  certExpiry: string;
}

/** 40 deterministic Filipino employees across 8 departments & 6 AVEN zones. */
export const workerSeeds: WorkerSeed[] = [
  { code: "AV-1001", fullName: "Mang Berto Dimaculangan", role: "Head Boatman", department: "Boatman", zoneSlug: "boats", age: 51, barangay: "Sitio Dalampasigan", emergencyContact: "Aling Nena · +63 917 440 1001", pin: "1042", phone: "+63 917 310 1001", dialect: "Tagalog", hourlyRate: 96.5, fairnessScore: 91, punctualityScore: 97, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 68, avatarHue: 192, certifications: ["MARINA Boat Captain", "Water Rescue L2"], certExpiry: "2026-09-18" },
  { code: "AV-1002", fullName: "Ate Liza Mendoza", role: "Front Desk Lead", department: "Front Desk", zoneSlug: "gate", age: 38, barangay: "Brgy. Look", emergencyContact: "Kuya Dan · +63 917 440 1002", pin: "2018", phone: "+63 917 310 1002", dialect: "Tagalog", hourlyRate: 94.25, fairnessScore: 89, punctualityScore: 96, weekendShifts: 2, holidayShifts: 1, nightShifts: 1, status: "active", tenureMonths: 52, avatarHue: 174, certifications: ["TESDA Front Office NC II", "Guest First Aid"], certExpiry: "2027-04-12" },
  { code: "AV-1003", fullName: "Kuya Jun Cabalza", role: "Senior Lifeguard", department: "Lifeguard", zoneSlug: "beach", age: 34, barangay: "Sitio Dalampasigan", emergencyContact: "Misis Tessa · +63 917 440 1003", pin: "3045", phone: "+63 917 310 1003", dialect: "Tagalog", hourlyRate: 91.75, fairnessScore: 93, punctualityScore: 98, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 47, avatarHue: 185, certifications: ["Red Cross Water Rescue", "BLS & CPR"], certExpiry: "2026-05-29" },
  { code: "AV-1004", fullName: "Aling Cora Villafuerte", role: "Executive Housekeeper", department: "Housekeeping", zoneSlug: "rooms", age: 49, barangay: "Brgy. Look", emergencyContact: "Anak Grace · +63 917 440 1004", pin: "4081", phone: "+63 917 310 1004", dialect: "Tagalog", hourlyRate: 92.0, fairnessScore: 88, punctualityScore: 95, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 64, avatarHue: 36, certifications: ["TESDA Housekeeping NC III", "Eco-Sanitation"], certExpiry: "2027-08-01" },
  { code: "AV-1005", fullName: "Ramil Pangilinan", role: "Sous Chef", department: "Kitchen", zoneSlug: "kitchen", age: 32, barangay: "Brgy. Look", emergencyContact: "Ate Beth · +63 917 440 1005", pin: "5109", phone: "+63 917 310 1005", dialect: "Tagalog", hourlyRate: 104.5, fairnessScore: 67, punctualityScore: 89, weekendShifts: 4, holidayShifts: 2, nightShifts: 2, status: "active", tenureMonths: 41, avatarHue: 16, certifications: ["HACCP Level 2", "TESDA Cookery NC III"], certExpiry: "2027-01-19" },
  { code: "AV-1006", fullName: "Joselito Dizon", role: "Line Cook", department: "Kitchen", zoneSlug: "kitchen", age: 26, barangay: "Sitio Lawis", emergencyContact: "Nanay Fe · +63 917 440 1006", pin: "6122", phone: "+63 917 310 1006", dialect: "Tagalog", hourlyRate: 78.75, fairnessScore: 76, punctualityScore: 92, weekendShifts: 1, holidayShifts: 0, nightShifts: 0, status: "active", tenureMonths: 19, avatarHue: 24, certifications: ["Food Safety NC II"], certExpiry: "2026-11-30" },
  { code: "AV-1007", fullName: "Marites Abellana", role: "Guest Relations Officer", department: "Front Desk", zoneSlug: "gate", age: 29, barangay: "Brgy. Poblacion", emergencyContact: "Tatay Ramon · +63 917 440 1007", pin: "7134", phone: "+63 917 310 1007", dialect: "Cebuano", hourlyRate: 83.25, fairnessScore: 87, punctualityScore: 94, weekendShifts: 2, holidayShifts: 1, nightShifts: 1, status: "active", tenureMonths: 33, avatarHue: 168, certifications: ["TESDA Front Office NC II"], certExpiry: "2027-06-14" },
  { code: "AV-1008", fullName: "Nenita Bulahan", role: "Breakfast Cook", department: "Kitchen", zoneSlug: "kitchen", age: 44, barangay: "Sitio Dalampasigan", emergencyContact: "Asawa Rudy · +63 917 440 1008", pin: "8145", phone: "+63 917 310 1008", dialect: "Cebuano", hourlyRate: 84.0, fairnessScore: 86, punctualityScore: 96, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 56, avatarHue: 20, certifications: ["HACCP Level 1"], certExpiry: "2027-02-22" },
  { code: "AV-1009", fullName: "Rafael Dagohoy", role: "Pool & Watchtower Guard", department: "Lifeguard", zoneSlug: "pool", age: 27, barangay: "Sitio Dalampasigan", emergencyContact: "Kuya Bong · +63 917 440 1009", pin: "9156", phone: "+63 917 310 1009", dialect: "Cebuano", hourlyRate: 82.5, fairnessScore: 90, punctualityScore: 95, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 29, avatarHue: 178, certifications: ["Red Cross Water Rescue", "CPR"], certExpiry: "2026-06-10" },
  { code: "AV-1010", fullName: "Mylene Galendez", role: "Villa Attendant Lead", department: "Housekeeping", zoneSlug: "rooms", age: 35, barangay: "Brgy. Look", emergencyContact: "Asawa Tony · +63 917 440 1010", pin: "1267", phone: "+63 917 310 1010", dialect: "Cebuano", hourlyRate: 81.0, fairnessScore: 88, punctualityScore: 93, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 39, avatarHue: 42, certifications: ["TESDA Housekeeping NC II"], certExpiry: "2027-05-09" },
  { code: "AV-1011", fullName: "Jomar Tandog", role: "Night Auditor", department: "Front Desk", zoneSlug: "gate", age: 31, barangay: "Brgy. Poblacion", emergencyContact: "Ate Joy · +63 917 440 1011", pin: "2378", phone: "+63 917 310 1011", dialect: "Tagalog", hourlyRate: 86.5, fairnessScore: 79, punctualityScore: 91, weekendShifts: 2, holidayShifts: 1, nightShifts: 3, status: "active", tenureMonths: 24, avatarHue: 196, certifications: ["Night Safety & Audit"], certExpiry: "2027-09-01" },
  { code: "AV-1012", fullName: "Shiela Mae Orquia", role: "Beachfront Server", department: "Waiter", zoneSlug: "kitchen", age: 23, barangay: "Sitio Dalampasigan", emergencyContact: "Nanay Lorna · +63 917 440 1012", pin: "3489", phone: "+63 917 310 1012", dialect: "Tagalog", hourlyRate: 71.25, fairnessScore: 84, punctualityScore: 90, weekendShifts: 2, holidayShifts: 1, nightShifts: 1, status: "active", tenureMonths: 14, avatarHue: 14, certifications: ["TESDA FBS NC II"], certExpiry: "2027-03-11" },
  { code: "AV-1013", fullName: "Dexter Almonte", role: "Lagoon Waiter", department: "Waiter", zoneSlug: "pool", age: 25, barangay: "Brgy. Look", emergencyContact: "Tatay Gerry · +63 917 440 1013", pin: "4590", phone: "+63 917 310 1013", dialect: "Tagalog", hourlyRate: 72.0, fairnessScore: 71, punctualityScore: 83, weekendShifts: 3, holidayShifts: 2, nightShifts: 1, status: "active", tenureMonths: 17, avatarHue: 18, certifications: ["Food Handling"], certExpiry: "2026-10-15" },
  { code: "AV-1014", fullName: "Kier Vincent Mahinay", role: "Shore Lifeguard", department: "Lifeguard", zoneSlug: "beach", age: 24, barangay: "Sitio Lawis", emergencyContact: "Nanay Mila · +63 917 440 1014", pin: "5601", phone: "+63 917 310 1014", dialect: "Cebuano", hourlyRate: 79.5, fairnessScore: 85, punctualityScore: 94, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 21, avatarHue: 182, certifications: ["Red Cross Water Rescue"], certExpiry: "2026-05-19" },
  { code: "AV-1015", fullName: "Alyanna Berondo", role: "Cove Eco-Guide", department: "Tour Guide", zoneSlug: "boats", age: 26, barangay: "Brgy. Look", emergencyContact: "Ate Pia · +63 917 440 1015", pin: "6712", phone: "+63 917 310 1015", dialect: "English", hourlyRate: 85.0, fairnessScore: 92, punctualityScore: 97, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 28, avatarHue: 158, certifications: ["DOT Tour Guide", "Marine Ecology"], certExpiry: "2027-07-30" },
  { code: "AV-1016", fullName: "Tristan Lood", role: "Outrigger Boatman", department: "Boatman", zoneSlug: "boats", age: 30, barangay: "Sitio Dalampasigan", emergencyContact: "Misis Cherry · +63 917 440 1016", pin: "7823", phone: "+63 917 310 1016", dialect: "Tagalog", hourlyRate: 79.0, fairnessScore: 86, punctualityScore: 92, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 31, avatarHue: 194, certifications: ["MARINA Crew License"], certExpiry: "2026-12-01" },
  { code: "AV-1017", fullName: "Kuya Efren Bautista", role: "Chief Maintenance Tech", department: "Maintenance", zoneSlug: "pool", age: 46, barangay: "Brgy. Look", emergencyContact: "Misis Sol · +63 917 440 1017", pin: "8934", phone: "+63 917 310 1017", dialect: "Tagalog", hourlyRate: 93.5, fairnessScore: 88, punctualityScore: 96, weekendShifts: 1, holidayShifts: 1, nightShifts: 1, status: "active", tenureMonths: 58, avatarHue: 144, certifications: ["TESDA EIM NC II", "Pool Water Chem"], certExpiry: "2027-11-12" },
  { code: "AV-1018", fullName: "Jenny Rose Tapales", role: "Villa Attendant", department: "Housekeeping", zoneSlug: "rooms", age: 27, barangay: "Sitio Dalampasigan", emergencyContact: "Nanay Remy · +63 917 440 1018", pin: "9045", phone: "+63 917 310 1018", dialect: "Tagalog", hourlyRate: 70.5, fairnessScore: 83, punctualityScore: 91, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 19, avatarHue: 48, certifications: ["Green Cleaning"], certExpiry: "2027-01-15" },
  { code: "AV-1019", fullName: "Rosalie Amora", role: "Villa Attendant", department: "Housekeeping", zoneSlug: "rooms", age: 33, barangay: "Brgy. Look", emergencyContact: "Asawa Leo · +63 917 440 1019", pin: "1156", phone: "+63 917 310 1019", dialect: "Tagalog", hourlyRate: 71.0, fairnessScore: 78, punctualityScore: 87, weekendShifts: 3, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 23, avatarHue: 38, certifications: ["TESDA Housekeeping NC II"], certExpiry: "2026-10-28" },
  { code: "AV-1020", fullName: "Bernardo Uy", role: "Linen & Laundry Aide", department: "Housekeeping", zoneSlug: "rooms", age: 40, barangay: "Sitio Lawis", emergencyContact: "Misis Alma · +63 917 440 1020", pin: "2267", phone: "+63 917 310 1020", dialect: "Tagalog", hourlyRate: 69.25, fairnessScore: 81, punctualityScore: 92, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "break", tenureMonths: 26, avatarHue: 52, certifications: ["Boiler Safety"], certExpiry: "2027-03-04" },
  { code: "AV-1021", fullName: "Divina Panal", role: "Palm & Fountain Gardener", department: "Maintenance", zoneSlug: "gate", age: 43, barangay: "Brgy. Look", emergencyContact: "Anak Marco · +63 917 440 1021", pin: "3378", phone: "+63 917 310 1021", dialect: "Tagalog", hourlyRate: 72.75, fairnessScore: 90, punctualityScore: 96, weekendShifts: 1, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 44, avatarHue: 138, certifications: ["Native Coastal Flora"], certExpiry: "2028-01-01" },
  { code: "AV-1022", fullName: "Angelo Betita", role: "Villa Attendant", department: "Housekeeping", zoneSlug: "rooms", age: 22, barangay: "Sitio Dalampasigan", emergencyContact: "Tatay Noel · +63 917 440 1022", pin: "4489", phone: "+63 917 310 1022", dialect: "Tagalog", hourlyRate: 68.5, fairnessScore: 80, punctualityScore: 84, weekendShifts: 2, holidayShifts: 0, nightShifts: 0, status: "active", tenureMonths: 9, avatarHue: 45, certifications: [], certExpiry: "2026-12-31" },
  { code: "AV-1023", fullName: "Cristina Padilla", role: "Wellness & Towel Host", department: "Housekeeping", zoneSlug: "pool", age: 30, barangay: "Brgy. Poblacion", emergencyContact: "Ate Dina · +63 917 440 1023", pin: "5590", phone: "+63 917 310 1023", dialect: "Tagalog", hourlyRate: 74.5, fairnessScore: 86, punctualityScore: 93, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "on_leave", tenureMonths: 27, avatarHue: 162, certifications: ["TESDA Wellness NC II"], certExpiry: "2027-04-02" },
  { code: "AV-1024", fullName: "Noel Barrientos", role: "Grill & Seafood Cook", department: "Kitchen", zoneSlug: "kitchen", age: 28, barangay: "Brgy. Look", emergencyContact: "Misis Kaye · +63 917 440 1024", pin: "6601", phone: "+63 917 310 1024", dialect: "Tagalog", hourlyRate: 77.25, fairnessScore: 82, punctualityScore: 91, weekendShifts: 2, holidayShifts: 1, nightShifts: 1, status: "active", tenureMonths: 20, avatarHue: 19, certifications: ["Food Safety NC II"], certExpiry: "2027-02-11" },
  { code: "AV-1025", fullName: "Erika Sandoval", role: "Reservations Officer", department: "Front Desk", zoneSlug: "gate", age: 29, barangay: "Brgy. Poblacion", emergencyContact: "Nanay Mel · +63 917 440 1025", pin: "7712", phone: "+63 917 310 1025", dialect: "English", hourlyRate: 85.75, fairnessScore: 89, punctualityScore: 96, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 37, avatarHue: 188, certifications: ["TESDA Front Office NC II"], certExpiry: "2027-08-22" },
  { code: "AV-1026", fullName: "Rico Dela Pena", role: "Surf Rescue Guard", department: "Lifeguard", zoneSlug: "beach", age: 26, barangay: "Sitio Dalampasigan", emergencyContact: "Kuya Allan · +63 917 440 1026", pin: "8823", phone: "+63 917 310 1026", dialect: "Tagalog", hourlyRate: 80.25, fairnessScore: 85, punctualityScore: 93, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 22, avatarHue: 180, certifications: ["Red Cross Water Rescue"], certExpiry: "2026-05-14" },
  { code: "AV-1027", fullName: "Grace Villarin", role: "Pastry & Kakanin Cook", department: "Kitchen", zoneSlug: "kitchen", age: 36, barangay: "Brgy. Look", emergencyContact: "Asawa Ben · +63 917 440 1027", pin: "9934", phone: "+63 917 310 1027", dialect: "Tagalog", hourlyRate: 81.5, fairnessScore: 91, punctualityScore: 97, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 42, avatarHue: 28, certifications: ["TESDA Bread & Pastry NC II"], certExpiry: "2027-09-18" },
  { code: "AV-1028", fullName: "Arnel Quijano", role: "Kitchen Steward", department: "Kitchen", zoneSlug: "kitchen", age: 24, barangay: "Sitio Lawis", emergencyContact: "Nanay Edith · +63 917 440 1028", pin: "1054", phone: "+63 917 310 1028", dialect: "Tagalog", hourlyRate: 68.75, fairnessScore: 73, punctualityScore: 81, weekendShifts: 3, holidayShifts: 1, nightShifts: 2, status: "active", tenureMonths: 11, avatarHue: 12, certifications: ["Waste Segregation"], certExpiry: "2027-01-10" },
  { code: "AV-1029", fullName: "Ferdinand Lumapas", role: "Tennis & Grounds Aide", department: "Maintenance", zoneSlug: "gate", age: 33, barangay: "Brgy. Look", emergencyContact: "Misis Joan · +63 917 440 1029", pin: "2165", phone: "+63 917 310 1029", dialect: "Tagalog", hourlyRate: 73.0, fairnessScore: 87, punctualityScore: 94, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 25, avatarHue: 148, certifications: ["Electrical Basics"], certExpiry: "2027-06-30" },
  { code: "AV-1030", fullName: "Reymart Salazar", role: "Bell & Shuttle Driver", department: "Front Desk", zoneSlug: "gate", age: 29, barangay: "Brgy. Poblacion", emergencyContact: "Ate Gina · +63 917 440 1030", pin: "3276", phone: "+63 917 310 1030", dialect: "Tagalog", hourlyRate: 75.5, fairnessScore: 84, punctualityScore: 90, weekendShifts: 2, holidayShifts: 1, nightShifts: 1, status: "active", tenureMonths: 18, avatarHue: 198, certifications: ["Pro Driver L3", "Defensive Driving"], certExpiry: "2027-10-05" },
  { code: "AV-1031", fullName: "Liezl Cadavedo", role: "Cove Dining Server", department: "Waiter", zoneSlug: "beach", age: 25, barangay: "Sitio Dalampasigan", emergencyContact: "Nanay Virgie · +63 917 440 1031", pin: "4387", phone: "+63 917 310 1031", dialect: "Tagalog", hourlyRate: 72.5, fairnessScore: 85, punctualityScore: 92, weekendShifts: 2, holidayShifts: 1, nightShifts: 1, status: "active", tenureMonths: 16, avatarHue: 22, certifications: ["TESDA FBS NC II"], certExpiry: "2027-04-17" },
  { code: "AV-1032", fullName: "Danilo Macaraig", role: "Headland Trail Guide", department: "Tour Guide", zoneSlug: "beach", age: 37, barangay: "Brgy. Look", emergencyContact: "Misis Celia · +63 917 440 1032", pin: "5498", phone: "+63 917 310 1032", dialect: "Tagalog", hourlyRate: 84.75, fairnessScore: 90, punctualityScore: 96, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 36, avatarHue: 152, certifications: ["DOT Tour Guide", "Wilderness First Aid"], certExpiry: "2027-05-24" },
  { code: "AV-1033", fullName: "Clarissa Daguio", role: "Poolside Server", department: "Waiter", zoneSlug: "pool", age: 22, barangay: "Sitio Lawis", emergencyContact: "Ate Mae · +63 917 440 1033", pin: "6509", phone: "+63 917 310 1033", dialect: "Tagalog", hourlyRate: 70.0, fairnessScore: 82, punctualityScore: 88, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "break", tenureMonths: 10, avatarHue: 16, certifications: ["Food Handling"], certExpiry: "2026-11-18" },
  { code: "AV-1034", fullName: "Pablito Magno", role: "Bangca Mechanic & Crew", department: "Boatman", zoneSlug: "boats", age: 42, barangay: "Sitio Dalampasigan", emergencyContact: "Misis Ester · +63 917 440 1034", pin: "7610", phone: "+63 917 310 1034", dialect: "Tagalog", hourlyRate: 86.25, fairnessScore: 89, punctualityScore: 95, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 49, avatarHue: 190, certifications: ["Marine Diesel Repair", "Water Rescue"], certExpiry: "2026-07-08" },
  { code: "AV-1035", fullName: "Teresita Ocampo", role: "Senior Villa Attendant", department: "Housekeeping", zoneSlug: "rooms", age: 45, barangay: "Brgy. Look", emergencyContact: "Asawa Manny · +63 917 440 1035", pin: "8721", phone: "+63 917 310 1035", dialect: "Tagalog", hourlyRate: 76.5, fairnessScore: 91, punctualityScore: 97, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 51, avatarHue: 40, certifications: ["TESDA Housekeeping NC II"], certExpiry: "2027-07-11" },
  { code: "AV-1036", fullName: "Mark Anthony Soriano", role: "Solar & Plumbing Tech", department: "Maintenance", zoneSlug: "rooms", age: 31, barangay: "Brgy. Poblacion", emergencyContact: "Misis Jessa · +63 917 440 1036", pin: "9832", phone: "+63 917 310 1036", dialect: "Tagalog", hourlyRate: 84.0, fairnessScore: 83, punctualityScore: 91, weekendShifts: 2, holidayShifts: 1, nightShifts: 1, status: "active", tenureMonths: 27, avatarHue: 142, certifications: ["TESDA Plumbing NC II"], certExpiry: "2027-03-29" },
  { code: "AV-1037", fullName: "Gemma Pascual", role: "Kayak & Reef Guide", department: "Tour Guide", zoneSlug: "boats", age: 27, barangay: "Sitio Dalampasigan", emergencyContact: "Nanay Belen · +63 917 440 1037", pin: "1943", phone: "+63 917 310 1037", dialect: "Tagalog", hourlyRate: 81.25, fairnessScore: 88, punctualityScore: 95, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "active", tenureMonths: 20, avatarHue: 164, certifications: ["Snorkel Rescue", "Coral Stewardship"], certExpiry: "2026-06-02" },
  { code: "AV-1038", fullName: "Rommel Evangelista", role: "Night Gate Security & Desk", department: "Front Desk", zoneSlug: "gate", age: 39, barangay: "Brgy. Look", emergencyContact: "Misis Rose · +63 917 440 1038", pin: "2054", phone: "+63 917 310 1038", dialect: "Tagalog", hourlyRate: 80.5, fairnessScore: 77, punctualityScore: 93, weekendShifts: 2, holidayShifts: 1, nightShifts: 3, status: "active", tenureMonths: 35, avatarHue: 202, certifications: ["Emergency Dispatch"], certExpiry: "2027-12-01" },
  { code: "AV-1039", fullName: "Lourdes Catapang", role: "Banquet & Sunset Server", department: "Waiter", zoneSlug: "beach", age: 28, barangay: "Sitio Dalampasigan", emergencyContact: "Tatay Ruben · +63 917 440 1039", pin: "3165", phone: "+63 917 310 1039", dialect: "Tagalog", hourlyRate: 73.75, fairnessScore: 86, punctualityScore: 94, weekendShifts: 2, holidayShifts: 1, nightShifts: 1, status: "active", tenureMonths: 24, avatarHue: 26, certifications: ["TESDA FBS NC II"], certExpiry: "2027-02-20" },
  { code: "AV-1040", fullName: "Ernesto Halili", role: "Cove Lifeguard & Flagman", department: "Lifeguard", zoneSlug: "beach", age: 29, barangay: "Brgy. Look", emergencyContact: "Ate Minda · +63 917 440 1040", pin: "4276", phone: "+63 917 310 1040", dialect: "Tagalog", hourlyRate: 81.0, fairnessScore: 84, punctualityScore: 89, weekendShifts: 2, holidayShifts: 1, nightShifts: 0, status: "on_leave", tenureMonths: 26, avatarHue: 176, certifications: ["Red Cross Water Rescue", "CPR"], certExpiry: "2026-08-19" },
];

export const SHIFT_TEMPLATES: Record<
  string,
  { title: string; start: string; end: string }[]
> = {
  beach: [
    { title: "Madaling-araw Shift", start: "05:30", end: "13:30" },
    { title: "Hapunan Rush", start: "13:30", end: "21:30" },
  ],
  pool: [
    { title: "Bukang-liwayway Watch", start: "06:00", end: "14:00" },
    { title: "Golden Hour Deck", start: "14:00", end: "22:00" },
  ],
  kitchen: [
    { title: "Madaling-araw Shift", start: "05:00", end: "13:00" },
    { title: "Hapunan Rush", start: "13:30", end: "22:00" },
  ],
  rooms: [
    { title: "Tanghali Turnover", start: "07:00", end: "15:00" },
    { title: "Sunset Turndown", start: "14:30", end: "22:30" },
  ],
  boats: [
    { title: "Madaling-araw Mooring", start: "05:30", end: "13:30" },
    { title: "Cove Charter PM", start: "11:30", end: "19:30" },
  ],
  gate: [
    { title: "Morning Arrival", start: "06:00", end: "14:00" },
    { title: "Hapunan Check-In", start: "14:00", end: "22:00" },
    { title: "Hatinggabi Watch", start: "22:00", end: "06:00" },
  ],
};

function addHours(time: string, hours: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = (h * 60 + m + hours * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function minutesBetween(start: string, end: string): number {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  let diff = eh * 60 + em - (sh * 60 + sm);
  if (diff <= 0) diff += 24 * 60;
  return diff;
}

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function dayStart(now: Date): Date {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d;
}

const PUNCH_METHODS: PunchMethod[] = ["qr", "pin", "swipe", "selfie", "rfid"];

export interface AttendanceSeed {
  workerCode: string;
  workerId: number;
  zoneSlug: string;
  clockInAt: Date;
  clockOutAt: Date | null;
  status: AttendanceStatus;
  hours: number;
  breakMinutes: number;
  otApproved: boolean;
  latitude: number;
  longitude: number;
  withinGeofence: boolean;
  method: PunchMethod;
  note: string;
}

/** Deterministic today's attendance across all 40 employees honoring 10-min grace, absent, break, and OT rules. */
export function buildAttendanceSeeds(now: Date): AttendanceSeed[] {
  const rnd = seededRandom(20260824);
  const base = dayStart(now);
  const rows: AttendanceSeed[] = [];
  const counters: Record<string, number> = {};

  workerSeeds.forEach((w, i) => {
    const zone = zoneBySlug(w.zoneSlug);
    const workerId = i + 1;

    if (w.status === "on_leave") {
      rows.push({
        workerCode: w.code,
        workerId,
        zoneSlug: w.zoneSlug,
        clockInAt: base,
        clockOutAt: null,
        status: "on_leave",
        hours: 0,
        breakMinutes: 0,
        otApproved: false,
        latitude: RESORT.baseLat + zone.latOffset,
        longitude: RESORT.baseLng + zone.lngOffset,
        withinGeofence: true,
        method: "qr",
        note: "Approved barangay family leave",
      });
      return;
    }

    const r = rnd();
    const blocks = SHIFT_TEMPLATES[w.zoneSlug] ?? SHIFT_TEMPLATES.gate;
    const c = counters[w.zoneSlug] ?? 0;
    counters[w.zoneSlug] = c + 1;
    const block = blocks[c % blocks.length];
    const [bsh, bsm] = block.start.split(":").map(Number);
    const blockStartMs = base.getTime() + (bsh * 60 + bsm) * 60_000;
    const plannedMin = minutesBetween(block.start, block.end);

    // 2 chronic absences for realism (no clock-in >60 min after shift start)
    if (i === 21 || i === 27) {
      rows.push({
        workerCode: w.code,
        workerId,
        zoneSlug: w.zoneSlug,
        clockInAt: new Date(blockStartMs),
        clockOutAt: null,
        status: "absent",
        hours: 0,
        breakMinutes: 0,
        otApproved: false,
        latitude: RESORT.baseLat + zone.latOffset,
        longitude: RESORT.baseLng + zone.lngOffset,
        withinGeofence: true,
        method: "qr",
        note: "No clock-in 60 min after shift start · Missed-shift alert sent to supervisor",
      });
      return;
    }

    // Arrive -18..+42 min around block start (10-min grace rule)
    const offsetMin = Math.round(r * 60) - 18;
    const nowMs = now.getTime();
    let clockInMs = blockStartMs + offsetMin * 60_000;
    if (clockInMs > nowMs - 12 * 60_000) {
      clockInMs = nowMs - (35 + Math.round(r * 190)) * 60_000;
    }

    const clockIn = new Date(clockInMs);
    const isOvertime = i === 4 || i === 12 || i === 18;
    const isLate = offsetMin > 10 && !isOvertime;
    const isBreak = w.status === "break";

    const rawHours = isOvertime
      ? 9.25 + Number((r * 0.6).toFixed(2))
      : Number((Math.min(8, Math.max(3.4, (nowMs - clockInMs) / 3_600_000))).toFixed(2));
    const punchedOut = !isBreak && r > 0.68 && rawHours >= 7.5;
    const clockOut = punchedOut
      ? new Date(clockInMs + rawHours * 3_600_000)
      : null;

    const drifted = i === 13 || i === 30;
    const status: AttendanceStatus = isBreak
      ? "break"
      : isOvertime
        ? "overtime"
        : isLate
          ? "late"
          : "present";

    rows.push({
      workerCode: w.code,
      workerId,
      zoneSlug: w.zoneSlug,
      clockInAt: clockIn,
      clockOutAt: clockOut,
      status,
      hours: rawHours,
      breakMinutes: isBreak ? 60 : 75, // 60m meal + 15m rest
      otApproved: isOvertime && i === 4,
      latitude:
        RESORT.baseLat + zone.latOffset + (drifted ? 0.0024 : 0.00018 * (r - 0.5)),
      longitude:
        RESORT.baseLng + zone.lngOffset + (drifted ? -0.0022 : 0.00018 * (r - 0.5)),
      withinGeofence: !drifted,
      method: PUNCH_METHODS[Math.floor(rnd() * PUNCH_METHODS.length)],
      note: drifted
        ? "GPS pinged 290 m outside 150 m cove geofence · Supervisor check needed"
        : isOvertime
          ? "OT >30 min past scheduled end · 1.25× rate logged"
          : isLate
            ? `Arrived ${Math.max(11, offsetMin)} min past shift start (10-min grace exceeded)`
            : isBreak
              ? "On 60-min meal break at staff canteen"
              : "",
    });
  });

  return rows;
}

export interface ShiftSeed {
  workerCode: string;
  workerId: number;
  zoneSlug: string;
  title: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  status: ShiftStatus;
  note: string;
  sortIndex: number;
}

export function buildShiftSeeds(now: Date): ShiftSeed[] {
  const rnd = seededRandom(884210);
  const date = fmtDate(now);
  const rows: ShiftSeed[] = [];
  const counters: Record<string, number> = {};

  workerSeeds.forEach((w, i) => {
    if (w.status === "on_leave") return;
    const blocks = SHIFT_TEMPLATES[w.zoneSlug] ?? SHIFT_TEMPLATES.gate;
    const c = counters[w.zoneSlug] ?? 0;
    counters[w.zoneSlug] = c + 1;
    const block = blocks[c % blocks.length];

    const r = rnd();
    let status: ShiftStatus = "approved";
    if (i === 4 || i === 12) status = "conflict";
    else if (i === 6 || i === 11 || i === 29) status = "swap_requested";
    else if (r > 0.65) status = "scheduled";

    // A few part-timers on half-day blocks create real slack in the roster so
    // the Fairness Engine has genuine rebalance candidates.
    const isPartTimer = i % 5 === 2 && i !== 12;
    const effBlock = isPartTimer
      ? {
          title: `Half-day ${block.title}`,
          start: block.start,
          end: addHours(block.start, 4),
        }
      : block;

    rows.push({
      workerCode: w.code,
      workerId: i + 1,
      zoneSlug: w.zoneSlug,
      title: effBlock.title,
      shiftDate: date,
      startTime: effBlock.start,
      endTime: effBlock.end,
      status,
      note:
        status === "conflict"
          ? "<10h rest gap from previous Hapunan Rush — rebalance recommended"
          : status === "swap_requested"
            ? "Kapitbahay shift swap requested · Waiting for Ate Liza"
            : "",
      sortIndex: i,
    });

    // Ramil (AV-1005) & Dexter (AV-1013) carry extra 4h peak-relief blocks to
    // demonstrate Fairness Rebalance against the part-timers above.
    if (i === 4 || i === 12) {
      const relief = blocks[(c + 1) % blocks.length];
      rows.push({
        workerCode: w.code,
        workerId: i + 1,
        zoneSlug: w.zoneSlug,
        title: `Sat ${relief.title} · peak helper`,
        shiftDate: date,
        startTime: relief.start,
        endTime: addHours(relief.start, 4),
        status: "conflict",
        note: "Overtime load imbalance — candidate for swap to lower-hour teammate",
        sortIndex: 100 + i,
      });
    }
  });

  return rows;
}

/** 30-day historical attendance trend with realistic Monday & rainy-day late spikes and weekend OT. */
export function build30DayTrend(now: Date): DailyTrendPoint[] {
  const rnd = seededRandom(300914);
  const points: DailyTrendPoint[] = [];
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  for (let offset = 29; offset >= 0; offset--) {
    const d = new Date(now.getTime() - offset * 86_400_000);
    const dow = d.getDay();
    const isMonday = dow === 1;
    const isWeekend = dow === 0 || dow === 6;
    const r = rnd();
    const weather: DailyTrendPoint["weather"] =
      r < 0.22 ? "rain" : r > 0.88 ? "surge" : "clear";

    const late =
      Math.round(
        1 +
          rnd() * 2 +
          (isMonday ? 3 : 0) +
          (weather === "rain" ? 3 : 0),
      );
    const absent = Math.round(rnd() * 1.6 + (weather === "rain" ? 1 : 0));
    const overtime = Math.round(
      (isWeekend ? 5 : 1) + rnd() * (isWeekend ? 4 : 2),
    );
    const present = Math.max(24, 38 - late - absent);

    points.push({
      day: `${days[dow]} ${d.getDate()}`,
      date: fmtDate(d),
      present,
      late,
      absent,
      overtime,
      weather,
    });
  }
  return points;
}

export const correctionSeeds = [
  {
    workerCode: "AV-1014",
    attendanceDate: "2026-08-19",
    requestedIn: "05:28",
    requestedOut: "13:35",
    reason: "Phone wet during morning bangca launch — logged via lifeguard tower logbook",
    status: "pending" as const,
  },
  {
    workerCode: "AV-1006",
    attendanceDate: "2026-08-18",
    requestedIn: "13:25",
    requestedOut: "22:10",
    reason: "Forgot to slide clock-out after Hapunan Rush dishwashing",
    status: "pending" as const,
  },
  {
    workerCode: "AV-1019",
    attendanceDate: "2026-08-17",
    requestedIn: "06:58",
    requestedOut: "15:15",
    reason: "Villa 14 GPS signal dropped under concrete roof",
    status: "approved" as const,
  },
];

export const taskSeeds = [
  { title: "Set red-yellow surf flags along Sitio Dalampasigan", zoneSlug: "beach", workerCode: "AV-1003", status: "done" as const, priority: "urgent" as const, dueTime: "06:15" },
  { title: "Inspect 4 outrigger moorings before low tide", zoneSlug: "boats", workerCode: "AV-1001", status: "done" as const, priority: "normal" as const, dueTime: "06:45" },
  { title: "Chlorine & pH check on curved lagoon pools", zoneSlug: "pool", workerCode: "AV-1017", status: "in_progress" as const, priority: "urgent" as const, dueTime: "09:30" },
  { title: "Turnover Villas 04–09 for Brgy. Look wedding guests", zoneSlug: "rooms", workerCode: "AV-1004", status: "in_progress" as const, priority: "urgent" as const, dueTime: "13:00" },
  { title: "Prep sinigang & grilled tanigue for Hapunan Rush (140 pax)", zoneSlug: "kitchen", workerCode: "AV-1005", status: "todo" as const, priority: "urgent" as const, dueTime: "16:30" },
  { title: "Brief 14 snorkeling guests on coral reef no-touch rules", zoneSlug: "boats", workerCode: "AV-1015", status: "in_progress" as const, priority: "normal" as const, dueTime: "10:15" },
  { title: "Sweep fountain bridge & welcome pavilion lanterns", zoneSlug: "gate", workerCode: "AV-1021", status: "todo" as const, priority: "normal" as const, dueTime: "17:00" },
  { title: "Restock pool towel kiosk & UV shade umbrellas", zoneSlug: "pool", workerCode: "AV-1009", status: "todo" as const, priority: "low" as const, dueTime: "11:00" },
  { title: "Prepare 201 payroll verification sheet for Friday payout", zoneSlug: "gate", workerCode: "AV-1002", status: "in_progress" as const, priority: "normal" as const, dueTime: "15:30" },
];

export const evaluationSeeds = [
  { workerCode: "AV-1001", reviewer: "Ate Liza Mendoza", period: "Q3 2026", rating: 4.9, punctuality: 97, teamwork: 98, guestCare: 96, summary: "Mang Berto keeps zero safety incidents across 420 cove crossings and mentors two junior boatmen from Sitio Dalampasigan." },
  { workerCode: "AV-1003", reviewer: "Ate Liza Mendoza", period: "Q3 2026", rating: 4.8, punctuality: 98, teamwork: 95, guestCare: 97, summary: "Kuya Jun ran two early rip-current advisories with calm leadership. Red Cross renewal scheduled next month." },
  { workerCode: "AV-1005", reviewer: "AVEN Operations", period: "Q3 2026", rating: 4.5, punctuality: 89, teamwork: 93, guestCare: 94, summary: "Strong Hapunan Rush kitchen output; overtime load needs redistribution so Ramil gets back-to-back rest days." },
  { workerCode: "AV-1004", reviewer: "AVEN Operations", period: "Q3 2026", rating: 4.7, punctuality: 95, teamwork: 96, guestCare: 95, summary: "Aling Cora cut Tanghali Turnover delays by 28% while keeping villa assignments fair across all 7 attendants." },
  { workerCode: "AV-1015", reviewer: "Ate Liza Mendoza", period: "Q3 2026", rating: 4.9, punctuality: 97, teamwork: 94, guestCare: 99, summary: "Guests consistently praise Alyanna's marine conservation talks during headland kayak trips." },
];

export const applicantSeeds = [
  { fullName: "Carlo Magtanggol", role: "Junior Lifeguard", department: "Lifeguard" as Department, barangay: "Sitio Dalampasigan", stage: "trial" as const, note: "Passed 400m open-cove swim; shadowing Kuya Jun this Saturday.", appliedAt: "2026-08-12" },
  { fullName: "Rowena Magsaysay", role: "Villa Attendant", department: "Housekeeping" as Department, barangay: "Brgy. Look", stage: "interview" as const, note: "TESDA Housekeeping NC II graduate · 10-min walk to resort gate.", appliedAt: "2026-08-15" },
  { fullName: "Jayson Villamor", role: "Apprentice Boatman", department: "Boatman" as Department, barangay: "Sitio Lawis", stage: "applicant" as const, note: "Recommended by Mang Berto; local fisherman seeking year-round income.", appliedAt: "2026-08-18" },
  { fullName: "Maribel Toribio", role: "Commis Cook", department: "Kitchen" as Department, barangay: "Brgy. Look", stage: "hired" as const, note: "Starts Sept 1 on Madaling-araw Shift — relieves Ramil's weekend load.", appliedAt: "2026-08-04" },
  { fullName: "Paolo Escudero", role: "Front Desk Trainee", department: "Front Desk" as Department, barangay: "Brgy. Poblacion", stage: "interview" as const, note: "Speaks Tagalog, English & basic Japanese; strong guest warmth.", appliedAt: "2026-08-16" },
  { fullName: "Nadine Panganiban", role: "Cove Eco-Guide", department: "Tour Guide" as Department, barangay: "Sitio Dalampasigan", stage: "trial" as const, note: "Completed reef briefing trial with 4.9 guest feedback.", appliedAt: "2026-08-10" },
];

export const broadcastSeeds = [
  {
    severity: "critical" as const,
    title: "Habagat swell watch · Sitio Dalampasigan",
    body: "Moderate 1.1 m shore break forecast at 15:30. Kuya Jun and beach patrol: move swim buoys inward and hold kayak departures until Mang Berto clears the headland.",
    zoneSlug: "beach",
    author: "AVEN Duty Desk · Brgy. Look MDRRMO",
  },
  {
    severity: "warning" as const,
    title: "High tide 18:45 · 1.85 m on cove shoreline",
    body: "Hapunan Rush beach tables shift to the main tiled pavilion. Waiters and Kusina ni AVEN team: set up lanterns by 17:45.",
    zoneSlug: "kitchen",
    author: "Ate Liza Mendoza",
  },
  {
    severity: "info" as const,
    title: "Fairness rebalance ready for Saturday roster",
    body: "Moving Sat Hapunan Rush from Ramil to Joselito trims 3.2h of overtime and lifts team Fairness Index by +6 pts. Walang naiiwan.",
    zoneSlug: null,
    author: "IS SYSTEM Ledger",
  },
  {
    severity: "warning" as const,
    title: "Lifeguard cert renewals due in 30 days",
    body: "Kuya Jun, Kier Vincent, and Rico: Red Cross Water Rescue refresher is booked at Brgy. Look Hall on Sept 6, paid shift hours.",
    zoneSlug: "beach",
    author: "People Ops · AVEN",
  },
  {
    severity: "info" as const,
    title: "92.5% local barangay hiring milestone reached",
    body: "37 of 40 AVEN Baybayin Cove staff live within 15 minutes of Sitio Dalampasigan. Kita-kits sa shift.",
    zoneSlug: null,
    author: "AVEN Management",
  },
];

export const DAY_AT_RESORT = [
  {
    time: "05:15",
    code: "01",
    shift: "Madaling-araw Shift",
    worker: "Mang Berto Dimaculangan",
    role: "Head Boatman · Sitio Dalampasigan",
    image: "/images/aven-cove-dawn.jpg",
    story:
      "Before guests wake, Mang Berto checks the cove swell and slides to clock in on his phone by the bangca mooring. No paper clipboard, no lost early-morning minutes.",
    tag: "Geofence 150m · Verified",
  },
  {
    time: "06:45",
    code: "02",
    shift: "Morning Check-In",
    worker: "Ate Liza Mendoza",
    role: "Front Desk Lead · Brgy. Look",
    image: "/images/aven-boat-dock.jpg",
    story:
      "Crossing the fountain bridge, Ate Liza sees all 6 zones live on her tablet — 34 crew on duty, 2 on break, 1 late pinged with a gentle Taglish reminder instead of a penalty.",
    tag: "94.3% Punctuality",
  },
  {
    time: "11:30",
    code: "03",
    shift: "Tanghali Turnover",
    worker: "Aling Cora Villafuerte",
    role: "Executive Housekeeper · Brgy. Look",
    image: "/images/worker-1.jpg",
    story:
      "Villa credits are divided cleanly across Aling Cora's 7 attendants. Nobody carries 14 rooms while a favorite carries 6 — the fairness ledger shows every assignment openly.",
    tag: "Fairness 91/100",
  },
  {
    time: "16:15",
    code: "04",
    shift: "Golden Hour Watch",
    worker: "Kuya Jun Cabalza",
    role: "Senior Lifeguard · Sitio Dalampasigan",
    image: "/images/worker-5.jpg",
    story:
      "From the watchtower above the lagoon pools, Kuya Jun receives the Habagat swell advisory and logs a shore-flag change straight into the zone board.",
    tag: "MDRRMO Linked",
  },
  {
    time: "18:30",
    code: "05",
    shift: "Hapunan Rush",
    worker: "Ramil & Joselito",
    role: "Kusina ni AVEN · Brgy. Look & Sitio Lawis",
    image: "/images/aven-kitchen-rush.jpg",
    story:
      "When Saturday dinner peaks at 140 guests, IS SYSTEM spots Ramil's overtime streak and suggests handing one block to Joselito — keeping wages steady for both families.",
    tag: "−3.2h OT · +6 pts",
  },
  {
    time: "22:00",
    code: "06",
    shift: "Hatinggabi Watch",
    worker: "Jomar Tandog",
    role: "Night Auditor · Brgy. Poblacion",
    image: "/images/aven-resort-aerial.jpg",
    story:
      "Night differential and mandatory 10-hour rest gaps lock automatically at handover. By sunrise, every centavo of community payroll is already reconciled.",
    tag: "₱184,642.50 Secured",
  },
] as const;

export const PARTNER_LOGOS = [
  "AVEN Baybayin Cove",
  "Brgy. Look Tourism Council",
  "Sitio Dalampasigan Fisherfolk Coop",
  "TESDA Coastal Hospitality",
  "Look Municipal LGU",
  "Reef Guardians Batangas",
  "Southern Luzon Eco-Inns",
  "Kapitbahay Workers Guild",
] as const;

export const TESTIMONIALS = [
  {
    name: "Mang Berto Dimaculangan",
    role: "Head Boatman · 5 yrs · Sitio Dalampasigan",
    hue: 192,
    quote:
      "Dati papel lang ang listahan ng oras namin. Ngayon, pag-slide ko sa telepono sa tabi ng bangca, kita ko agad ang sahod at OT ko. Naka-duty ka na, panatag pa ang pamilya.",
  },
  {
    name: "Ate Liza Mendoza",
    role: "Front Desk Lead · 4 yrs · Brgy. Look",
    hue: 174,
    quote:
      "No more guessing who showed up at the beach or pool tower. Every correction request has a reason and an audit trail — fairer for the crew and faster for payroll.",
  },
  {
    name: "Aling Cora Villafuerte",
    role: "Executive Housekeeper · 5 yrs · Brgy. Look",
    hue: 36,
    quote:
      "Wala nang tampuhan sa weekend schedule. Nakikita ng lahat ang Fairness Index sa board, kaya ramdam ng mga kapitbahay na pantay ang hatian ng trabaho.",
  },
  {
    name: "Kuya Jun Cabalza",
    role: "Senior Lifeguard · 4 yrs · Sitio Dalampasigan",
    hue: 185,
    quote:
      "IS SYSTEM warned us 30 days before our Red Cross rescue certificates expired, and AVEN paid for the refresher shift. That keeps both guests and lifeguards safe.",
  },
  {
    name: "Joselito Dizon",
    role: "Line Cook · 1.5 yrs · Sitio Lawis",
    hue: 24,
    quote:
      "When the fairness engine balanced Hapunan Rush between Kuya Ramil and me, I gained steady weekend hours without burning him out. Walang naiiwan.",
  },
] as const;

export const FAQS = [
  {
    q: "How do the attendance rules work (grace period, late, absent, OT)?",
    a: "AVEN applies transparent rules: a 10-minute grace window after shift start; arrivals after 10 minutes are tagged Late; no clock-in 60 minutes past shift start triggers an Absent & missed-shift alert; overtime begins 30 minutes past scheduled end and routes to a supervisor for approval; every full shift includes a 60-minute meal break plus two 15-minute breaks.",
  },
  {
    q: "How is the Workload Fairness Index calculated?",
    a: "Each employee's load score blends four weighted factors: hours vs. weekly target (50%), weekend shifts (20%), holiday shifts (20%), and night shifts (10%). The team Fairness Index is 100 minus the normalized standard deviation across staff — and IS SYSTEM proposes concrete swaps like moving Saturday Hapunan Rush from Ramil to Joselito.",
  },
  {
    q: "What happens when the coastal signal drops at Sitio Dalampasigan?",
    a: "The /m Worker PWA works offline-first. Slide-to-Clock-In stores the punch, timestamp, and 150m GPS geofence fix locally and syncs automatically once connectivity returns — no worker loses pay because of a passing squall.",
  },
  {
    q: "How does AVEN protect worker privacy?",
    a: "GPS coordinates are read only at the exact second of clock-in or clock-out, never continuously tracked. 201 files, contracts, and medical/emergency contacts are role-restricted and audit-logged.",
  },
  {
    q: "Can we export real payroll and attendance reports?",
    a: "Yes. From /app/reports, administrators download genuine CSV spreadsheets and formatted PDF audit reports covering attendance logs, late/OT breakdowns, and Fairness Index scores.",
  },
  {
    q: "How does IS SYSTEM support barangay community development?",
    a: "By replacing informal manual scheduling with predictable hours, paid overtime, and local hiring analytics (tracking barangay residency and TESDA certifications), coastal resorts like AVEN turn seasonal odd jobs into stable year-round livelihoods.",
  },
] as const;

export const PRICING = [
  {
    key: "cove-inn",
    name: "Sitio Inn",
    blurb: "For family-run beachfront inns with 8–25 local workers.",
    monthly: 2490,
    annual: 24900,
    features: [
      "Up to 25 Employee 201 files",
      "QR + 150m Geofence attendance",
      "Offline /m Worker PWA",
      "10-min grace & OT approval rules",
      "CSV & PDF payroll exports",
    ],
  },
  {
    key: "baybayin-pro",
    name: "Cove Resort",
    blurb: "Full AVEN Baybayin Cove stack for 25–120 staff across zones.",
    monthly: 5890,
    annual: 58900,
    features: [
      "Up to 120 workers · 6+ resort zones",
      "Workload Fairness Engine + Rebalance",
      "Live 3D Zone Monitoring Map",
      "Peak-season workforce forecasting",
      "IS SYSTEM Assistant (EN / Taglish)",
      "Recruitment pipeline & 201 expiry alerts",
    ],
    highlight: true,
  },
  {
    key: "coastal-group",
    name: "Cooperative Cluster",
    blurb: "Multi-resort barangay clusters sharing one fair-work ledger.",
    monthly: 11850,
    annual: 118500,
    features: [
      "Unlimited properties & workers",
      "Shared barangay local-hire analytics",
      "DOLE & LGU compliance exports",
      "Custom biometric / RFID bridge",
      "Dedicated coastal rollout team",
    ],
  },
] as const;

export const IMPACT_TICKER = [
  "AVEN Baybayin Cove · 92.5% hired from Brgy. Look & Sitio Dalampasigan",
  "1,287 shifts clocked in accurately this cycle",
  "94.3% punctuality score after 10-min grace rollout",
  "₱184,642.50 local payroll verified without disputes",
  "Walang naiiwan · 40 workers protected by 10-hour rest rules",
] as const;
