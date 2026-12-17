import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import {
  findUserById,
  findUserByUid,
  isSupabaseConfigured,
} from '../db/repository.ts';
import { createSupabaseAuthClient } from '../db/supabase-client.ts';

const IN_MEMORY_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const explicit = process.env.SESSION_SECRET?.trim();
  if (explicit) return explicit;

  const seedMaterial = [
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '',
    process.env.ADMIN_PASSCODE?.trim() || '',
  ]
    .filter(Boolean)
    .join('|');

  if (seedMaterial) {
    return crypto
      .createHmac('sha256', 'helpmenow-serverless-session-v1')
      .update(seedMaterial)
      .digest('hex');
  }

  return IN_MEMORY_SESSION_SECRET;
}

export interface AuthenticatedUser {
  id: number;
  uid: string;
  username: string;
  email: string | null;
  role: string;
  fullName: string;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `${salt}:${derivedKey.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const expected = Buffer.from(keyHex, 'hex');
  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });

  if (expected.length !== derivedKey.length) return false;
  return crypto.timingSafeEqual(expected, derivedKey);
}

interface SessionPayload {
  userId: number;
  uid: string;
  role: string;
  exp: number;
}

export function issueSessionToken(user: {
  id: number;
  uid: string;
  role: string;
}): string {
  const payload: SessionPayload = {
    userId: user.id,
    uid: user.uid,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `hmn.${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  if (!token.startsWith('hmn.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (!parsed || typeof parsed.userId !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function verifyEnvAdminPasscode(passcode: string): boolean {
  const configured = process.env.ADMIN_PASSCODE?.trim();
  if (!configured) return false;
  const a = Buffer.from(passcode);
  const b = Buffer.from(configured);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function resolveUserFromToken(token: string): Promise<AuthenticatedUser | null> {
  if (token.startsWith('hmn.')) {
    const payload = verifySessionToken(token);
    if (!payload) return null;
    const dbUser = await findUserById(payload.userId);
    if (!dbUser) return null;
    return {
      id: dbUser.id,
      uid: dbUser.uid,
      username: dbUser.username,
      email: dbUser.email,
      role: dbUser.role,
      fullName: dbUser.fullName,
    };
  }

  if (!isSupabaseConfigured()) {
    return null;
  }

  // Verify Supabase Auth access token (JWT)
  try {
    const authClient = createSupabaseAuthClient();
    const { data, error } = await authClient.auth.getUser(token);
    if (error || !data.user) return null;

    const dbUser = await findUserByUid(data.user.id);
    if (!dbUser) return null;

    return {
      id: dbUser.id,
      uid: dbUser.uid,
      username: dbUser.username,
      email: dbUser.email,
      role: dbUser.role,
      fullName: dbUser.fullName,
    };
  } catch {
    return null;
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesión requerida. Inicia sesión para continuar.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  try {
    const user = await resolveUserFromToken(token);
    if (!user) {
      res.status(401).json({ error: 'Tu sesión expiró o no es válida.' });
      return;
    }
    req.authUser = user;
    next();
  } catch (error) {
    console.error('Authentication failure:', error);
    res.status(401).json({ error: 'No se pudo validar tu sesión.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    try {
      const user = await resolveUserFromToken(token);
      if (user) {
        req.authUser = user;
      }
    } catch {
      // Optional auth ignores invalid headers
    }
  }
  next();
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({
      error: 'Acceso restringido a cuentas administradoras.',
    });
    return;
  }
  next();
};
