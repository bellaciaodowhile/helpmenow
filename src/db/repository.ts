import crypto from 'node:crypto';
import { and, asc, desc, eq, isNull, max } from 'drizzle-orm';
import { db } from './index.ts';
import {
  medicalProfiles,
  orders,
  subscriptions,
  users,
  wristbands,
} from './schema.ts';
import {
  addMonths,
  generateRandomCode,
  HARDWARE_PRICE_CENTS,
  PLAN_CATALOG,
  safeJsonArray,
  type ServerPlanId,
} from './shared.ts';
import { isSupabaseConfigured } from './supabase-client.ts';
import {
  supaActivateOrRenewSubscription,
  supaAdminAssignWristbandToOrder,
  supaAdminToggleWristbandStatus,
  supaAdminUpdateOrderPayment,
  supaAdminUpdateSubscriptionStatus,
  supaClaimFirstAdminWithSupabaseAuth,
  supaClaimWristbandForUser,
  supaCreateOrderRecord,
  supaEnsureEnvAdminUser,
  supaEnsureUserStarterRecords,
  supaFindUserById,
  supaFindUserByUid,
  supaFindUserByUsername,
  supaGenerateWristbandBatch,
  supaGetAdminDashboardData,
  supaGetPublicQrPayload,
  supaGetUserAccountOverview,
  supaHasAnyAdminUser,
  supaLoginWithSupabaseAuth,
  supaRegisterWithSupabaseAuth,
  supaUpdateMedicalProfileForUser,
} from './supabase-repository.ts';

export {
  HARDWARE_PRICE_CENTS,
  PLAN_CATALOG,
  type ServerPlanId,
  isSupabaseConfigured,
  supaClaimFirstAdminWithSupabaseAuth,
  supaLoginWithSupabaseAuth,
  supaRegisterWithSupabaseAuth,
};

export async function findUserByUsername(username: string) {
  if (isSupabaseConfigured()) return supaFindUserByUsername(username);
  try {
    const normalized = username.trim().toLowerCase();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.username, normalized))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to look up user by username:', error);
    throw new Error('No se pudo consultar la cuenta de usuario.', { cause: error });
  }
}

export async function findUserById(id: number) {
  if (isSupabaseConfigured()) return supaFindUserById(id);
  try {
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to look up user by id:', error);
    throw new Error('No se pudo consultar la cuenta de usuario.', { cause: error });
  }
}

export async function findUserByUid(uid: string) {
  if (isSupabaseConfigured()) return supaFindUserByUid(uid);
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to look up user by uid:', error);
    throw new Error('No se pudo consultar la cuenta de usuario.', { cause: error });
  }
}

export async function hasAnyAdminUser(): Promise<boolean> {
  if (isSupabaseConfigured()) return supaHasAnyAdminUser();
  try {
    const rows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'admin'))
      .limit(1);
    return rows.length > 0;
  } catch (error) {
    console.error('Failed to check admin existence:', error);
    throw new Error('No se pudo verificar el estado administrativo.', { cause: error });
  }
}

export async function ensureEnvAdminUser() {
  if (isSupabaseConfigured()) return supaEnsureEnvAdminUser();
  try {
    const uid = 'env_admin_operator';
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing[0]) {
      if (existing[0].role !== 'admin') {
        const updated = await db
          .update(users)
          .set({ role: 'admin' })
          .where(eq(users.id, existing[0].id))
          .returning();
        return updated[0];
      }
      return existing[0];
    }

    const inserted = await db
      .insert(users)
      .values({
        uid,
        username: 'admin_operador',
        email: 'admin@helpmenow.app',
        role: 'admin',
        fullName: 'Administrador',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { role: 'admin' },
      })
      .returning();

    const user = inserted[0];
    return user;
  } catch (error) {
    console.error('Failed to ensure env admin user:', error);
    throw new Error('No se pudo preparar la sesión de administrador.', { cause: error });
  }
}

