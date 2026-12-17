import crypto from 'node:crypto';
import { createSupabaseAuthClient, getSupabaseAdmin } from './supabase-client.ts';
import {
  addMonths,
  generateRandomCode,
  HARDWARE_PRICE_CENTS,
  PLAN_CATALOG,
  safeJsonArray,
  type ServerPlanId,
} from './shared.ts';

function toSupabaseAuthEmail(username: string): string {
  return `${username.trim().toLowerCase()}@users.helpmenow.app`;
}

interface SupaUserRow {
  id: number;
  uid: string;
  username: string;
  email: string | null;
  password_hash: string | null;
  role: string;
  full_name: string;
  created_at: string;
}

interface SupaWristbandRow {
  id: number;
  code: string;
  batch_number: number;
  status: string;
  color: string;
  size: string;
  assigned_user_id: number | null;
  assigned_at: string | null;
  created_at: string;
}

interface SupaMedicalProfileRow {
  id: number;
  user_id: number;
  full_name: string;
  age: number;
  condition_summary: string;
  blood_type: string;
  allergies: string;
  medications: string;
  calm_protocol: string;
  emergency_contact_name: string;
  emergency_contact_relation: string;
  emergency_phone: string;
  is_paused: boolean;
  updated_at: string;
}

interface SupaSubscriptionRow {
  id: number;
  user_id: number;
  plan_id: string;
  billing_cycle_months: number;
  amount_cents: number;
  status: string;
  current_period_start: string | null;
  current_period_end: string | null;
  last_paid_at: string | null;
  created_at: string;
}

interface SupaOrderRow {
  id: number;
  order_code: string;
  user_id: number | null;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  profile_type: string;
  color: string;
  size: string;
  plan_id: string;
  hardware_price_cents: number;
  plan_price_cents: number;
  total_cents: number;
  payment_status: string;
  paid_at: string | null;
  order_status: string;
  assigned_wristband_code: string | null;
  created_at: string;
}

function mapUser(row: SupaUserRow) {
  return {
    id: row.id,
    uid: row.uid,
    username: row.username,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    fullName: row.full_name,
    createdAt: new Date(row.created_at),
  };
}

function mapWristband(row: SupaWristbandRow) {
  return {
    id: row.id,
    code: row.code,
    batchNumber: row.batch_number,
    status: row.status,
    color: row.color,
    size: row.size,
    assignedUserId: row.assigned_user_id,
    assignedAt: row.assigned_at ? new Date(row.assigned_at) : null,
    createdAt: new Date(row.created_at),
  };
}

function mapSubscription(row: SupaSubscriptionRow) {
  return {
    id: row.id,
    userId: row.user_id,
    planId: row.plan_id,
    billingCycleMonths: row.billing_cycle_months,
    amountCents: row.amount_cents,
    status: row.status,
    currentPeriodStart: row.current_period_start
      ? new Date(row.current_period_start)
      : null,
    currentPeriodEnd: row.current_period_end
      ? new Date(row.current_period_end)
      : null,
    lastPaidAt: row.last_paid_at ? new Date(row.last_paid_at) : null,
    createdAt: new Date(row.created_at),
  };
}

function mapOrder(row: SupaOrderRow) {
  return {
    id: row.id,
    orderCode: row.order_code,
    userId: row.user_id,
    customerName: row.customer_name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    profileType: row.profile_type,
    color: row.color,
    size: row.size,
    planId: row.plan_id,
    hardwarePriceCents: row.hardware_price_cents,
    planPriceCents: row.plan_price_cents,
    totalCents: row.total_cents,
    paymentStatus: row.payment_status,
    paidAt: row.paid_at ? new Date(row.paid_at) : null,
    orderStatus: row.order_status,
    assignedWristbandCode: row.assigned_wristband_code,
    createdAt: new Date(row.created_at),
  };
}

export async function supaFindUserByUsername(username: string) {
  try {
    const supabase = getSupabaseAdmin();
    const normalized = username.trim().toLowerCase();
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', normalized)
      .limit(1);

    if (error) throw error;
    const row = (data as SupaUserRow[] | null)?.[0];
    return row ? mapUser(row) : null;
  } catch (error) {
    console.error('Supabase findUserByUsername failed:', error);
    throw new Error('No se pudo consultar la cuenta de usuario.', { cause: error });
  }
}

export async function supaFindUserById(id: number) {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .limit(1);

    if (error) throw error;
    const row = (data as SupaUserRow[] | null)?.[0];
    return row ? mapUser(row) : null;
  } catch (error) {
    console.error('Supabase findUserById failed:', error);
    throw new Error('No se pudo consultar la cuenta de usuario.', { cause: error });
  }
}

export async function supaFindUserByUid(uid: string) {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('uid', uid)
      .limit(1);

    if (error) throw error;
    const row = (data as SupaUserRow[] | null)?.[0];
    return row ? mapUser(row) : null;
  } catch (error) {
    console.error('Supabase findUserByUid failed:', error);
    throw new Error('No se pudo consultar la cuenta de usuario.', { cause: error });
  }
}

