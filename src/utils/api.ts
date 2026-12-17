export interface AuthUser {
  id: number;
  uid: string;
  username: string;
  email: string | null;
  role: string;
  fullName: string;
}

export interface WristbandRecord {
  id: number;
  code: string;
  batchNumber: number;
  status: string;
  color: string;
  size: string;
  assignedUserId: number | null;
  assignedAt: string | null;
  createdAt: string;
  ownerUsername?: string | null;
  ownerFullName?: string | null;
}

export interface SubscriptionRecord {
  id: number;
  userId: number;
  planId: string;
  billingCycleMonths: number;
  amountCents: number;
  status: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  lastPaidAt: string | null;
  createdAt: string;
  username?: string;
  fullName?: string;
  email?: string | null;
  wristbandCodes?: string[];
}

export interface OrderRecord {
  id: number;
  orderCode: string;
  userId: number | null;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  profileType: string;
  color: string;
  size: string;
  planId: string;
  hardwarePriceCents: number;
  planPriceCents: number;
  totalCents: number;
  paymentStatus: string;
  paidAt: string | null;
  orderStatus: string;
  assignedWristbandCode: string | null;
  createdAt: string;
  username?: string | null;
}

export interface MedicalProfileData {
  fullName: string;
  age: number;
  conditionSummary: string;
  bloodType: string;
  allergies: string[];
  medications: string[];
  calmProtocol: string[];
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyPhone: string;
  isPaused: boolean;
  updatedAt?: string;
}

export interface AccountOverview {
  user: AuthUser;
  subscription: SubscriptionRecord | null;
  wristbands: WristbandRecord[];
  orders: OrderRecord[];
  medicalProfile: MedicalProfileData | null;
}

export interface AdminDashboardData {
  metrics: {
    totalOrders: number;
    paidOrdersCount: number;
    pendingOrdersCount: number;
    uniquePaidCustomersCount: number;
    activeSubscriptionsCount: number;
    totalRevenueCents: number;
    totalWristbands: number;
    availableWristbands: number;
    assignedWristbands: number;
    totalUsers: number;
  };
  orders: OrderRecord[];
  subscriptions: SubscriptionRecord[];
  wristbands: WristbandRecord[];
  users: Array<{
    id: number;
    username: string;
    email: string | null;
    fullName: string;
    role: string;
    createdAt: string;
    wristbandCodes: string[];
    subscriptionStatus: string | null;
    subscriptionPlanId: string | null;
    ordersCount: number;
    paidOrdersCount: number;
    medicalProfileFilled: boolean;
    medicalProfileSummary: {
      fullName: string;
      bloodType: string;
      emergencyContactName: string;
      emergencyPhone: string;
      isPaused: boolean;
    } | null;
  }>;
}

export interface PublicQrPayload {
  found: boolean;
  status?: 'unassigned' | 'paused' | 'subscription_inactive' | 'active';
  code: string;
  color?: string;
  profile?: {
    fullName: string;
    age: number;
    conditionSummary: string;
    bloodType: string;
    allergies: string[];
    medications: string[];
    calmProtocol: string[];
    emergencyContactName: string;
    emergencyContactRelation: string;
    emergencyPhone: string;
    updatedAt: string;
  } | null;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  const res = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : 'Ocurrió un error al comunicarse con el servidor.'
    );
  }
  return data as T;
}