export async function ensureUserStarterRecords(userId: number, _fullName: string) {
  if (isSupabaseConfigured()) return supaEnsureUserStarterRecords(userId, _fullName);
  try {
    await db
      .insert(medicalProfiles)
      .values({
        userId,
        fullName: '',
        age: 0,
        conditionSummary: '',
        bloodType: '',
        allergies: '[]',
        medications: '[]',
        calmProtocol: '[]',
        emergencyContactName: '',
        emergencyContactRelation: '',
        emergencyPhone: '',
      })
      .onConflictDoNothing({ target: medicalProfiles.userId });

    await db
      .insert(subscriptions)
      .values({
        userId,
        planId: 'monthly',
        billingCycleMonths: 1,
        amountCents: PLAN_CATALOG.monthly.priceCents,
        status: 'pending',
      })
      .onConflictDoNothing({ target: subscriptions.userId });
  } catch (error) {
    console.error('Failed to ensure starter user records:', error);
    throw new Error('No se pudieron inicializar los registros del usuario.', {
      cause: error,
    });
  }
}

export async function createPasswordUser(params: {
  username: string;
  passwordHash: string;
  fullName: string;
  role: 'customer' | 'admin';
  email?: string;
}) {
  try {
    const normalizedUsername = params.username.trim().toLowerCase();
    const uid = `local_${crypto.randomUUID()}`;

    const inserted = await db
      .insert(users)
      .values({
        uid,
        username: normalizedUsername,
        email: params.email ? params.email.trim().toLowerCase() : null,
        passwordHash: params.passwordHash,
        role: params.role,
        fullName: params.fullName.trim() || normalizedUsername,
      })
      .returning();

    const user = inserted[0];
    if (params.role !== 'admin') {
      await ensureUserStarterRecords(user.id, user.fullName);
    }
    return user;
  } catch (error) {
    console.error('Failed to create user:', error);
    throw new Error('No se pudo crear la cuenta de usuario.', { cause: error });
  }
}

export async function claimFirstAdminAccount(params: {
  username: string;
  passwordHash: string;
  fullName: string;
}) {
  try {
    return await db.transaction(async (tx) => {
      const existingAdmins = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.role, 'admin'))
        .limit(1);

      if (existingAdmins.length > 0) {
        return { conflict: true as const, user: null };
      }

      const normalizedUsername = params.username.trim().toLowerCase();
      const existingName = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.username, normalizedUsername))
        .limit(1);

      if (existingName.length > 0) {
        const updated = await tx
          .update(users)
          .set({
            role: 'admin',
            passwordHash: params.passwordHash,
            fullName: params.fullName.trim() || normalizedUsername,
          })
          .where(eq(users.id, existingName[0].id))
          .returning();
        return { conflict: false as const, user: updated[0] };
      }

      const uid = `admin_${crypto.randomUUID()}`;
      const inserted = await tx
        .insert(users)
        .values({
          uid,
          username: normalizedUsername,
          passwordHash: params.passwordHash,
          role: 'admin',
          fullName: params.fullName.trim() || 'Administrador',
        })
        .returning();

      return { conflict: false as const, user: inserted[0] };
    });
  } catch (error) {
    console.error('Failed to claim admin account:', error);
    throw new Error('No se pudo registrar la cuenta administradora.', { cause: error });
  }
}