export async function supaHasAnyAdminUser(): Promise<boolean> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('users')
      .select('id')
      .eq('role', 'admin')
      .limit(1);

    if (error) throw error;
    return (data?.length ?? 0) > 0;
  } catch (error) {
    console.error('Supabase hasAnyAdminUser failed:', error);
    throw new Error('No se pudo verificar el estado administrativo.', { cause: error });
  }
}

export async function supaEnsureUserStarterRecords(userId: number, _fullName: string) {
  try {
    const supabase = getSupabaseAdmin();
    const { error: mpErr } = await supabase.from('medical_profiles').upsert(
      {
        user_id: userId,
        full_name: '',
        age: 0,
        condition_summary: '',
        blood_type: '',
        allergies: '[]',
        medications: '[]',
        calm_protocol: '[]',
        emergency_contact_name: '',
        emergency_contact_relation: '',
        emergency_phone: '',
      },
      { onConflict: 'user_id', ignoreDuplicates: true }
    );
    if (mpErr) throw mpErr;

    const { error: subErr } = await supabase.from('subscriptions').upsert(
      {
        user_id: userId,
        plan_id: 'monthly',
        billing_cycle_months: 1,
        amount_cents: PLAN_CATALOG.monthly.priceCents,
        status: 'pending',
      },
      { onConflict: 'user_id', ignoreDuplicates: true }
    );
    if (subErr) throw subErr;
  } catch (error) {
    console.error('Supabase ensureUserStarterRecords failed:', error);
    throw new Error('No se pudieron inicializar los registros del usuario.', {
      cause: error,
    });
  }
}

export async function supaEnsureEnvAdminUser() {
  try {
    const supabase = getSupabaseAdmin();
    const uid = 'env_admin_operator';
    const { data: existingRows, error: findErr } = await supabase
      .from('users')
      .select('*')
      .eq('uid', uid)
      .limit(1);
    if (findErr) throw findErr;

    const existing = (existingRows as SupaUserRow[] | null)?.[0];
    if (existing) {
      if (existing.role !== 'admin') {
        const { data: updated, error: updErr } = await supabase
          .from('users')
          .update({ role: 'admin' })
          .eq('id', existing.id)
          .select('*');
        if (updErr) throw updErr;
        return mapUser((updated as SupaUserRow[])[0]);
      }
      return mapUser(existing);
    }

    const { data: insertedRows, error: insErr } = await supabase
      .from('users')
      .upsert(
        {
          uid,
          username: 'admin_operador',
          email: 'admin@helpmenow.app',
          role: 'admin',
          full_name: 'Administrador',
        },
        { onConflict: 'uid' }
      )
      .select('*');
    if (insErr) throw insErr;

    const user = mapUser((insertedRows as SupaUserRow[])[0]);
    return user;
  } catch (error) {
    console.error('Supabase ensureEnvAdminUser failed:', error);
    throw new Error('No se pudo preparar la sesión de administrador.', { cause: error });
  }
}

export async function supaRegisterWithSupabaseAuth(params: {
  username: string;
  password: string;
  fullName: string;
}) {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    const normalizedUsername = params.username.trim().toLowerCase();
    const authEmail = toSupabaseAuthEmail(normalizedUsername);

    const { data: existingRows, error: findErr } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('username', normalizedUsername)
      .limit(1);
    if (findErr) throw findErr;
    if (existingRows && existingRows.length > 0) {
      return { ok: false as const, conflict: true as const };
    }

    const { data: authCreated, error: authErr } =
      await supabaseAdmin.auth.admin.createUser({
        email: authEmail,
        password: params.password,
        email_confirm: true,
        user_metadata: {
          username: normalizedUsername,
          full_name: params.fullName.trim() || normalizedUsername,
          role: 'customer',
        },
      });
    if (authErr || !authCreated.user) {
      throw authErr || new Error('No se pudo crear el usuario en Supabase Auth.');
    }

    const { data: insertedRows, error: insErr } = await supabaseAdmin
      .from('users')
      .insert({
        uid: authCreated.user.id,
        username: normalizedUsername,
        email: authEmail,
        role: 'customer',
        full_name: params.fullName.trim() || normalizedUsername,
      })
      .select('*');
    if (insErr) throw insErr;

    const user = mapUser((insertedRows as SupaUserRow[])[0]);
    await supaEnsureUserStarterRecords(user.id, user.fullName);

    const authClient = createSupabaseAuthClient();
    const { data: signInData, error: signInErr } =
      await authClient.auth.signInWithPassword({
        email: authEmail,
        password: params.password,
      });
    if (signInErr || !signInData.session?.access_token) {
      throw signInErr || new Error('No se pudo iniciar la sesión en Supabase Auth.');
    }

    return {
      ok: true as const,
      token: signInData.session.access_token,
      user,
    };
  } catch (error) {
    console.error('Supabase registerWithSupabaseAuth failed:', error);
    throw new Error('No se pudo registrar la cuenta en Supabase Auth.', {
      cause: error,
    });
  }
}

