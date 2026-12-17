import express, { type Express } from 'express';
import {
  PLAN_CATALOG,
  type ServerPlanId,
  activateOrRenewSubscription,
  adminAssignWristbandToOrder,
  adminToggleWristbandStatus,
  adminUpdateOrderPayment,
  adminUpdateSubscriptionStatus,
  claimFirstAdminAccount,
  claimWristbandForUser,
  createOrderRecord,
  createPasswordUser,
  ensureEnvAdminUser,
  findUserByUsername,
  generateWristbandBatch,
  getAdminDashboardData,
  getPublicQrPayload,
  getUserAccountOverview,
  hasAnyAdminUser,
  isSupabaseConfigured,
  supaClaimFirstAdminWithSupabaseAuth,
  supaLoginWithSupabaseAuth,
  supaRegisterWithSupabaseAuth,
  updateMedicalProfileForUser,
} from '../db/repository.ts';
import {
  type AuthRequest,
  hashPassword,
  issueSessionToken,
  optionalAuth,
  requireAdmin,
  requireAuth,
  verifyEnvAdminPasscode,
  verifyPassword,
} from '../middleware/auth.ts';

export function createApiApp(): Express {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Check whether an admin account or server passcode has already been claimed/configured
  app.get('/api/auth/admin/status', async (_req, res) => {
    try {
      const claimed = await hasAnyAdminUser();
      const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
      res.json({ claimed, envPasscodeConfigured });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al consultar estado';
      res.status(500).json({ error: msg });
    }
  });

  // Simple username + password registration (uses Supabase Auth when configured)
  app.post('/api/auth/register', async (req, res) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';

      if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) {
        res.status(400).json({
          error: 'El usuario debe tener entre 3 y 32 caracteres (letras, números o ._-).',
        });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({
          error: 'La contraseña debe tener al menos 6 caracteres.',
        });
        return;
      }

      if (isSupabaseConfigured()) {
        const outcome = await supaRegisterWithSupabaseAuth({
          username,
          password,
          fullName: fullName || username,
        });
        if (!outcome.ok) {
          res.status(409).json({ error: 'Ese nombre de usuario ya está registrado.' });
          return;
        }
        res.status(201).json({
          token: outcome.token,
          user: {
            id: outcome.user.id,
            uid: outcome.user.uid,
            username: outcome.user.username,
            email: outcome.user.email,
            role: outcome.user.role,
            fullName: outcome.user.fullName,
          },
        });
        return;
      }

      const existing = await findUserByUsername(username);
      if (existing) {
        res.status(409).json({ error: 'Ese nombre de usuario ya está registrado.' });
        return;
      }

      const passwordHash = await hashPassword(password);
      const user = await createPasswordUser({
        username,
        passwordHash,
        fullName: fullName || username,
        role: 'customer',
      });

      const token = issueSessionToken({
        id: user.id,
        uid: user.uid,
        role: user.role,
      });

      res.status(201).json({
        token,
        user: {
          id: user.id,
          uid: user.uid,
          username: user.username,
          email: user.email,
          role: user.role,
          fullName: user.fullName,
        },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al registrar usuario';
      res.status(500).json({ error: msg });
    }
  });

  // Username + password login (uses Supabase Auth when configured)
  app.post('/api/auth/login', async (req, res) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!username || !password) {
        res.status(400).json({ error: 'Ingresa tu usuario y contraseña.' });
        return;
      }

      if (isSupabaseConfigured()) {
        const outcome = await supaLoginWithSupabaseAuth({
          username,
          password,
          requireAdminRole: false,
        });
        if (!outcome.ok) {
          res.status(outcome.status).json({ error: outcome.error });
          return;
        }
        res.json({
          token: outcome.token,
          user: {
            id: outcome.user.id,
            uid: outcome.user.uid,
            username: outcome.user.username,
            email: outcome.user.email,
            role: outcome.user.role,
            fullName: outcome.user.fullName,
          },
        });
        return;
      }

      const user = await findUserByUsername(username);
      if (!user || !user.passwordHash) {
        res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
        return;
      }

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
        return;
      }

      const token = issueSessionToken({
        id: user.id,
        uid: user.uid,
        role: user.role,
      });

      res.json({
        token,
        user: {
          id: user.id,
          uid: user.uid,
          username: user.username,
          email: user.email,
          role: user.role,
          fullName: user.fullName,
        },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al iniciar sesión';
      res.status(500).json({ error: msg });
    }
  });

  // Dedicated administrator-only login endpoint (for /admin route)
  app.post('/api/auth/admin/login', async (req, res) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!username || !password) {
        res.status(400).json({ error: 'Ingresa tu usuario y contraseña de administrador.' });
        return;
      }

      if (isSupabaseConfigured()) {
        const outcome = await supaLoginWithSupabaseAuth({
          username,
          password,
          requireAdminRole: true,
        });
        if (!outcome.ok) {
          res.status(outcome.status).json({ error: outcome.error });
          return;
        }
        res.json({
          token: outcome.token,
          user: {
            id: outcome.user.id,
            uid: outcome.user.uid,
            username: outcome.user.username,
            email: outcome.user.email,
            role: outcome.user.role,
            fullName: outcome.user.fullName,
          },
        });
        return;
      }

      const user = await findUserByUsername(username);
      if (!user || !user.passwordHash) {
        res.status(401).json({ error: 'Credenciales de administrador incorrectas.' });
        return;
      }

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        res.status(401).json({ error: 'Credenciales de administrador incorrectas.' });
        return;
      }

      if (user.role !== 'admin') {
        res.status(403).json({
          error: 'Esta cuenta pertenece a un cliente y no tiene acceso de administrador.',
        });
        return;
      }

      const token = issueSessionToken({
        id: user.id,
        uid: user.uid,
        role: user.role,
      });

      res.json({
        token,
        user: {
          id: user.id,
          uid: user.uid,
          username: user.username,
          email: user.email,
          role: user.role,
          fullName: user.fullName,
        },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al iniciar sesión';
      res.status(500).json({ error: msg });
    }
  });

  // First-run admin claim route (locks permanently once claimed or when ADMIN_PASSCODE is set)
  app.post('/api/auth/admin/claim', async (req, res) => {
    try {
      if (process.env.ADMIN_PASSCODE?.trim()) {
        res.status(403).json({
          error: 'El acceso administrador ya está configurado mediante variable de servidor.',
        });
        return;
      }

      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';

      if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) {
        res.status(400).json({
          error: 'El usuario administrador debe tener entre 3 y 32 caracteres válidos.',
        });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({
          error: 'La contraseña de administrador debe tener al menos 8 caracteres.',
        });
        return;
      }

      if (isSupabaseConfigured()) {
        const outcome = await supaClaimFirstAdminWithSupabaseAuth({
          username,
          password,
          fullName: fullName || 'Administrador',
        });
        if (outcome.conflict || !outcome.user || !outcome.token) {
          res.status(409).json({
            error: 'La cuenta administradora ya fue reclamada. Inicia sesión con ella.',
          });
          return;
        }
        res.status(201).json({
          token: outcome.token,
          user: {
            id: outcome.user.id,
            uid: outcome.user.uid,
            username: outcome.user.username,
            email: outcome.user.email,
            role: outcome.user.role,
            fullName: outcome.user.fullName,
          },
        });
        return;
      }

      const passwordHash = await hashPassword(password);
      const outcome = await claimFirstAdminAccount({
        username,
        passwordHash,
        fullName: fullName || 'Administrador',
      });

      if (outcome.conflict || !outcome.user) {
        res.status(409).json({
          error: 'La cuenta administradora ya fue reclamada. Inicia sesión con ella.',
        });
        return;
      }

      const token = issueSessionToken({
        id: outcome.user.id,
        uid: outcome.user.uid,
        role: outcome.user.role,
      });

      res.status(201).json({
        token,
        user: {
          id: outcome.user.id,
          uid: outcome.user.uid,
          username: outcome.user.username,
          email: outcome.user.email,
          role: outcome.user.role,
          fullName: outcome.user.fullName,
        },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al configurar administrador';
      res.status(500).json({ error: msg });
    }
  });

  // Server passcode login when ADMIN_PASSCODE env var is configured
  app.post('/api/auth/admin/passcode', async (req, res) => {
    try {
      const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
      if (!verifyEnvAdminPasscode(passcode)) {
        res.status(401).json({ error: 'Código de administrador inválido.' });
        return;
      }

      const adminUser = await ensureEnvAdminUser();

      const token = issueSessionToken({
        id: adminUser.id,
        uid: adminUser.uid,
        role: 'admin',
      });

      res.json({
        token,
        user: {
          id: adminUser.id,
          uid: adminUser.uid,
          username: adminUser.username,
          email: adminUser.email,
          role: 'admin',
          fullName: adminUser.fullName,
        },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error de autenticación';
      res.status(500).json({ error: msg });
    }
  });

  // Authenticated customer account overview
  app.get('/api/account/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const overview = await getUserAccountOverview(req.authUser!.id);
      if (!overview) {
        res.status(404).json({ error: 'Usuario no encontrado.' });
        return;
      }
      res.json(overview);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al cargar cuenta';
      res.status(500).json({ error: msg });
    }
  });

  // Link a pre-printed wristband code (e.g., HMN-XXXXXX) to the authenticated customer
  app.post('/api/account/claim-wristband', requireAuth, async (req: AuthRequest, res) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
      if (!/^HMN-[A-Z0-9]{4,12}$/.test(code)) {
        res.status(400).json({
          error: 'Formato inválido. El código debe verse como HMN-XXXXXX.',
        });
        return;
      }

      const result = await claimWristbandForUser(req.authUser!.id, code);
      if (!result.ok) {
        if (result.reason === 'not_found') {
          res.status(404).json({
            error: 'No encontramos esa pulsera en el inventario impreso.',
          });
          return;
        }
        res.status(409).json({
          error: 'Esta pulsera ya fue asignada o se encuentra pausada.',
        });
        return;
      }

      res.json({ wristband: result.wristband });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al vincular pulsera';
      res.status(500).json({ error: msg });
    }
  });

  // Save authenticated customer's medical profile
  app.put('/api/account/medical-profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body ?? {};
      const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
      const rawAge = Number(body.age ?? 0);
      const age =
        Number.isFinite(rawAge) && rawAge >= 0 && rawAge <= 120
          ? Math.round(rawAge)
          : 0;
      const conditionSummary =
        typeof body.conditionSummary === 'string' ? body.conditionSummary.trim() : '';
      const bloodType = typeof body.bloodType === 'string' ? body.bloodType.trim() : '';
      const allergies = Array.isArray(body.allergies) ? body.allergies.map(String) : [];
      const medications = Array.isArray(body.medications)
        ? body.medications.map(String)
        : [];
      const calmProtocol = Array.isArray(body.calmProtocol)
        ? body.calmProtocol.map(String)
        : [];
      const emergencyContactName =
        typeof body.emergencyContactName === 'string'
          ? body.emergencyContactName.trim()
          : '';
      const emergencyContactRelation =
        typeof body.emergencyContactRelation === 'string'
          ? body.emergencyContactRelation.trim()
          : '';
      const emergencyPhone =
        typeof body.emergencyPhone === 'string' ? body.emergencyPhone.trim() : '';
      const isPaused = Boolean(body.isPaused);

      const updated = await updateMedicalProfileForUser(req.authUser!.id, {
        fullName,
        age,
        conditionSummary,
        bloodType,
        allergies,
        medications,
        calmProtocol,
        emergencyContactName,
        emergencyContactRelation,
        emergencyPhone,
        isPaused,
      });

      res.json({ medicalProfile: updated });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al guardar ficha médica';
      res.status(500).json({ error: msg });
    }
  });

  // Activate or renew user's subscription
  app.post('/api/account/subscription/pay', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rawPlanId = typeof req.body?.planId === 'string' ? req.body.planId : 'monthly';
      if (!(rawPlanId in PLAN_CATALOG)) {
        res.status(400).json({ error: 'Plan de suscripción no válido.' });
        return;
      }

      const { subscription, assignedWristbandCode } =
        await activateOrRenewSubscription(
          req.authUser!.id,
          rawPlanId as ServerPlanId
        );
      res.json({ subscription, assignedWristbandCode });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al procesar suscripción';
      res.status(500).json({ error: msg });
    }
  });

  // Submit a wristband order (guest or authenticated user)
  app.post('/api/orders', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body ?? {};
      const customerName =
        typeof body.customerName === 'string' ? body.customerName.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const address = typeof body.address === 'string' ? body.address.trim() : '';
      const profileType =
        typeof body.profileType === 'string' ? body.profileType : 'senior';
      const color = typeof body.color === 'string' ? body.color : 'black';
      const size = typeof body.size === 'string' ? body.size : 'standard';
      const rawPlanId = typeof body.planId === 'string' ? body.planId : 'monthly';
      const payNow = Boolean(body.payNow);

      if (!customerName || !email.includes('@') || phone.length < 7 || !address) {
        res.status(400).json({
          error: 'Completa nombre, correo válido, teléfono y dirección de envío.',
        });
        return;
      }

      const planId: ServerPlanId =
        rawPlanId in PLAN_CATALOG ? (rawPlanId as ServerPlanId) : 'monthly';

      const order = await createOrderRecord({
        userId: req.authUser?.id ?? null,
        customerName,
        email,
        phone,
        address,
        profileType,
        color,
        size,
        planId,
        payNow,
      });

      res.status(201).json({ order });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al crear pedido';
      res.status(500).json({ error: msg });
    }
  });

  // Public QR code lookup when scanning /?qr=HMN-XXXXXX
  app.get('/api/qr/:code', async (req, res) => {
    try {
      const code = String(req.params.code || '').trim().toUpperCase();
      if (!code || code.length > 24) {
        res.status(400).json({ error: 'Código inválido.' });
        return;
      }
      const payload = await getPublicQrPayload(code);
      res.json(payload);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error al consultar QR';
      res.status(500).json({ error: msg });
    }
  });

  // ---------------- ADMIN ROUTES ----------------
  app.get(
    '/api/admin/dashboard',
    requireAuth,
    requireAdmin,
    async (_req, res) => {
      try {
        const data = await getAdminDashboardData();
        res.json(data);
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : 'Error al cargar panel administrador';
        res.status(500).json({ error: msg });
      }
    }
  );

  app.post(
    '/api/admin/wristbands/batch',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const count = Number(req.body?.count ?? 50);
        const color = typeof req.body?.color === 'string' ? req.body.color : 'black';
        const size = typeof req.body?.size === 'string' ? req.body.size : 'standard';

        if (!Number.isFinite(count) || count < 1 || count > 100) {
          res.status(400).json({ error: 'El lote debe ser de 1 a 100 pulseras.' });
          return;
        }

        const result = await generateWristbandBatch({ count, color, size });
        res.status(201).json(result);
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Error al generar lote QR';
        res.status(500).json({ error: msg });
      }
    }
  );

  app.post(
    '/api/admin/orders/:id/assign-wristband',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const orderId = Number(req.params.id);
        const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
        if (!Number.isInteger(orderId) || !code) {
          res.status(400).json({ error: 'Pedido y código de pulsera requeridos.' });
          return;
        }

        const result = await adminAssignWristbandToOrder(orderId, code);
        if (!result.ok) {
          res.status(400).json({ error: result.error });
          return;
        }
        res.json({ order: result.order });
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Error al asignar pulsera';
        res.status(500).json({ error: msg });
      }
    }
  );

  app.patch(
    '/api/admin/orders/:id/payment',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const orderId = Number(req.params.id);
        const paymentStatus = req.body?.paymentStatus === 'paid' ? 'paid' : 'pending';
        if (!Number.isInteger(orderId)) {
          res.status(400).json({ error: 'Pedido inválido.' });
          return;
        }

        const updated = await adminUpdateOrderPayment(orderId, paymentStatus);
        if (!updated) {
          res.status(404).json({ error: 'Pedido no encontrado.' });
          return;
        }
        res.json({ order: updated });
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Error al actualizar pago';
        res.status(500).json({ error: msg });
      }
    }
  );

  app.patch(
    '/api/admin/wristbands/:id/status',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const wristbandId = Number(req.params.id);
        const status = req.body?.status === 'available' ? 'available' : 'paused';
        if (!Number.isInteger(wristbandId)) {
          res.status(400).json({ error: 'Pulsera inválida.' });
          return;
        }

        const updated = await adminToggleWristbandStatus(wristbandId, status);
        if (!updated) {
          res.status(404).json({ error: 'Pulsera no encontrada.' });
          return;
        }
        res.json({ wristband: updated });
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : 'Error al actualizar estado de pulsera';
        res.status(500).json({ error: msg });
      }
    }
  );

  app.patch(
    '/api/admin/subscriptions/:id/status',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const subId = Number(req.params.id);
        const rawStatus = req.body?.status;
        const status =
          rawStatus === 'active'
            ? 'active'
            : rawStatus === 'past_due'
            ? 'past_due'
            : 'pending';
        if (!Number.isInteger(subId)) {
          res.status(400).json({ error: 'Suscripción inválida.' });
          return;
        }

        const updated = await adminUpdateSubscriptionStatus(subId, status);
        if (!updated) {
          res.status(404).json({ error: 'Suscripción no encontrada.' });
          return;
        }
        res.json({ subscription: updated });
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : 'Error al actualizar suscripción';
        res.status(500).json({ error: msg });
      }
    }
  );

  return app;
}