export async function getUserAccountOverview(userId: number) {
  if (isSupabaseConfigured()) return supaGetUserAccountOverview(userId);
  try {
    const [userRows, subRows, bandRows, profileRows, orderRows] = await Promise.all([
      db.select().from(users).where(eq(users.id, userId)).limit(1),
      db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).limit(1),
      db
        .select()
        .from(wristbands)
        .where(eq(wristbands.assignedUserId, userId))
        .orderBy(desc(wristbands.assignedAt)),
      db
        .select()
        .from(medicalProfiles)
        .where(eq(medicalProfiles.userId, userId))
        .limit(1),
      db
        .select()
        .from(orders)
        .where(eq(orders.userId, userId))
        .orderBy(desc(orders.createdAt)),
    ]);

    const user = userRows[0];
    if (!user) return null;

    const rawProfile = profileRows[0];

    return {
      user: {
        id: user.id,
        uid: user.uid,
        username: user.username,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
      },
      subscription: subRows[0] ?? null,
      wristbands: bandRows,
      orders: orderRows,
      medicalProfile: rawProfile
        ? {
            fullName: rawProfile.fullName,
            age: rawProfile.age,
            conditionSummary: rawProfile.conditionSummary,
            bloodType: rawProfile.bloodType,
            allergies: safeJsonArray(rawProfile.allergies),
            medications: safeJsonArray(rawProfile.medications),
            calmProtocol: safeJsonArray(rawProfile.calmProtocol),
            emergencyContactName: rawProfile.emergencyContactName,
            emergencyContactRelation: rawProfile.emergencyContactRelation,
            emergencyPhone: rawProfile.emergencyPhone,
            isPaused: rawProfile.isPaused,
            updatedAt: rawProfile.updatedAt,
          }
        : null,
    };
  } catch (error) {
    console.error('Failed to load user account overview:', error);
    throw new Error('No se pudo cargar la información de tu cuenta.', { cause: error });
  }
}

export async function createOrderRecord(params: {
  userId: number | null;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  profileType: string;
  color: string;
  size: string;
  planId: ServerPlanId;
  payNow: boolean;
}) {
  if (isSupabaseConfigured()) return supaCreateOrderRecord(params);
  try {
    const plan = PLAN_CATALOG[params.planId] ?? PLAN_CATALOG.monthly;
    const totalCents = HARDWARE_PRICE_CENTS + plan.priceCents;
    const now = new Date();
    const orderCode = generateRandomCode('HMN', 6);

    const inserted = await db
      .insert(orders)
      .values({
        orderCode,
        userId: params.userId,
        customerName: params.customerName.trim(),
        email: params.email.trim().toLowerCase(),
        phone: params.phone.trim(),
        address: params.address.trim(),
        profileType: params.profileType,
        color: params.color,
        size: params.size,
        planId: params.planId,
        hardwarePriceCents: HARDWARE_PRICE_CENTS,
        planPriceCents: plan.priceCents,
        totalCents,
        paymentStatus: params.payNow ? 'paid' : 'pending',
        paidAt: params.payNow ? now : null,
        orderStatus: 'pending',
      })
      .returning();

    const order = inserted[0];

    if (params.userId && params.payNow) {
      await activateOrRenewSubscription(params.userId, params.planId, {
        skipAutoAssign: true,
      });
      const assignedCode = await autoAssignAvailableWristbandToUser(
        params.userId,
        order.id
      );
      if (assignedCode) {
        order.assignedWristbandCode = assignedCode;
        order.orderStatus = 'assigned';
      }
    }

    return order;
  } catch (error) {
    console.error('Failed to create order:', error);
    throw new Error('No se pudo registrar el pedido.', { cause: error });
  }
}

export async function autoAssignAvailableWristbandToUser(
  userId: number,
  orderId?: number
): Promise<string | null> {
  try {
    if (orderId !== undefined) {
      const ordRows = await db
        .select({ id: orders.id, assignedWristbandCode: orders.assignedWristbandCode })
        .from(orders)
        .where(eq(orders.id, orderId))
        .limit(1);
      if (ordRows[0]?.assignedWristbandCode) {
        return null;
      }
    } else {
      const existingBands = await db
        .select({ id: wristbands.id })
        .from(wristbands)
        .where(eq(wristbands.assignedUserId, userId))
        .limit(1);
      if (existingBands.length > 0) {
        return null;
      }
    }

    const now = new Date();
    let assignedCode: string | null = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      const avail = await db
        .select()
        .from(wristbands)
        .where(and(eq(wristbands.status, 'available'), isNull(wristbands.assignedUserId)))
        .orderBy(asc(wristbands.id))
        .limit(1);
      if (!avail[0]) {
        return null;
      }

      const claimed = await db
        .update(wristbands)
        .set({
          status: 'assigned',
          assignedUserId: userId,
          assignedAt: now,
        })
        .where(
          and(
            eq(wristbands.id, avail[0].id),
            eq(wristbands.status, 'available'),
            isNull(wristbands.assignedUserId)
          )
        )
        .returning();

      if (claimed[0]) {
        assignedCode = claimed[0].code;
        break;
      }
    }

    if (!assignedCode) {
      return null;
    }

    if (orderId !== undefined) {
      await db
        .update(orders)
        .set({ assignedWristbandCode: assignedCode, orderStatus: 'assigned' })
        .where(and(eq(orders.id, orderId), isNull(orders.assignedWristbandCode)));
    } else {
      const openOrders = await db
        .select({ id: orders.id })
        .from(orders)
        .where(and(eq(orders.userId, userId), isNull(orders.assignedWristbandCode)))
        .orderBy(desc(orders.createdAt))
        .limit(1);
      if (openOrders[0]) {
        await db
          .update(orders)
          .set({ assignedWristbandCode: assignedCode, orderStatus: 'assigned' })
          .where(and(eq(orders.id, openOrders[0].id), isNull(orders.assignedWristbandCode)));
      }
    }

    return assignedCode;
  } catch (error) {
    console.error('Failed to auto-assign available wristband:', error);
    return null;
  }
}