export async function supaLoginWithSupabaseAuth(params: {
  username: string;
  password: string;
  requireAdminRole?: boolean;
}) {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    const normalizedUsername = params.username.trim().toLowerCase();

    const { data: userRows, error: findErr } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('username', normalizedUsername)
      .limit(1);
    if (findErr) throw findErr;

    const rawUser = (userRows as SupaUserRow[] | null)?.[0];
    if (!rawUser) {
      return {
        ok: false as const,
        status: 401 as const,
        error: params.requireAdminRole
          ? 'Credenciales de administrador incorrectas.'
          : 'Usuario o contraseña incorrectos.',
      };
    }

    if (params.requireAdminRole && rawUser.role !== 'admin') {
      return {
        ok: false as const,
        status: 403 as const,
        error: 'Esta cuenta pertenece a un cliente y no tiene acceso de administrador.',
      };
    }

    const authEmail = rawUser.email || toSupabaseAuthEmail(normalizedUsername);
    const authClient = createSupabaseAuthClient();
    const { data: signInData, error: signInErr } =
      await authClient.auth.signInWithPassword({
        email: authEmail,
        password: params.password,
      });

    if (signInErr || !signInData.session?.access_token) {
      return {
        ok: false as const,
        status: 401 as const,
        error: params.requireAdminRole
          ? 'Credenciales de administrador incorrectas.'
          : 'Usuario o contraseña incorrectos.',
      };
    }

    return {
      ok: true as const,
      token: signInData.session.access_token,
      user: mapUser(rawUser),
    };
  } catch (error) {
    console.error('Supabase loginWithSupabaseAuth failed:', error);
    throw new Error('No se pudo iniciar sesión en Supabase Auth.', { cause: error });
  }
}

export async function supaClaimFirstAdminWithSupabaseAuth(params: {
  username: string;
  password: string;
  fullName: string;
}) {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data: existingAdmins, error: adminErr } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('role', 'admin')
      .limit(1);
    if (adminErr) throw adminErr;

    if ((existingAdmins?.length ?? 0) > 0) {
      return { conflict: true as const, user: null, token: null };
    }

    const normalizedUsername = params.username.trim().toLowerCase();
    const authEmail = toSupabaseAuthEmail(normalizedUsername);
    const displayFullName = params.fullName.trim() || 'Administrador';

    const { data: authCreated, error: authErr } =
      await supabaseAdmin.auth.admin.createUser({
        email: authEmail,
        password: params.password,
        email_confirm: true,
        user_metadata: {
          username: normalizedUsername,
          full_name: displayFullName,
          role: 'admin',
        },
      });
    if (authErr || !authCreated.user) {
      throw authErr || new Error('No se pudo crear el administrador en Supabase Auth.');
    }

    const { data: inserted, error: insErr } = await supabaseAdmin
      .from('users')
      .insert({
        uid: authCreated.user.id,
        username: normalizedUsername,
        email: authEmail,
        role: 'admin',
        full_name: displayFullName,
      })
      .select('*');
    if (insErr) throw insErr;

    const user = mapUser((inserted as SupaUserRow[])[0]);
    const authClient = createSupabaseAuthClient();
    const { data: signInData, error: signInErr } =
      await authClient.auth.signInWithPassword({
        email: authEmail,
        password: params.password,
      });
    if (signInErr || !signInData.session?.access_token) {
      throw signInErr || new Error('No se pudo iniciar la sesión de administrador.');
    }

    return {
      conflict: false as const,
      user,
      token: signInData.session.access_token,
    };
  } catch (error) {
    console.error('Supabase claimFirstAdminWithSupabaseAuth failed:', error);
    throw new Error('No se pudo registrar la cuenta administradora.', { cause: error });
  }
}

export async function supaCreatePasswordUser(params: {
  username: string;
  passwordHash: string;
  fullName: string;
  role: 'customer' | 'admin';
  email?: string;
}) {
  try {
    const supabase = getSupabaseAdmin();
    const normalizedUsername = params.username.trim().toLowerCase();
    const uid = `local_${crypto.randomUUID()}`;

    const { data, error } = await supabase
      .from('users')
      .insert({
        uid,
        username: normalizedUsername,
        email: params.email ? params.email.trim().toLowerCase() : null,
        password_hash: params.passwordHash,
        role: params.role,
        full_name: params.fullName.trim() || normalizedUsername,
      })
      .select('*');
    if (error) throw error;

    const user = mapUser((data as SupaUserRow[])[0]);
    await supaEnsureUserStarterRecords(user.id, user.fullName);
    return user;
  } catch (error) {
    console.error('Supabase createPasswordUser failed:', error);
    throw new Error('No se pudo crear la cuenta de usuario.', { cause: error });
  }
}

