export type UserRole = 'ADMIN' | 'MANAGER' | 'ACCOUNTANT' | 'EMPLOYEE';

export interface User {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  /** Shown on the ordin de deplasare ("având funcţia de"). */
  jobTitle?: string | null;
  /** Identity document, e.g. "CI seria AB nr. 123456" ("Se legitimează cu"). */
  idDocument?: string | null;
  companyId: string;
  role: UserRole;
  /** Only for ADMIN: MASTER can manage other admins, SIMPLE cannot. */
  adminType?: 'MASTER' | 'SIMPLE' | null;
  isActive?: boolean;
  createdAt: string;
  invitationPending?: boolean;
}

export interface MyCompany {
  companyId: string;
  companyName: string;
  role: UserRole;
  adminType?: 'MASTER' | 'SIMPLE' | null;
}

export type PlanTier = 'TRIAL' | 'START' | 'BUSINESS' | 'SCALE' | 'ENTERPRISE';

export type SubscriptionStatus =
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired'
  | 'unpaid';

export type BillingInterval = 'monthly' | 'annual';

export interface BillingStatus {
  planTier: PlanTier;
  subscriptionStatus: SubscriptionStatus;
  isActive: boolean;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  usage: {
    units: number;
    maxUnits: number | null;
    users: number;
    maxUsers: number | null;
  };
}

export interface BillingPlan {
  tier: 'START' | 'BUSINESS' | 'SCALE';
  limits: { maxUnits: number | null; maxUsers: number | null };
  price: { monthly: number; annual: number } | undefined;
  available: boolean;
}

export type TripStatus = 'ACTIVE' | 'CLOSED' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';

export interface Trip {
  id: string;
  companyId: string;
  userId: string;
  tripNumber: string | null;
  departureLocation: string;
  destination: string;
  purpose: string | null;
  startDate: string;
  departureTime: string | null;
  endDate: string | null;
  arrivalTime: string | null;
  budget: number | null;
  /** Cash advance handed out for the delegation ("Avans spre decontare"). */
  advanceAmount?: number | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
  /** "Sosit" / "Plecat" at the destination, on the ordin de deplasare. */
  destArrivalDate?: string | null;
  destArrivalTime?: string | null;
  destDepartureDate?: string | null;
  destDepartureTime?: string | null;
  carId: string | null;
  kmStart: number | null;
  totalKm: number | null;
  kmEnd: number | null;
  kmUrban: number | null;
  kmExtraUrban: number | null;
  fuelAtDeparture: number | null;
  fuelAtArrival: number | null;
  rejectionReason: string | null;
  status: TripStatus;
  createdAt: string;
  updatedAt: string;
  totalExpenses?: number;
  _count?: { expenses: number };
}

export interface TripDetail extends Trip {
  expenses: Expense[];
  car: { id: string; make: string; model: string; plateNumber: string; fuelConsumptionPer100km: number | null } | null;
}

export type ExpenseCategory = 'COMBUSTIBIL' | 'MASA' | 'CAZARE' | 'TRANSPORT' | 'DIURNA' | 'ALTELE';

export type ExpenseDocumentType = 'BON_FISCAL' | 'FACTURA' | 'CHITANTA' | 'BILET' | 'ALTUL';

export const DOCUMENT_TYPE_LABELS: Record<ExpenseDocumentType, string> = {
  BON_FISCAL: 'Bon fiscal',
  FACTURA: 'Factură',
  CHITANTA: 'Chitanță',
  BILET: 'Bilet',
  ALTUL: 'Alt document',
};

export interface Expense {
  id: string;
  tripId: string | null;
  companyId: string;
  userId: string;
  category: ExpenseCategory;
  amount: number;
  currency: string;
  date: string;
  merchant: string | null;
  merchantCif: string | null;
  /** Receipt / invoice number ("Nr. actului"). */
  documentNumber?: string | null;
  documentType?: ExpenseDocumentType | null;
  notes: string | null;
  fuelLiters: number | null;
  fuelPricePerLiter: number | null;
  mileage: number | null;
  accommodationCheckIn: string | null;
  accommodationCheckOut: string | null;
  accommodationNights: number | null;
  imageUrl: string | null;
  verified: boolean;
  createdAt: string;
}

export type ReportType =
  | 'TRIP'
  | 'MONTHLY'
  | 'FOAIE_PARCURS'
  | 'FOAIE_PARCURS_LUNAR'
  | 'BON_CONSUM_COMBUSTIBIL';

export type FuelKind = 'benzina' | 'motorina' | 'gpl' | 'electric' | 'hybrid';

export type UtilajType =
  | 'EXCAVATOR'
  | 'DRAGLINA'
  | 'MOTOFIERASTRAU'
  | 'GENERATOR'
  | 'COMPRESOR'
  | 'BULDOZER'
  | 'INCARCATOR'
  | 'ALTELE';