export async function activateOrRenewSubscription(
  userId: number,
  planId: ServerPlanId,
  options?: { skipAutoAssign?: boolean }
) {
  if (isSupabaseConfigured()) {
    return supaActivateOrRenewSubscription(userId, planId, options);
  }
  try {
    const plan = PLAN_CATALOG[planId] ?? PLAN_CATALOG.monthly;
    const now = new Date();
    const periodEnd = addMonths(now, plan.months);

    const updated = await db
      .insert(subscriptions)
      .values({
        userId,
        planId,
        billingCycleMonths: plan.months,
        amountCents: plan.priceCents,
        status: 'active',
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        lastPaidAt: now,
      })
      .onConflictDoUpdate({
        target: subscriptions.userId,
        set: {
          planId,
          billingCycleMonths: plan.months,
          amountCents: plan.priceCents,
          status: 'active',
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          lastPaidAt: now,
        },
      })
      .returning();

    const assignedWristbandCode = options?.skipAutoAssign
      ? null
      : await autoAssignAvailableWristbandToUser(userId);

    return { subscription: updated[0], assignedWristbandCode };
  } catch (error) {
    console.error('Failed to activate subscription:', error);
    throw new Error('No se pudo actualizar la suscripción.', { cause: error });
  }
}

export async function claimWristbandForUser(userId: number, rawCode: string) {
  if (isSupabaseConfigured()) return supaClaimWristbandForUser(userId, rawCode);
  try {
    const normalizedCode = rawCode.trim().toUpperCase();
    const existingRows = await db
      .select()
      .from(wristbands)
      .where(eq(wristbands.code, normalizedCode))
      .limit(1);

    const band = existingRows[0];
    if (!band) {
      return { ok: false as const, reason: 'not_found' as const };
    }
    if (band.assignedUserId === userId) {
      return { ok: true as const, wristband: band };
    }
    if (band.status !== 'available' || band.assignedUserId !== null) {
      return { ok: false as const, reason: 'already_assigned' as const };
    }

    const updated = await db
      .update(wristbands)
      .set({
        status: 'assigned',
        assignedUserId: userId,
        assignedAt: new Date(),
      })
      .where(
        and(eq(wristbands.id, band.id), eq(wristbands.status, 'available'))
      )
      .returning();

    if (!updated[0]) {
      return { ok: false as const, reason: 'already_assigned' as const };
    }

    return { ok: true as const, wristband: updated[0] };
  } catch (error) {
    console.error('Failed to claim wristband:', error);
    throw new Error('No se pudo vincular el código de la pulsera.', { cause: error });
  }
}