export async function supaClaimFirstAdminAccount(params: {
  username: string;
  passwordHash: string;
  fullName: string;
}) {
  try {
    const supabase = getSupabaseAdmin();
    const { data: existingAdmins, error: adminErr } = await supabase
      .from('users')
      .select('id')
      .eq('role', 'admin')
      .limit(1);
    if (adminErr) throw adminErr;

    if ((existingAdmins?.length ?? 0) > 0) {
      return { conflict: true as const, user: null };
    }

    const normalizedUsername = params.username.trim().toLowerCase();
    const { data: existingName, error: nameErr } = await supabase
      .from('users')
      .select('id')
      .eq('username', normalizedUsername)
      .limit(1);
    if (nameErr) throw nameErr;

    if (existingName && existingName[0]) {
      const { data: updated, error: updErr } = await supabase
        .from('users')
        .update({
          role: 'admin',
          password_hash: params.passwordHash,
          full_name: params.fullName.trim() || normalizedUsername,
        })
        .eq('id', existingName[0].id)
        .select('*');
      if (updErr) throw updErr;
      return { conflict: false as const, user: mapUser((updated as SupaUserRow[])[0]) };
    }

    const uid = `admin_${crypto.randomUUID()}`;
    const { data: inserted, error: insErr } = await supabase
      .from('users')
      .insert({
        uid,
        username: normalizedUsername,
        password_hash: params.passwordHash,
        role: 'admin',
        full_name: params.fullName.trim() || 'Administrador',
      })
      .select('*');
    if (insErr) throw insErr;

    return { conflict: false as const, user: mapUser((inserted as SupaUserRow[])[0]) };
  } catch (error) {
    console.error('Supabase claimFirstAdminAccount failed:', error);
    throw new Error('No se pudo registrar la cuenta administradora.', { cause: error });
  }
}

export async function supaGetUserAccountOverview(userId: number) {
  try {
    const supabase = getSupabaseAdmin();
    const [userRes, subRes, bandRes, profileRes, orderRes] = await Promise.all([
      supabase.from('users').select('*').eq('id', userId).limit(1),
      supabase.from('subscriptions').select('*').eq('user_id', userId).limit(1),
      supabase
        .from('wristbands')
        .select('*')
        .eq('assigned_user_id', userId)
        .order('assigned_at', { ascending: false }),
      supabase.from('medical_profiles').select('*').eq('user_id', userId).limit(1),
      supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
    ]);

    if (userRes.error) throw userRes.error;
    if (subRes.error) throw subRes.error;
    if (bandRes.error) throw bandRes.error;
    if (profileRes.error) throw profileRes.error;
    if (orderRes.error) throw orderRes.error;

    const rawUser = (userRes.data as SupaUserRow[] | null)?.[0];
    if (!rawUser) return null;
    const user = mapUser(rawUser);

    const rawSub = (subRes.data as SupaSubscriptionRow[] | null)?.[0];
    const rawProfile = (profileRes.data as SupaMedicalProfileRow[] | null)?.[0];

    return {
      user: {
        id: user.id,
        uid: user.uid,
        username: user.username,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
      },
      subscription: rawSub ? mapSubscription(rawSub) : null,
      wristbands: ((bandRes.data as SupaWristbandRow[] | null) ?? []).map(mapWristband),
      orders: ((orderRes.data as SupaOrderRow[] | null) ?? []).map(mapOrder),
      medicalProfile: rawProfile
        ? {
            fullName: rawProfile.full_name,
            age: rawProfile.age,
            conditionSummary: rawProfile.condition_summary,
            bloodType: rawProfile.blood_type,
            allergies: safeJsonArray(rawProfile.allergies),
            medications: safeJsonArray(rawProfile.medications),
            calmProtocol: safeJsonArray(rawProfile.calm_protocol),
            emergencyContactName: rawProfile.emergency_contact_name,
            emergencyContactRelation: rawProfile.emergency_contact_relation,
            emergencyPhone: rawProfile.emergency_phone,
            isPaused: rawProfile.is_paused,
            updatedAt: new Date(rawProfile.updated_at),
          }
        : null,
    };
  } catch (error) {
    console.error('Supabase getUserAccountOverview failed:', error);
    throw new Error('No se pudo cargar la información de tu cuenta.', { cause: error });
  }
}