export interface Utilaj {
  id: string;
  companyId: string;
  assignedUserId: string | null;
  name: string;
  type: UtilajType;
  inventoryNumber: string | null;
  imageUrl: string | null;
  fuelType: FuelKind;
  fuelConsumptionPerHour: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export type BonSourceDocType = 'BON_FISCAL' | 'FACTURA' | 'BON_PREDARE';

export interface BonConsumEntry {
  id: string;
  bonId: string;
  utilajId: string;
  date: string;
  hoursWorked: number;
  litersAllocated: number;
  consumNormatPerHour: number | null;
  consumJustificat: number | null;
  workDescription: string | null;
  createdAt: string;
  utilaj?: Utilaj;
}

export interface BonConsum {
  id: string;
  companyId: string;
  createdByUserId: string;
  bonNumber: string | null;
  date: string;
  workSite: string;
  sourceDocType: BonSourceDocType | null;
  sourceDocNumber: string | null;
  sourceDocDate: string | null;
  liters: number | null;
  pricePerLiter: number | null;
  total: number | null;
  currency: string;
  receiptImageUrl: string | null;
  intocmitNume: string | null;
  aprobatNume: string | null;
  createdAt: string;
  entries: BonConsumEntry[];
}

export interface Report {
  id: string;
  companyId: string;
  type: ReportType;
  tripId: string | null;
  bonConsumId: string | null;
  month: string | null;
  userId: string;
  pdfPath: string;
  sentTo: string | null;
  sentAt: string | null;
  createdAt: string;
}

export interface ReportListResponse {
  items: Report[];
  total: number;
  page: number;
  limit: number;
}

export type DocStatus = 'valid' | 'expires_soon' | 'expired';

export interface FleetDocument {
  reminderId: string;
  title: string;
  category: string;
  expiresAt: string;
  daysLeft: number;
  status: DocStatus;
}

export interface CarLocation {
  id: string;
  carId: string;
  userId: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  heading: number | null;
  speed: number | null;
  source: string;
  capturedAt: string;
  createdAt: string;
}

export interface CarOverview {
  id: string;
  plateNumber: string;
  make: string;
  model: string;
  year: number | null;
  mileage: number | null;
  color: string | null;
  assignedUser: { id: string; firstName: string | null; lastName: string | null; email: string } | null;
  documents: FleetDocument[];
  totalCosts12m: number;
  latestLocation: CarLocation | null;
}

export interface Car {
  id: string;
  companyId: string;
  plateNumber: string;
  make: string;
  model: string;
  year: number | null;
  mileage: number | null;
  color: string | null;
  vin: string | null;
  vehicleCategory: string | null;
  fuelType: FuelKind;
  fuelConsumptionPer100km: number | null;
  assignedUserId: string | null;
  createdAt: string;
  reminders?: Reminder[];
  latestLocation?: CarLocation | null;
}

export type ReminderStatus = 'ACTIVE' | 'DUE_SOON' | 'OVERDUE' | 'COMPLETED';

export interface Reminder {
  id: string;
  carId: string;
  userId: string;
  title: string;
  category: string;
  expiresAt: string;
  notifyBeforeDays: number;
  status: ReminderStatus;
  notes: string | null;
  lastNotifiedAt: string | null;
  createdAt: string;
}

export interface Document {
  id: string;
  carId: string;
  type: string;
  title: string;
  imageUrl: string;
  linkedCostId: string | null;
  linkedReminderId: string | null;
  createdAt: string;
}

export type CostCategory = 'FUEL' | 'SERVICE' | 'INSURANCE' | 'TAX' | 'TIRE' | 'WASH' | 'OTHER';

export interface Cost {
  id: string;
  carId: string;
  category: CostCategory;
  amount: number;
  currency: string;
  date: string;
  vendor: string | null;
  notes: string | null;
  linkedExpenseId: string | null;
  createdAt: string;
}

export interface StatsSummary {
  activeTrip: {
    id: string;
    destination: string;
    startDate: string;
    runningTotal: number;
    budget: number | null;
    budgetRemaining: number | null;
  } | null;
  currentMonth: {
    label: string;
    total: number;
    byCategory: Record<string, number>;
    count: number;
    /** One point per day from the 1st of the month up to today. */
    daily?: { date: string; costs: number; expenses: number; trips: number }[];
  };
  /** Same span of the previous month (1st → same day), for month-over-month deltas. */
  previousPeriod?: { total: number; count: number };
  expiringDocuments: {
    reminderId: string;
    title: string;
    category: string;
    expiresAt: string;
    daysLeft: number;
    car: { make: string; model: string; plateNumber: string };
  }[];
}

export interface Company {
  id: string;
  name: string;
  cif: string | null;
  accountantEmail: string | null;
  settings: Record<string, unknown> | null;
}

export interface AiModelOption {
  id: string;
  label: string;
  description: string;
}

export interface CompanyAiSettings {
  enabled: boolean;
  provider: 'anthropic';
  model: string;
  hasApiKey: boolean;
  maskedApiKey: string | null;
  availableModels: AiModelOption[];
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}