export async function updateMedicalProfileForUser(
  userId: number,
  payload: {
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
  }
) {
  if (isSupabaseConfigured()) return supaUpdateMedicalProfileForUser(userId, payload);
  try {
    const now = new Date();
    const updated = await db
      .insert(medicalProfiles)
      .values({
        userId,
        fullName: payload.fullName.trim(),
        age: Math.max(0, Math.min(120, Math.round(payload.age))),
        conditionSummary: payload.conditionSummary.trim(),
        bloodType: payload.bloodType.trim() || 'O+',
        allergies: JSON.stringify(payload.allergies.map((s) => s.trim()).filter(Boolean)),
        medications: JSON.stringify(
          payload.medications.map((s) => s.trim()).filter(Boolean)
        ),
        calmProtocol: JSON.stringify(
          payload.calmProtocol.map((s) => s.trim()).filter(Boolean)
        ),
        emergencyContactName: payload.emergencyContactName.trim(),
        emergencyContactRelation:
          payload.emergencyContactRelation.trim() || 'Familiar',
        emergencyPhone: payload.emergencyPhone.trim(),
        isPaused: Boolean(payload.isPaused),
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: medicalProfiles.userId,
        set: {
          fullName: payload.fullName.trim(),
          age: Math.max(0, Math.min(120, Math.round(payload.age))),
          conditionSummary: payload.conditionSummary.trim(),
          bloodType: payload.bloodType.trim() || 'O+',
          allergies: JSON.stringify(payload.allergies.map((s) => s.trim()).filter(Boolean)),
          medications: JSON.stringify(
            payload.medications.map((s) => s.trim()).filter(Boolean)
          ),
          calmProtocol: JSON.stringify(
            payload.calmProtocol.map((s) => s.trim()).filter(Boolean)
          ),
          emergencyContactName: payload.emergencyContactName.trim(),
          emergencyContactRelation:
            payload.emergencyContactRelation.trim() || 'Familiar',
          emergencyPhone: payload.emergencyPhone.trim(),
          isPaused: Boolean(payload.isPaused),
          updatedAt: now,
        },
      })
      .returning();

    const row = updated[0];
    return {
      fullName: row.fullName,
      age: row.age,
      conditionSummary: row.conditionSummary,
      bloodType: row.bloodType,
      allergies: safeJsonArray(row.allergies),
      medications: safeJsonArray(row.medications),
      calmProtocol: safeJsonArray(row.calmProtocol),
      emergencyContactName: row.emergencyContactName,
      emergencyContactRelation: row.emergencyContactRelation,
      emergencyPhone: row.emergencyPhone,
      isPaused: row.isPaused,
      updatedAt: row.updatedAt,
    };
  } catch (error) {
    console.error('Failed to update medical profile:', error);
    throw new Error('No se pudo guardar la ficha médica.', { cause: error });
  }
}

export async function getPublicQrPayload(rawCode: string) {
  if (isSupabaseConfigured()) return supaGetPublicQrPayload(rawCode);
  try {
    const normalizedCode = rawCode.trim().toUpperCase();
    const bandRows = await db
      .select()
      .from(wristbands)
      .where(eq(wristbands.code, normalizedCode))
      .limit(1);

    const band = bandRows[0];
    if (!band) {
      return { found: false as const, code: normalizedCode };
    }

    if (band.status === 'available' || !band.assignedUserId) {
      return {
        found: true as const,
        status: 'unassigned' as const,
        code: band.code,
        color: band.color,
      };
    }

    if (band.status === 'paused') {
      return {
        found: true as const,
        status: 'paused' as const,
        code: band.code,
      };
    }

    const [profileRows, subRows] = await Promise.all([
      db
        .select()
        .from(medicalProfiles)
        .where(eq(medicalProfiles.userId, band.assignedUserId))
        .limit(1),
      db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.userId, band.assignedUserId))
        .limit(1),
    ]);

    const profile = profileRows[0];
    const sub = subRows[0];

    if (profile?.isPaused) {
      return {
        found: true as const,
        status: 'paused' as const,
        code: band.code,
      };
    }

    const now = new Date();
    const isSubActive =
      sub &&
      sub.status === 'active' &&
      (!sub.currentPeriodEnd || sub.currentPeriodEnd >= now);

    if (!isSubActive) {
      return {
        found: true as const,
        status: 'subscription_inactive' as const,
        code: band.code,
      };
    }

    return {
      found: true as const,
      status: 'active' as const,
      code: band.code,
      profile: profile
        ? {
            fullName: profile.fullName || '',
            age: profile.age,
            conditionSummary: profile.conditionSummary || '',
            bloodType: profile.bloodType || '',
            allergies: safeJsonArray(profile.allergies),
            medications: safeJsonArray(profile.medications),
            calmProtocol: safeJsonArray(profile.calmProtocol),
            emergencyContactName: profile.emergencyContactName || '',
            emergencyContactRelation: profile.emergencyContactRelation || '',
            emergencyPhone: profile.emergencyPhone || '',
            updatedAt: profile.updatedAt,
          }
        : null,
    };
  } catch (error) {
    console.error('Failed to look up public QR code:', error);
    throw new Error('No se pudo consultar el código QR.', { cause: error });
  }
}