export async function supaAutoAssignAvailableWristbandToUser(
  userId: number,
  orderId?: number
): Promise<string | null> {
  try {
    const supabase = getSupabaseAdmin();

    if (orderId !== undefined) {
      const { data: orderRows, error: ordErr } = await supabase
        .from('orders')
        .select('id, assigned_wristband_code')
        .eq('id', orderId)
        .limit(1);
      if (ordErr) throw ordErr;
      const ord = (orderRows as Array<{ id: number; assigned_wristband_code: string | null }> | null)?.[0];
      if (ord?.assigned_wristband_code) {
        return null;
      }
    } else {
      const { data: existingBands, error: existingErr } = await supabase
        .from('wristbands')
        .select('id')
        .eq('assigned_user_id', userId)
        .limit(1);
      if (existingErr) throw existingErr;
      if (existingBands && existingBands.length > 0) {
        return null;
      }
    }

    const nowIso = new Date().toISOString();
    let assignedCode: string | null = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      const { data: availRows, error: availErr } = await supabase
        .from('wristbands')
        .select('id, code')
        .eq('status', 'available')
        .is('assigned_user_id', null)
        .order('id', { ascending: true })
        .limit(1);
      if (availErr) throw availErr;

      const candidate = (availRows as Array<{ id: number; code: string }> | null)?.[0];
      if (!candidate) {
        return null;
      }

      const { data: claimedRows, error: claimErr } = await supabase
        .from('wristbands')
        .update({
          status: 'assigned',
          assigned_user_id: userId,
          assigned_at: nowIso,
        })
        .eq('id', candidate.id)
        .eq('status', 'available')
        .is('assigned_user_id', null)
        .select('code');
      if (claimErr) throw claimErr;

      if (claimedRows && claimedRows.length > 0) {
        assignedCode = (claimedRows[0] as { code: string }).code;
        break;
      }
    }

    if (!assignedCode) {
      return null;
    }

    if (orderId !== undefined) {
      await supabase
        .from('orders')
        .update({
          assigned_wristband_code: assignedCode,
          order_status: 'assigned',
        })
        .eq('id', orderId)
        .is('assigned_wristband_code', null);
    } else {
      const { data: openOrders } = await supabase
        .from('orders')
        .select('id')
        .eq('user_id', userId)
        .is('assigned_wristband_code', null)
        .order('created_at', { ascending: false })
        .limit(1);
      const targetOrderId = (openOrders as Array<{ id: number }> | null)?.[0]?.id;
      if (targetOrderId) {
        await supabase
          .from('orders')
          .update({
            assigned_wristband_code: assignedCode,
            order_status: 'assigned',
          })
          .eq('id', targetOrderId)
          .is('assigned_wristband_code', null);
      }
    }

    return assignedCode;
  } catch (error) {
    console.error('Supabase autoAssignAvailableWristbandToUser failed:', error);
    return null;
  }
}