export async function generateWristbandBatch(params: {
  count: number;
  color: string;
  size: string;
}) {
  if (isSupabaseConfigured()) return supaGenerateWristbandBatch(params);
  try {
    const safeCount = Math.max(1, Math.min(100, Math.round(params.count)));
    const batchAgg = await db
      .select({ maxBatch: max(wristbands.batchNumber) })
      .from(wristbands);
    const nextBatch = (batchAgg[0]?.maxBatch ?? 0) + 1;

    const existingRows = await db.select({ code: wristbands.code }).from(wristbands);
    const existingSet = new Set(existingRows.map((r) => r.code));

    const values: Array<{
      code: string;
      batchNumber: number;
      status: string;
      color: string;
      size: string;
    }> = [];

    while (values.length < safeCount) {
      const candidate = generateRandomCode('HMN', 6);
      if (!existingSet.has(candidate)) {
        existingSet.add(candidate);
        values.push({
          code: candidate,
          batchNumber: nextBatch,
          status: 'available',
          color: params.color,
          size: params.size,
        });
      }
    }

    const inserted = await db.insert(wristbands).values(values).returning();
    return {
      batchNumber: nextBatch,
      wristbands: inserted,
      created: inserted,
    };
  } catch (error) {
    console.error('Failed to generate wristband batch:', error);
    throw new Error('No se pudo generar el lote de pulseras QR.', { cause: error });
  }
}