export async function supaActivateOrRenewSubscription(
  userId: number,
  planId: ServerPlanId,
  options?: { skipAutoAssign?: boolean }
) {
  try {
    const supabase = getSupabaseAdmin();
    const plan = PLAN_CATALOG[planId] ?? PLAN_CATALOG.monthly;
    const now = new Date();
    const periodEnd = addMonths(now, plan.months);

    const { data, error } = await supabase
      .from('subscriptions')
      .upsert(
        {
          user_id: userId,
          plan_id: planId,
          billing_cycle_months: plan.months,
          amount_cents: plan.priceCents,
          status: 'active',
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
          last_paid_at: now.toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select('*');

    if (error) throw error;
    const subscription = mapSubscription((data as SupaSubscriptionRow[])[0]);
    const assignedWristbandCode = options?.skipAutoAssign
      ? null
      : await supaAutoAssignAvailableWristbandToUser(userId);

    return { subscription, assignedWristbandCode };
  } catch (error) {
    console.error('Supabase activateOrRenewSubscription failed:', error);
    throw new Error('No se pudo actualizar la suscripción.', { cause: error });
  }
}

export async function supaCreateOrderRecord(params: {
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
  try {
    const supabase = getSupabaseAdmin();
    const plan = PLAN_CATALOG[params.planId] ?? PLAN_CATALOG.monthly;
    const totalCents = HARDWARE_PRICE_CENTS + plan.priceCents;
    const nowIso = new Date().toISOString();
    const orderCode = generateRandomCode('HMN', 6);

    const { data, error } = await supabase
      .from('orders')
      .insert({
        order_code: orderCode,
        user_id: params.userId,
        customer_name: params.customerName.trim(),
        email: params.email.trim().toLowerCase(),
        phone: params.phone.trim(),
        address: params.address.trim(),
        profile_type: params.profileType,
        color: params.color,
        size: params.size,
        plan_id: params.planId,
        hardware_price_cents: HARDWARE_PRICE_CENTS,
        plan_price_cents: plan.priceCents,
        total_cents: totalCents,
        payment_status: params.payNow ? 'paid' : 'pending',
        paid_at: params.payNow ? nowIso : null,
        order_status: 'pending',
      })
      .select('*');

    if (error) throw error;
    const order = mapOrder((data as SupaOrderRow[])[0]);

    if (params.userId && params.payNow) {
      await supaActivateOrRenewSubscription(params.userId, params.planId, {
        skipAutoAssign: true,
      });
      const assignedCode = await supaAutoAssignAvailableWristbandToUser(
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
    console.error('Supabase createOrderRecord failed:', error);
    throw new Error('No se pudo registrar el pedido.', { cause: error });
  }
}

export async function supaClaimWristbandForUser(userId: number, rawCode: string) {
  try {
    const supabase = getSupabaseAdmin();
    const normalizedCode = rawCode.trim().toUpperCase();
    const { data: existingRows, error: findErr } = await supabase
      .from('wristbands')
      .select('*')
      .eq('code', normalizedCode)
      .limit(1);
    if (findErr) throw findErr;

    const band = (existingRows as SupaWristbandRow[] | null)?.[0];
    if (!band) {
      return { ok: false as const, reason: 'not_found' as const };
    }
    if (band.assigned_user_id === userId) {
      return { ok: true as const, wristband: mapWristband(band) };
    }
    if (band.status !== 'available' || band.assigned_user_id !== null) {
      return { ok: false as const, reason: 'already_assigned' as const };
    }

    const { data: updatedRows, error: updErr } = await supabase
      .from('wristbands')
      .update({
        status: 'assigned',
        assigned_user_id: userId,
        assigned_at: new Date().toISOString(),
      })
      .eq('id', band.id)
      .eq('status', 'available')
      .select('*');
    if (updErr) throw updErr;

    const updated = (updatedRows as SupaWristbandRow[] | null)?.[0];
    if (!updated) {
      return { ok: false as const, reason: 'already_assigned' as const };
    }

    return { ok: true as const, wristband: mapWristband(updated) };
  } catch (error) {
    console.error('Supabase claimWristbandForUser failed:', error);
    throw new Error('No se pudo vincular el código de la pulsera.', { cause: error });
  }
}

export async function supaUpdateMedicalProfileForUser(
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
  try {
    const supabase = getSupabaseAdmin();
    const nowIso = new Date().toISOString();

    const { data, error } = await supabase
      .from('medical_profiles')
      .upsert(
        {
          user_id: userId,
          full_name: payload.fullName.trim(),
          age: Math.max(0, Math.min(120, Math.round(payload.age))),
          condition_summary: payload.conditionSummary.trim(),
          blood_type: payload.bloodType.trim() || 'O+',
          allergies: JSON.stringify(payload.allergies.map((s) => s.trim()).filter(Boolean)),
          medications: JSON.stringify(
            payload.medications.map((s) => s.trim()).filter(Boolean)
          ),
          calm_protocol: JSON.stringify(
            payload.calmProtocol.map((s) => s.trim()).filter(Boolean)
          ),
          emergency_contact_name: payload.emergencyContactName.trim(),
          emergency_contact_relation:
            payload.emergencyContactRelation.trim() || 'Familiar',
          emergency_phone: payload.emergencyPhone.trim(),
          is_paused: Boolean(payload.isPaused),
          updated_at: nowIso,
        },
        { onConflict: 'user_id' }
      )
      .select('*');

    if (error) throw error;
    const row = (data as SupaMedicalProfileRow[])[0];
    return {
      fullName: row.full_name,
      age: row.age,
      conditionSummary: row.condition_summary,
      bloodType: row.blood_type,
      allergies: safeJsonArray(row.allergies),
      medications: safeJsonArray(row.medications),
      calmProtocol: safeJsonArray(row.calm_protocol),
      emergencyContactName: row.emergency_contact_name,
      emergencyContactRelation: row.emergency_contact_relation,
      emergencyPhone: row.emergency_phone,
      isPaused: row.is_paused,
      updatedAt: new Date(row.updated_at),
    };
  } catch (error) {
    console.error('Supabase updateMedicalProfileForUser failed:', error);
    throw new Error('No se pudo guardar la ficha médica.', { cause: error });
  }
}

export async function supaGetPublicQrPayload(rawCode: string) {
  try {
    const supabase = getSupabaseAdmin();
    const normalizedCode = rawCode.trim().toUpperCase();

    const { data: bandRows, error: bandErr } = await supabase
      .from('wristbands')
      .select('*')
      .eq('code', normalizedCode)
      .limit(1);
    if (bandErr) throw bandErr;

    const band = (bandRows as SupaWristbandRow[] | null)?.[0];
    if (!band) {
      return { found: false as const, code: normalizedCode };
    }

    if (band.status === 'available' || !band.assigned_user_id) {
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

    const [profileRes, subRes] = await Promise.all([
      supabase
        .from('medical_profiles')
        .select('*')
        .eq('user_id', band.assigned_user_id)
        .limit(1),
      supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', band.assigned_user_id)
        .limit(1),
    ]);

    if (profileRes.error) throw profileRes.error;
    if (subRes.error) throw subRes.error;

    const profile = (profileRes.data as SupaMedicalProfileRow[] | null)?.[0];
    const sub = (subRes.data as SupaSubscriptionRow[] | null)?.[0];

    if (profile?.is_paused) {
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
      (!sub.current_period_end || new Date(sub.current_period_end) >= now);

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
            fullName: profile.full_name || '',
            age: profile.age,
            conditionSummary: profile.condition_summary || '',
            bloodType: profile.blood_type || '',
            allergies: safeJsonArray(profile.allergies),
            medications: safeJsonArray(profile.medications),
            calmProtocol: safeJsonArray(profile.calm_protocol),
            emergencyContactName: profile.emergency_contact_name || '',
            emergencyContactRelation: profile.emergency_contact_relation || '',
            emergencyPhone: profile.emergency_phone || '',
            updatedAt: new Date(profile.updated_at),
          }
        : null,
    };
  } catch (error) {
    console.error('Supabase getPublicQrPayload failed:', error);
    throw new Error('No se pudo consultar el código QR.', { cause: error });
  }
}

export async function supaGenerateWristbandBatch(params: {
  count: number;
  color: string;
  size: string;
}) {
  try {
    const supabase = getSupabaseAdmin();
    const safeCount = Math.max(1, Math.min(100, Math.round(params.count)));

    const { data: maxRows, error: maxErr } = await supabase
      .from('wristbands')
      .select('batch_number')
      .order('batch_number', { ascending: false })
      .limit(1);
    if (maxErr) throw maxErr;

    const nextBatch = ((maxRows as Array<{ batch_number: number }> | null)?.[0]?.batch_number ?? 0) + 1;

    const { data: existingRows, error: codeErr } = await supabase
      .from('wristbands')
      .select('code');
    if (codeErr) throw codeErr;

    const existingSet = new Set(
      ((existingRows as Array<{ code: string }> | null) ?? []).map((r) => r.code)
    );

    const values: Array<{
      code: string;
      batch_number: number;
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
          batch_number: nextBatch,
          status: 'available',
          color: params.color,
          size: params.size,
        });
      }
    }

    const { data: insertedRows, error: insErr } = await supabase
      .from('wristbands')
      .insert(values)
      .select('*');
    if (insErr) throw insErr;

    const mapped = ((insertedRows as SupaWristbandRow[] | null) ?? []).map(mapWristband);
    return {
      batchNumber: nextBatch,
      wristbands: mapped,
      created: mapped,
    };
  } catch (error) {
    console.error('Supabase generateWristbandBatch failed:', error);
    throw new Error('No se pudo generar el lote de pulseras QR.', { cause: error });
  }
}

export async function supaGetAdminDashboardData() {
  try {
    const supabase = getSupabaseAdmin();
    const [ordersRes, subsRes, bandsRes, usersRes, profilesRes] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase
        .from('subscriptions')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase.from('wristbands').select('*').order('id', { ascending: false }),
      supabase
        .from('users')
        .select('id, username, email, full_name, role, created_at')
        .order('created_at', { ascending: false }),
      supabase.from('medical_profiles').select('*'),
    ]);

    if (ordersRes.error) throw ordersRes.error;
    if (subsRes.error) throw subsRes.error;
    if (bandsRes.error) throw bandsRes.error;
    if (usersRes.error) throw usersRes.error;
    if (profilesRes.error) throw profilesRes.error;

    const allOrders = ((ordersRes.data as SupaOrderRow[] | null) ?? []).map(mapOrder);
    const allSubs = ((subsRes.data as SupaSubscriptionRow[] | null) ?? []).map(
      mapSubscription
    );
    const allBands = ((bandsRes.data as SupaWristbandRow[] | null) ?? []).map(
      mapWristband
    );
    const allProfiles = (profilesRes.data as SupaMedicalProfileRow[] | null) ?? [];
    const allUsers = (
      (usersRes.data as Array<{
        id: number;
        username: string;
        email: string | null;
        full_name: string;
        role: string;
        created_at: string;
      }> | null) ?? []
    ).map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email,
      fullName: u.full_name,
      role: u.role,
      createdAt: new Date(u.created_at),
    }));

    const customerUsers = allUsers.filter((u) => u.role !== 'admin');
    const customerUserIds = new Set(customerUsers.map((u) => u.id));
    const customerSubs = allSubs.filter((s) => customerUserIds.has(s.userId));

    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const subByUserMap = new Map(customerSubs.map((s) => [s.userId, s]));
    const profileByUserMap = new Map(allProfiles.map((p) => [p.user_id, p]));

    const paidOrders = allOrders.filter((o) => o.paymentStatus === 'paid');
    const pendingOrders = allOrders.filter((o) => o.paymentStatus !== 'paid');
    const activeSubscriptions = customerSubs.filter((s) => s.status === 'active');

    const paidIdentitySet = new Set<string>();
    for (const o of paidOrders) {
      paidIdentitySet.add(o.userId ? `u:${o.userId}` : `e:${o.email.toLowerCase()}`);
    }
    for (const s of activeSubscriptions) {
      paidIdentitySet.add(`u:${s.userId}`);
    }

    const orderRevenueCents = paidOrders.reduce((acc, o) => acc + o.totalCents, 0);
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
            (mp.full_name.trim() ||
              mp.condition_summary.trim() ||
              mp.blood_type.trim() ||
              mp.emergency_contact_name.trim() ||
              mp.emergency_phone.trim() ||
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
                fullName: mp.full_name,
                bloodType: mp.blood_type,
                emergencyContactName: mp.emergency_contact_name,
                emergencyPhone: mp.emergency_phone,
                isPaused: mp.is_paused,
              }
            : null,
        };
      }),
    };
  } catch (error) {
    console.error('Supabase getAdminDashboardData failed:', error);
    throw new Error('No se pudieron cargar las métricas del panel administrador.', {
      cause: error,
    });
  }
}