export async function getAdminDashboardData() {
  if (isSupabaseConfigured()) return supaGetAdminDashboardData();
  try {
    const [allOrders, allSubs, allBands, allUsers, allProfiles] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(subscriptions).orderBy(desc(subscriptions.createdAt)),
      db.select().from(wristbands).orderBy(desc(wristbands.id)),
      db
        .select({
          id: users.id,
          username: users.username,
          email: users.email,
          fullName: users.fullName,
          role: users.role,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt)),
      db.select().from(medicalProfiles),
    ]);

    const customerUsers = allUsers.filter((u) => u.role !== 'admin');
    const customerUserIds = new Set(customerUsers.map((u) => u.id));
    const customerSubs = allSubs.filter((s) => customerUserIds.has(s.userId));

    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const subByUserMap = new Map(customerSubs.map((s) => [s.userId, s]));
    const profileByUserMap = new Map(allProfiles.map((p) => [p.userId, p]));

    const paidOrders = allOrders.filter((o) => o.paymentStatus === 'paid');
    const pendingOrders = allOrders.filter((o) => o.paymentStatus !== 'paid');
    const activeSubscriptions = customerSubs.filter((s) => s.status === 'active');

    // Distinct people who have paid (either paid orders by email/userId OR active subscription)
    const paidIdentitySet = new Set<string>();
    for (const o of paidOrders) {
      paidIdentitySet.add(o.userId ? `u:${o.userId}` : `e:${o.email.toLowerCase()}`);
    }
    for (const s of activeSubscriptions) {
      paidIdentitySet.add(`u:${s.userId}`);
    }

    const orderRevenueCents = paidOrders.reduce((acc, o) => acc + o.totalCents, 0);
    // Include active subscriptions without a matching paid order
    const subUserIdsWithPaidOrder = new Set(
      paidOrders.map((o) => o.userId).filter((id): id is number => id !== null)
    );
    const standaloneSubRevenueCents = activeSubscriptions
      .filter((s) => !subUserIdsWithPaidOrder.has(s.userId))
      .reduce((acc, s) => acc + s.amountCents, 0);

    const availableWristbands = allBands.filter((b) => b.status === 'available').length;
    const assignedWristbands = allBands.filter((b) => b.status === 'assigned').length;

    return {
      metrics: {
        totalOrders: allOrders.length,
        paidOrdersCount: paidOrders.length,
        pendingOrdersCount: pendingOrders.length,
        uniquePaidCustomersCount: paidIdentitySet.size,
        activeSubscriptionsCount: activeSubscriptions.length,
        totalRevenueCents: orderRevenueCents + standaloneSubRevenueCents,
        totalWristbands: allBands.length,
        availableWristbands,
        assignedWristbands,
        totalUsers: customerUsers.length,
      },
      orders: allOrders.map((o) => ({
        ...o,
        username: o.userId ? userMap.get(o.userId)?.username ?? null : null,
      })),
      subscriptions: customerSubs.map((s) => {
        const owner = userMap.get(s.userId);
        const ownerBands = allBands.filter((b) => b.assignedUserId === s.userId);
        return {
          ...s,
          username: owner?.username ?? 'usuario',
          fullName: owner?.fullName ?? '',
          email: owner?.email ?? null,
          wristbandCodes: ownerBands.map((b) => b.code),
        };
      }),
      wristbands: allBands.map((b) => {
        const owner = b.assignedUserId ? userMap.get(b.assignedUserId) : null;
        return {
          ...b,
          ownerUsername: owner?.username ?? null,
          ownerFullName: owner?.fullName ?? null,
        };
      }),
      users: customerUsers.map((u) => {
        const userBands = allBands.filter((b) => b.assignedUserId === u.id);
        const userSub = subByUserMap.get(u.id);
        const userOrders = allOrders.filter((o) => o.userId === u.id);
        const mp = profileByUserMap.get(u.id);
        const mpFilled = Boolean(
          mp &&
            (mp.fullName.trim() ||
              mp.conditionSummary.trim() ||
              mp.bloodType.trim() ||
              mp.emergencyContactName.trim() ||
              mp.emergencyPhone.trim() ||
              safeJsonArray(mp.allergies).length > 0 ||
              safeJsonArray(mp.medications).length > 0)
        );
        return {
          ...u,
          wristbandCodes: userBands.map((b) => b.code),
          subscriptionStatus: userSub?.status ?? null,
          subscriptionPlanId: userSub?.planId ?? null,
          ordersCount: userOrders.length,
          paidOrdersCount: userOrders.filter((o) => o.paymentStatus === 'paid').length,
          medicalProfileFilled: mpFilled,
          medicalProfileSummary: mp
            ? {
                fullName: mp.fullName,
                bloodType: mp.bloodType,
                emergencyContactName: mp.emergencyContactName,
                emergencyPhone: mp.emergencyPhone,
                isPaused: mp.isPaused,
              }
            : null,
        };
      }),
    };
  } catch (error) {
    console.error('Failed to load admin dashboard data:', error);
    throw new Error('No se pudieron cargar las métricas del panel administrador.', {
      cause: error,
    });
  }
}

export async function adminAssignWristbandToOrder(orderId: number, rawCode: string) {
  if (isSupabaseConfigured()) return supaAdminAssignWristbandToOrder(orderId, rawCode);
  try {
    const normalizedCode = rawCode.trim().toUpperCase();
    const [orderRows, bandRows] = await Promise.all([
      db.select().from(orders).where(eq(orders.id, orderId)).limit(1),
      db.select().from(wristbands).where(eq(wristbands.code, normalizedCode)).limit(1),
    ]);

    const order = orderRows[0];
    const band = bandRows[0];
    if (!order) {
      return { ok: false as const, error: 'Pedido no encontrado.' };
    }
    if (!band) {
      return { ok: false as const, error: 'Código de pulsera no encontrado.' };
    }
    if (band.status !== 'available') {
      return {
        ok: false as const,
        error: 'Esa pulsera ya está asignada o pausada.',
      };
    }

    // If order is linked to a user account, assign wristband directly to that user
    const targetUserId = order.userId;

    await db
      .update(wristbands)
      .set({
        status: 'assigned',
        assignedUserId: targetUserId,
        assignedAt: new Date(),
      })
      .where(and(eq(wristbands.id, band.id), eq(wristbands.status, 'available')));

    const updatedOrder = await db
      .update(orders)
      .set({
        assignedWristbandCode: band.code,
        orderStatus: 'assigned',
      })
      .where(eq(orders.id, order.id))
      .returning();

    return { ok: true as const, order: updatedOrder[0] };
  } catch (error) {
    console.error('Failed to assign wristband to order:', error);
    throw new Error('No se pudo asignar la pulsera al pedido.', { cause: error });
  }
}

export async function adminUpdateOrderPayment(
  orderId: number,
  paymentStatus: 'paid' | 'pending'
) {
  if (isSupabaseConfigured()) return supaAdminUpdateOrderPayment(orderId, paymentStatus);
  try {
    const existingRows = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) return null;

    const now = new Date();
    const updated = await db
      .update(orders)
      .set({
        paymentStatus,
        paidAt: paymentStatus === 'paid' ? now : null,
      })
      .where(eq(orders.id, orderId))
      .returning();

    const order = updated[0];

    if (paymentStatus === 'paid' && existing.userId) {
      const planId = (existing.planId as ServerPlanId) in PLAN_CATALOG
        ? (existing.planId as ServerPlanId)
        : 'monthly';
      await activateOrRenewSubscription(existing.userId, planId, {
        skipAutoAssign: true,
      });
      if (!order.assignedWristbandCode) {
        const assignedCode = await autoAssignAvailableWristbandToUser(
          existing.userId,
          order.id
        );
        if (assignedCode) {
          order.assignedWristbandCode = assignedCode;
          order.orderStatus = 'assigned';
        }
      }
    }

    return order;
  } catch (error) {
    console.error('Failed to update order payment status:', error);
    throw new Error('No se pudo actualizar el estado de pago.', { cause: error });
  }
}

export async function adminToggleWristbandStatus(
  wristbandId: number,
  status: 'available' | 'paused'
) {
  if (isSupabaseConfigured()) return supaAdminToggleWristbandStatus(wristbandId, status);
  try {
    const payload =
      status === 'available'
        ? { status: 'available', assignedUserId: null, assignedAt: null }
        : { status: 'paused' };

    const updated = await db
      .update(wristbands)
      .set(payload)
      .where(eq(wristbands.id, wristbandId))
      .returning();

    return updated[0] ?? null;
  } catch (error) {
    console.error('Failed to update wristband status:', error);
    throw new Error('No se pudo actualizar el estado de la pulsera.', { cause: error });
  }
}

export async function adminUpdateSubscriptionStatus(
  subscriptionId: number,
  status: 'active' | 'past_due' | 'pending'
) {
  if (isSupabaseConfigured()) {
    return supaAdminUpdateSubscriptionStatus(subscriptionId, status);
  }
  try {
    const existingRows = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.id, subscriptionId))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) return null;

    const now = new Date();
    const updated = await db
      .update(subscriptions)
      .set({
        status,
        ...(status === 'active'
          ? {
              currentPeriodStart: now,
              currentPeriodEnd: addMonths(now, existing.billingCycleMonths || 1),
              lastPaidAt: now,
            }
          : {}),
      })
      .where(eq(subscriptions.id, subscriptionId))
      .returning();

    if (updated[0] && status === 'active') {
      await autoAssignAvailableWristbandToUser(updated[0].userId);
    }

    return updated[0];
  } catch (error) {
    console.error('Failed to update subscription status:', error);
    throw new Error('No se pudo actualizar la suscripción.', { cause: error });
  }
}