export async function supaAdminAssignWristbandToOrder(
  orderId: number,
  rawCode: string
) {
  try {
    const supabase = getSupabaseAdmin();
    const normalizedCode = rawCode.trim().toUpperCase();

    const [orderRes, bandRes] = await Promise.all([
      supabase.from('orders').select('*').eq('id', orderId).limit(1),
      supabase.from('wristbands').select('*').eq('code', normalizedCode).limit(1),
    ]);

    if (orderRes.error) throw orderRes.error;
    if (bandRes.error) throw bandRes.error;

    const order = (orderRes.data as SupaOrderRow[] | null)?.[0];
    const band = (bandRes.data as SupaWristbandRow[] | null)?.[0];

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

    const { error: bandUpdErr } = await supabase
      .from('wristbands')
      .update({
        status: 'assigned',
        assigned_user_id: order.user_id,
        assigned_at: new Date().toISOString(),
      })
      .eq('id', band.id)
      .eq('status', 'available');
    if (bandUpdErr) throw bandUpdErr;

    const { data: updatedOrderRows, error: ordUpdErr } = await supabase
      .from('orders')
      .update({
        assigned_wristband_code: band.code,
        order_status: 'assigned',
      })
      .eq('id', order.id)
      .select('*');
    if (ordUpdErr) throw ordUpdErr;

    return { ok: true as const, order: mapOrder((updatedOrderRows as SupaOrderRow[])[0]) };
  } catch (error) {
    console.error('Supabase adminAssignWristbandToOrder failed:', error);
    throw new Error('No se pudo asignar la pulsera al pedido.', { cause: error });
  }
}

export async function supaAdminUpdateOrderPayment(
  orderId: number,
  paymentStatus: 'paid' | 'pending'
) {
  try {
    const supabase = getSupabaseAdmin();
    const { data: existingRows, error: findErr } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .limit(1);
    if (findErr) throw findErr;

    const existing = (existingRows as SupaOrderRow[] | null)?.[0];
    if (!existing) return null;

    const nowIso = new Date().toISOString();
    const { data: updatedRows, error: updErr } = await supabase
      .from('orders')
      .update({
        payment_status: paymentStatus,
        paid_at: paymentStatus === 'paid' ? nowIso : null,
      })
      .eq('id', orderId)
      .select('*');
    if (updErr) throw updErr;

    const order = mapOrder((updatedRows as SupaOrderRow[])[0]);

    if (paymentStatus === 'paid' && existing.user_id) {
      const planId =
        existing.plan_id in PLAN_CATALOG
          ? (existing.plan_id as ServerPlanId)
          : 'monthly';
      await supaActivateOrRenewSubscription(existing.user_id, planId, {
        skipAutoAssign: true,
      });
      if (!order.assignedWristbandCode) {
        const assignedCode = await supaAutoAssignAvailableWristbandToUser(
          existing.user_id,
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
    console.error('Supabase adminUpdateOrderPayment failed:', error);
    throw new Error('No se pudo actualizar el estado de pago.', { cause: error });
  }
}

export async function supaAdminToggleWristbandStatus(
  wristbandId: number,
  status: 'available' | 'paused'
) {
  try {
    const supabase = getSupabaseAdmin();
    const payload =
      status === 'available'
        ? { status: 'available', assigned_user_id: null, assigned_at: null }
        : { status: 'paused' };

    const { data, error } = await supabase
      .from('wristbands')
      .update(payload)
      .eq('id', wristbandId)
      .select('*');
    if (error) throw error;

    const row = (data as SupaWristbandRow[] | null)?.[0];
    return row ? mapWristband(row) : null;
  } catch (error) {
    console.error('Supabase adminToggleWristbandStatus failed:', error);
    throw new Error('No se pudo actualizar el estado de la pulsera.', { cause: error });
  }
}

export async function supaAdminUpdateSubscriptionStatus(
  subscriptionId: number,
  status: 'active' | 'past_due' | 'pending'
) {
  try {
    const supabase = getSupabaseAdmin();
    const { data: existingRows, error: findErr } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('id', subscriptionId)
      .limit(1);
    if (findErr) throw findErr;

    const existing = (existingRows as SupaSubscriptionRow[] | null)?.[0];
    if (!existing) return null;

    const now = new Date();
    const { data: updatedRows, error: updErr } = await supabase
      .from('subscriptions')
      .update({
        status,
        ...(status === 'active'
          ? {
              current_period_start: now.toISOString(),
              current_period_end: addMonths(
                now,
                existing.billing_cycle_months || 1
              ).toISOString(),
              last_paid_at: now.toISOString(),
            }
          : {}),
      })
      .eq('id', subscriptionId)
      .select('*');
    if (updErr) throw updErr;

    const row = (updatedRows as SupaSubscriptionRow[] | null)?.[0];
    if (row && status === 'active') {
      await supaAutoAssignAvailableWristbandToUser(row.user_id);
    }
    return row ? mapSubscription(row) : null;
  } catch (error) {
    console.error('Supabase adminUpdateSubscriptionStatus failed:', error);
    throw new Error('No se pudo actualizar la suscripción.', { cause: error });
  }
}
