import React, { useCallback, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  HeartPulse,
  LayoutDashboard,
  Link2,
  LogIn,
  LogOut,
  Menu,
  Plus,
  QrCode,
  ShoppingBag,
  UserPlus,
  X,
} from 'lucide-react';
import { SUBSCRIPTION_PLANS, type PlanId } from '../data/helpMeNowData';
import {
  AccountOverview,
  apiRequest,
  AuthUser,
  MedicalProfileData,
} from '../utils/api';
import { BrandLogo } from './BrandLogo';
import { QrCameraScannerModal } from './QrCameraScannerModal';

export type CustomerModule =
  | 'overview'
  | 'wristband'
  | 'medical'
  | 'subscription'
  | 'orders';

interface CustomerDashboardPageProps {
  authToken: string | null;
  authUser: AuthUser | null;
  onAuthSuccess: (token: string, user: AuthUser) => void;
  onLogout: () => void;
  onNavigateHome: () => void;
  onTestQr: (code: string) => void;
  onOpenOrder: () => void;
  refreshTrigger?: number;
}

const DEFAULT_PROFILE: MedicalProfileData = {
  fullName: '',
  age: 0,
  conditionSummary: '',
  bloodType: '',
  allergies: [],
  medications: [],
  calmProtocol: [],
  emergencyContactName: '',
  emergencyContactRelation: '',
  emergencyPhone: '',
  isPaused: false,
};

const NAV_ITEMS: Array<{
  id: CustomerModule;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Resumen', icon: LayoutDashboard },
  { id: 'wristband', label: 'Mi Pulsera QR', icon: QrCode },
  { id: 'medical', label: 'Ficha Médica', icon: HeartPulse },
  { id: 'subscription', label: 'Suscripción', icon: CreditCard },
  { id: 'orders', label: 'Mis Pedidos', icon: ShoppingBag },
];

export const CustomerDashboardPage: React.FC<CustomerDashboardPageProps> = ({
  authToken,
  authUser,
  onAuthSuccess,
  onLogout,
  onNavigateHome,
  onTestQr,
  onOpenOrder,
  refreshTrigger = 0,
}) => {
  // Login / Register state when visiting /dashboard unauthenticated
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authUsername, setAuthUsername] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard workspace state
  const [activeModule, setActiveModule] = useState<CustomerModule>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [overview, setOverview] = useState<AccountOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [claimCode, setClaimCode] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  const [profileForm, setProfileForm] = useState<MedicalProfileData>(DEFAULT_PROFILE);
  const [allergiesText, setAllergiesText] = useState('');
  const [medicationsText, setMedicationsText] = useState('');
  const [calmText, setCalmText] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>('monthly');
  const [payingSubscription, setPayingSubscription] = useState(false);
  const [qrImages, setQrImages] = useState<Record<string, string>>({});

  const loadAccount = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<AccountOverview>('/api/account/me', {
        token: authToken,
      });
      setOverview(data);

      const mp = data.medicalProfile ?? { ...DEFAULT_PROFILE };
      setProfileForm(mp);
      setAllergiesText((mp.allergies || []).join(', '));
      setMedicationsText((mp.medications || []).join(', '));
      setCalmText((mp.calmProtocol || []).join('\n'));

      if (data.subscription?.planId) {
        const pid = data.subscription.planId as PlanId;
        if (SUBSCRIPTION_PLANS.some((p) => p.id === pid)) {
          setSelectedPlanId(pid);
        }
      }

      const entries = await Promise.all(
        data.wristbands.map(async (w) => {
          const url = `${window.location.origin}/?qr=${encodeURIComponent(w.code)}`;
          const dataUrl = await QRCode.toDataURL(url, {
            width: 200,
            margin: 1,
            color: { dark: '#0A2540', light: '#FFFFFF' },
          });
          return [w.code, dataUrl] as const;
        })
      );
      setQrImages(Object.fromEntries(entries));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar tu cuenta.');
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    if (authToken && authUser) {
      loadAccount();
    }
  }, [authToken, authUser, refreshTrigger, loadAccount]);

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint =
        authTab === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await apiRequest<{ token: string; user: AuthUser }>(endpoint, {
        method: 'POST',
        body: {
          username: authUsername.trim(),
          password: authPassword,
          fullName: authFullName.trim() || undefined,
        },
      });
      setAuthPassword('');
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Error de autenticación.');
    } finally {
      setAuthLoading(false);
    }
  };

  const claimWristbandCode = async (rawCode: string) => {
    if (!authToken) return;
    const normalized = rawCode.trim().toUpperCase();
    if (!normalized) return;
    setError(null);
    setNotice(null);
    setClaiming(true);
    try {
      await apiRequest('/api/account/claim-wristband', {
        method: 'POST',
        token: authToken,
        body: { code: normalized },
      });
      setClaimCode('');
      setNotice(`Pulsera ${normalized} vinculada correctamente a tu cuenta.`);
      await loadAccount();
    } catch (err) {
      setClaimCode(normalized);
      setError(err instanceof Error ? err.message : 'Error al vincular pulsera.');
    } finally {
      setClaiming(false);
    }
  };

  const handleClaimWristband = async (e: React.FormEvent) => {
    e.preventDefault();
    await claimWristbandCode(claimCode);
  };

  const handleCameraDetected = async (detectedCode: string) => {
    setScannerOpen(false);
    setClaimCode(detectedCode);
    await claimWristbandCode(detectedCode);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setError(null);
    setNotice(null);
    setSavingProfile(true);
    try {
      const payload = {
        ...profileForm,
        allergies: allergiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        medications: medicationsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        calmProtocol: calmText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      await apiRequest('/api/account/medical-profile', {
        method: 'PUT',
        token: authToken,
        body: payload,
      });
      setNotice('Ficha médica guardada. Ya se refleja al escanear tu QR.');
      await loadAccount();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la ficha.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePaySubscription = async () => {
    if (!authToken) return;
    setError(null);
    setNotice(null);
    setPayingSubscription(true);
    try {
      const res = await apiRequest<{
        subscription: unknown;
        assignedWristbandCode?: string | null;
      }>('/api/account/subscription/pay', {
        method: 'POST',
        token: authToken,
        body: { planId: selectedPlanId },
      });
      setNotice(
        res.assignedWristbandCode
          ? `Pago de suscripción confirmado. Se te asignó automáticamente el QR ${res.assignedWristbandCode}.`
          : 'Pago de suscripción confirmado. Tu pulsera QR está activa.'
      );
      await loadAccount();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar pago.');
    } finally {
      setPayingSubscription(false);
    }
  };

  const medicalCompletionPercent = useMemo(() => {
    const checks = [
      Boolean(profileForm.fullName.trim()),
      profileForm.age > 0,
      Boolean(profileForm.bloodType.trim()),
      Boolean(profileForm.conditionSummary.trim()),
      allergiesText.trim().length > 0 || medicationsText.trim().length > 0,
      Boolean(profileForm.emergencyContactName.trim() && profileForm.emergencyPhone.trim()),
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [profileForm, allergiesText, medicationsText]);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }),
    []
  );

  // Unauthenticated /dashboard gate
  if (!authToken || !authUser) {
    return (
      <div className="min-h-screen bg-[#EBF3FF] flex flex-col justify-center items-center p-4 sm:p-6">
        <div className="w-full max-w-md space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3B5575] hover:text-[#0057FF] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al sitio principal</span>
            </button>
            <span className="font-mono text-xs font-semibold text-[#4A678C]">
              /dashboard
            </span>
          </div>

          <div className="rounded-3xl bg-white border border-[#CFE0FF] shadow-[0_20px_50px_-20px_rgba(10,37,64,0.14)] overflow-hidden">
            <div className="px-6 py-5 bg-[#0A2540] text-white flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[#8AB8FF]">Cuenta Personal</p>
                <h1 className="text-base font-extrabold">Mi Dashboard HelpMeNow</h1>
              </div>
              <div className="bg-white rounded-lg px-2 py-1">
                <BrandLogo />
              </div>
            </div>

            <div className="p-6 sm:p-7 space-y-5">
              <div className="grid grid-cols-2 gap-1.5 bg-[#F4F8FF] p-1 rounded-xl border border-[#DCE8FF]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setAuthError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    authTab === 'login'
                      ? 'bg-[#0057FF] text-white'
                      : 'text-[#3B5575] hover:text-[#0A2540]'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Entrar</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setAuthError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    authTab === 'register'
                      ? 'bg-[#0057FF] text-white'
                      : 'text-[#3B5575] hover:text-[#0A2540]'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Regístrate</span>
                </button>
              </div>

              <form onSubmit={handlePasswordAuth} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                    Usuario
                  </label>
                  <input
                    type="text"
                    required
                    value={authUsername}
                    onChange={(e) => setAuthUsername(e.target.value)}
                    placeholder="ej. lucia_salgado"
                    autoComplete="username"
                    className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                  />
                </div>

                {authTab === 'register' && (
                  <div>
                    <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                      Nombre completo (opcional)
                    </label>
                    <input
                      type="text"
                      value={authFullName}
                      onChange={(e) => setAuthFullName(e.target.value)}
                      placeholder="Ej. Lucía Salgado"
                      className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                    Contraseña {authTab === 'register' ? '(mínimo 6 caracteres)' : ''}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete={
                        authTab === 'register' ? 'new-password' : 'current-password'
                      }
                      className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 pr-10 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5B779B] hover:text-[#0057FF] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {authError && (
                  <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 px-4 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {authLoading
                    ? 'Procesando...'
                    : authTab === 'register'
                    ? 'Crear cuenta y entrar'
                    : 'Entrar al dashboard'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (authUser.role === 'admin') {
    return (
      <div className="min-h-screen bg-[#EBF3FF] flex flex-col justify-center items-center p-4 sm:p-6 print:hidden">
        <div className="w-full max-w-md rounded-[28px] bg-white border border-[#DCE8FF] shadow-[0_20px_50px_-20px_rgba(10,37,64,0.12)] p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F1FF] text-[#0057FF] flex items-center justify-center mx-auto font-extrabold text-sm">
            AD
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-extrabold text-[#0A2540]">
              Sesión administrativa activa
            </h1>
            <p className="text-xs sm:text-sm text-[#3B5575]">
              La cuenta de administrador (<span className="font-mono font-bold">@{authUser.username}</span>) no maneja suscripción personal ni ficha médica.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={onLogout}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-xs font-bold cursor-pointer"
            >
              Cerrar sesión y entrar como cliente
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="py-2.5 px-4 rounded-xl border border-[#BFD6FF] text-[#0A2540] text-xs font-bold hover:bg-[#F4F8FF] cursor-pointer"
            >
              Volver al sitio
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sub = overview?.subscription;
  const subActive =
    sub?.status === 'active' &&
    (!sub.currentPeriodEnd || new Date(sub.currentPeriodEnd).getTime() >= Date.now());
  const currentPlanMeta = SUBSCRIPTION_PLANS.find((p) => p.id === sub?.planId);
  const initials = (authUser.fullName || authUser.username)
    .slice(0, 2)
    .toUpperCase();
  const activeNavMeta =
    NAV_ITEMS.find((item) => item.id === activeModule) || NAV_ITEMS[0];

  const selectModule = (mod: CustomerModule) => {
    setActiveModule(mod);
    setMobileMenuOpen(false);
    setError(null);
    setNotice(null);
  };

  return (
    <div className="min-h-screen bg-[#EBF3FF] p-3 sm:p-5 lg:p-6 flex print:hidden">
      <div className="mx-auto w-full max-w-[1420px] flex flex-col lg:flex-row gap-4 lg:gap-6 min-h-[calc(100vh-1.5rem)] sm:min-h-[calc(100vh-2.5rem)] lg:min-h-[calc(100vh-3rem)]">
        {/* Left Floating Rounded Sidebar */}
        <aside className="lg:w-[260px] shrink-0 bg-[#0A2540] text-white rounded-[28px] shadow-[0_20px_50px_-20px_rgba(10,37,64,0.2)] flex flex-col justify-between overflow-hidden">
          <div>
            {/* Mobile Bar + Brand / Profile */}
            <div className="p-5 flex items-center justify-between lg:block border-b border-white/10 lg:border-b-0">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#0057FF] border-2 border-[#8AB8FF]/40 flex items-center justify-center text-sm font-extrabold tracking-tight text-white shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {authUser.fullName || authUser.username}
                  </p>
                  <p className="font-mono text-xs text-[#9EB8D9] truncate">
                    @{authUser.username}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                className="lg:hidden w-10 h-10 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                {mobileMenuOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
            </div>

            {/* Sidebar Modules */}
            <nav
              aria-label="Módulos de cuenta"
              className={`${
                mobileMenuOpen ? 'block' : 'hidden'
              } lg:block px-3 pb-4 lg:pt-2 space-y-1`}
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectModule(item.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#163A63] text-white'
                        : 'text-[#9EB8D9] hover:text-white hover:bg-white/6'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#60A5FA]' : 'text-[#7E9EC4]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'wristband' && (overview?.wristbands.length ?? 0) > 0 && (
                      <span className="font-mono text-xs tabular-nums text-[#8AB8FF]">
                        {overview?.wristbands.length}
                      </span>
                    )}
                    {item.id === 'orders' && (overview?.orders.length ?? 0) > 0 && (
                      <span className="font-mono text-xs tabular-nums text-[#8AB8FF]">
                        {overview?.orders.length}
                      </span>
                    )}
                  </button>
                );
              })}

              <div className="pt-4 mt-4 border-t border-white/10 lg:hidden space-y-1">
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#9EB8D9] hover:text-white hover:bg-white/6 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Volver al sitio</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-300 hover:text-white hover:bg-red-500/20 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </nav>
          </div>

          {/* Desktop Sidebar Bottom Actions */}
          <div className="hidden lg:block p-3 border-t border-white/10 space-y-1">
            <button
              type="button"
              onClick={onNavigateHome}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#9EB8D9] hover:text-white hover:bg-white/6 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Volver al sitio</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#9EB8D9] hover:text-white hover:bg-red-500/25 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </aside>

        {/* Right Separated Rounded Workspace Card */}
        <main className="flex-1 min-w-0 bg-white rounded-[28px] border border-[#DCE8FF] shadow-[0_20px_50px_-20px_rgba(10,37,64,0.08)] flex flex-col overflow-hidden">
          {/* Minimalist Top Header */}
          <header className="px-6 sm:px-8 py-5 border-b border-[#E6EFFF] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0A2540] tracking-tight">
                {activeModule === 'overview'
                  ? `Hola, ${authUser.fullName || authUser.username}`
                  : activeNavMeta.label}
              </h1>
              <p className="text-xs font-medium text-[#5B779B] mt-0.5 capitalize">
                {todayFormatted} · Panel de usuario
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenOrder}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Solicitar pulsera</span>
            </button>
          </header>

          <div className="p-6 sm:p-8 flex-1 space-y-6">
            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}
            {notice && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            {loading && !overview ? (
              <div className="py-16 text-center text-sm text-[#4A678C]">
                Cargando información de tu cuenta...
              </div>
            ) : activeModule === 'overview' ? (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* Main Left-Center Overview Column */}
                <div className="xl:col-span-8 space-y-6">
                  {/* Status Hero Banner */}
                  <div
                    className={`rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      subActive
                        ? 'bg-[#0057FF] text-white'
                        : 'bg-[#F4F8FF] border border-[#BFD6FF] text-[#0A2540]'
                    }`}
                  >
                    <div className="space-y-1">
                      <p
                        className={`text-xs font-bold ${
                          subActive ? 'text-[#CFE2FF]' : 'text-[#0057FF]'
                        }`}
                      >
                        {subActive ? 'Cobertura digital activa' : 'Suscripción pendiente'}
                      </p>
                      <h2 className="text-lg sm:text-xl font-extrabold">
                        {subActive
                          ? `Tu ${currentPlanMeta?.name || 'Plan'} mantiene activo tu QR`
                          : 'Activa tu plan para publicar tu ficha al escanear el QR'}
                      </h2>
                      <p
                        className={`text-xs ${
                          subActive ? 'text-[#E6F0FF]' : 'text-[#3B5575]'
                        }`}
                      >
                        {subActive && sub?.currentPeriodEnd
                          ? `Vigente hasta el ${new Date(
                              sub.currentPeriodEnd
                            ).toLocaleDateString('es-ES', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}`
                          : 'Elige suscripción mensual o por período según tu preferencia.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectModule(subActive ? 'medical' : 'subscription')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        subActive
                          ? 'bg-white text-[#0057FF] hover:bg-[#EAF2FF]'
                          : 'bg-[#0057FF] text-white hover:bg-[#0046D1]'
                      }`}
                    >
                      {subActive ? 'Editar ficha médica' : 'Activar suscripción'}
                    </button>
                  </div>

                  {/* Minimalist Metric Tiles */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <button
                      type="button"
                      onClick={() => selectModule('wristband')}
                      className="text-left rounded-2xl border border-[#DCE8FF] bg-white hover:border-[#8AB8FF] p-5 transition-colors cursor-pointer"
                    >
                      <p className="font-mono text-3xl font-extrabold text-[#0A2540] tabular-nums">
                        {overview?.wristbands.length ?? 0}
                      </p>
                      <p className="text-xs font-semibold text-[#4A678C] mt-1">
                        Pulseras QR vinculadas
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => selectModule('medical')}
                      className="text-left rounded-2xl border border-[#DCE8FF] bg-white hover:border-[#8AB8FF] p-5 transition-colors cursor-pointer"
                    >
                      <p className="font-mono text-3xl font-extrabold text-[#0057FF] tabular-nums">
                        {medicalCompletionPercent}%
                      </p>
                      <p className="text-xs font-semibold text-[#4A678C] mt-1">
                        Ficha médica completada
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => selectModule('orders')}
                      className="text-left rounded-2xl border border-[#DCE8FF] bg-white hover:border-[#8AB8FF] p-5 transition-colors cursor-pointer"
                    >
                      <p className="font-mono text-3xl font-extrabold text-[#0A2540] tabular-nums">
                        {overview?.orders.length ?? 0}
                      </p>
                      <p className="text-xs font-semibold text-[#4A678C] mt-1">
                        Pedidos realizados
                      </p>
                    </button>
                  </div>

                  {/* Recent Orders & Wristbands */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-extrabold text-[#0A2540]">
                        Actividad reciente
                      </h3>
                      <button
                        type="button"
                        onClick={() => selectModule('orders')}
                        className="text-xs font-bold text-[#0057FF] hover:underline cursor-pointer"
                      >
                        Ver pedidos
                      </button>
                    </div>

                    {overview?.orders.length ? (
                      <div className="divide-y divide-[#E6EFFF] rounded-2xl border border-[#DCE8FF] bg-white">
                        {overview.orders.slice(0, 3).map((o) => (
                          <div
                            key={o.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div>
                              <p className="text-sm font-bold text-[#0A2540]">
                                Pedido {o.orderCode} · Pulsera{' '}
                                {o.color === 'cobalt'
                                  ? 'Azul'
                                  : o.color === 'polar'
                                  ? 'Blanca'
                                  : 'Gris'}
                              </p>
                              <p className="text-xs text-[#4A678C]">
                                {o.paymentStatus === 'paid'
                                  ? 'Pago confirmado'
                                  : 'Pago pendiente'}{' '}
                                ·{' '}
                                {o.assignedWristbandCode
                                  ? `Código ${o.assignedWristbandCode}`
                                  : 'Pendiente de asignar código QR'}
                              </p>
                            </div>
                            <span className="font-mono text-sm font-extrabold text-[#0A2540] tabular-nums">
                              ${(o.totalCents / 100).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-[#BFD6FF] p-6 text-center space-y-3">
                        <p className="text-sm text-[#4A678C]">
                          Aún no has realizado pedidos ni vinculado una pulsera.
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-2.5">
                          <button
                            type="button"
                            onClick={onOpenOrder}
                            className="px-4 py-2 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-xs font-bold cursor-pointer"
                          >
                            Solicitar pulsera
                          </button>
                          <button
                            type="button"
                            onClick={() => selectModule('wristband')}
                            className="px-4 py-2 rounded-xl border border-[#BFD6FF] text-[#0057FF] hover:bg-[#F4F8FF] text-xs font-bold cursor-pointer"
                          >
                            Ya tengo una pulsera
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right-Hand Minimalist Ice-Blue Progress Column (replaces yellow panel) */}
                <aside className="xl:col-span-4 rounded-2xl bg-[#F4F8FF] border border-[#DCE8FF] p-5 space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-[#0A2540]">
                      Tu progreso
                    </h3>
                    <span className="text-xs font-semibold text-[#0057FF]">
                      Estado general
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="rounded-xl bg-white border border-[#DCE8FF] p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#0A2540]">1. Pulsera QR</span>
                        <span className="font-mono text-[#0057FF] tabular-nums">
                          {(overview?.wristbands.length ?? 0) > 0
                            ? `${overview?.wristbands.length} vinculada`
                            : 'Pendiente'}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#E6EFFF] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0057FF]"
                          style={{
                            width:
                              (overview?.wristbands.length ?? 0) > 0 ? '100%' : '12%',
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => selectModule('wristband')}
                        className="text-xs font-semibold text-[#4A678C] hover:text-[#0057FF] cursor-pointer"
                      >
                        {(overview?.wristbands.length ?? 0) > 0
                          ? 'Ver código QR y descargar PNG →'
                          : 'Vincular código impreso →'}
                      </button>
                    </div>

                    <div className="rounded-xl bg-white border border-[#DCE8FF] p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#0A2540]">2. Ficha médica</span>
                        <span className="font-mono text-[#0057FF] tabular-nums">
                          {medicalCompletionPercent}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#E6EFFF] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0057FF]"
                          style={{
                            width: `${Math.max(8, medicalCompletionPercent)}%`,
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => selectModule('medical')}
                        className="text-xs font-semibold text-[#4A678C] hover:text-[#0057FF] cursor-pointer"
                      >
                        Completar cuando gustes →
                      </button>
                    </div>

                    <div className="rounded-xl bg-white border border-[#DCE8FF] p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#0A2540]">3. Suscripción</span>
                        <span
                          className={`text-xs font-bold ${
                            subActive ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {subActive ? 'Activa' : 'Pendiente'}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#E6EFFF] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            subActive ? 'bg-emerald-600' : 'bg-amber-500'
                          }`}
                          style={{ width: subActive ? '100%' : '30%' }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => selectModule('subscription')}
                        className="text-xs font-semibold text-[#4A678C] hover:text-[#0057FF] cursor-pointer"
                      >
                        {subActive ? 'Administrar renovación →' : 'Pagar o activar plan →'}
                      </button>
                    </div>
                  </div>
                </aside>
              </div>
            ) : activeModule === 'wristband' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 rounded-2xl bg-[#F4F8FF] border border-[#DCE8FF] p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-[#0A2540]">
                    <Link2 className="w-4 h-4 text-[#0057FF]" />
                    <span>Vincular pulsera impresa</span>
                  </div>
                  <p className="text-xs text-[#3B5575] leading-relaxed">
                    Ingresa el código grabado en tu pulsera (ej.{' '}
                    <span className="font-mono font-bold">HMN-4K8P2R</span>) o
                    escanéalo directamente con la cámara de tu dispositivo.
                  </p>
                  <form onSubmit={handleClaimWristband} className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={claimCode}
                      onChange={(e) => setClaimCode(e.target.value.toUpperCase())}
                      placeholder="HMN-XXXXXX"
                      className="flex-1 rounded-xl border border-[#BFD6FF] bg-white px-3.5 py-2.5 font-mono text-xs uppercase text-[#0A2540] focus:border-[#0057FF] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={claiming}
                      className="px-4 py-2.5 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {claiming ? '...' : 'Vincular'}
                    </button>
                  </form>

                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={claiming}
                      onClick={() => setScannerOpen(true)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#BFD6FF] bg-white hover:bg-[#E8F1FF] text-[#0057FF] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Camera className="w-4 h-4 shrink-0" />
                      <span>Escanear QR con cámara</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-3">
                  <h2 className="text-sm font-extrabold text-[#0A2540]">
                    Tus pulseras vinculadas ({overview?.wristbands.length ?? 0})
                  </h2>

                  {overview?.wristbands.length ? (
                    overview.wristbands.map((w) => (
                      <div
                        key={w.id}
                        className="rounded-2xl border border-[#DCE8FF] bg-white p-4 flex flex-col sm:flex-row sm:items-center gap-4"
                      >
                        {qrImages[w.code] ? (
                          <img
                            src={qrImages[w.code]}
                            alt={`QR ${w.code}`}
                            className="w-20 h-20 rounded-xl border border-[#DCE8FF] shrink-0"
                          />
                        ) : (
                          <div className="w-20 h-20 rounded-xl bg-[#F4F8FF] flex items-center justify-center shrink-0">
                            <QrCode className="w-8 h-8 text-[#0057FF]" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-mono text-sm font-extrabold text-[#0A2540]">
                            {w.code}
                          </p>
                          <p className="text-xs text-[#4A678C] mt-0.5">
                            Lote #{w.batchNumber} ·{' '}
                            {w.color === 'cobalt'
                              ? 'Azul'
                              : w.color === 'polar'
                              ? 'Blanco'
                              : 'Gris'}{' '}
                            · {w.size === 'child' ? 'Infantil' : 'Estándar'}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => onTestQr(w.code)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8F1FF] hover:bg-[#D4E4FF] text-[#0057FF] text-xs font-bold cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Probar QR</span>
                            </button>
                            {qrImages[w.code] && (
                              <a
                                href={qrImages[w.code]}
                                download={`${w.code}.png`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#BFD6FF] hover:bg-[#F4F8FF] text-[#0A2540] text-xs font-bold"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Descargar PNG</span>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[#BFD6FF] p-8 text-center text-sm text-[#4A678C]">
                      Aún no tienes una pulsera vinculada. Ingresa tu código a la izquierda
                      o solicita una pulsera física.
                    </div>
                  )}
                </div>
              </div>
            ) : activeModule === 'medical' ? (
              <form
                onSubmit={handleSaveProfile}
                className="max-w-3xl rounded-2xl border border-[#DCE8FF] bg-white p-6 space-y-5"
              >
                <div className="border-b border-[#E6EFFF] pb-3">
                  <h2 className="text-base font-extrabold text-[#0A2540]">
                    Hoja de Emergencia Médica
                  </h2>
                  <p className="text-xs text-[#4A678C] mt-0.5">
                    Todos los campos comienzan vacíos: complétalos y actualízalos cuando
                    gustes.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#0A2540] mb-1">
                      Nombre completo del portador
                    </label>
                    <input
                      type="text"
                      value={profileForm.fullName}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, fullName: e.target.value }))
                      }
                      placeholder="Ej. Carlos Mendoza"
                      className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0A2540] mb-1">
                      Edad
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={profileForm.age > 0 ? profileForm.age : ''}
                      placeholder="Ej. 35"
                      onChange={(e) => {
                        const val = e.target.value;
                        setProfileForm((p) => ({
                          ...p,
                          age:
                            val === ''
                              ? 0
                              : Math.max(0, Math.min(120, Number(val) || 0)),
                        }));
                      }}
                      className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#0A2540] mb-1">
                      Grupo sanguíneo
                    </label>
                    <select
                      value={profileForm.bloodType}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, bloodType: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#BFD6FF] bg-white px-3.5 py-2.5 text-sm text-[#0A2540] focus:border-[#0057FF] focus:outline-none"
                    >
                      <option value="">Sin especificar</option>
                      {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bt) => (
                        <option key={bt} value={bt}>
                          {bt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#0A2540] mb-1">
                      Condición principal o nota rápida
                    </label>
                    <input
                      type="text"
                      value={profileForm.conditionSummary}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          conditionSummary: e.target.value,
                        }))
                      }
                      placeholder="Ej. Diabetes tipo 2, marcapasos, autismo..."
                      className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#0A2540] mb-1">
                      Alergias (separadas por coma)
                    </label>
                    <input
                      type="text"
                      value={allergiesText}
                      onChange={(e) => setAllergiesText(e.target.value)}
                      placeholder="Ej. Penicilina, Látex, Maní"
                      className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0A2540] mb-1">
                      Medicación actual (separada por coma)
                    </label>
                    <input
                      type="text"
                      value={medicationsText}
                      onChange={(e) => setMedicationsText(e.target.value)}
                      placeholder="Ej. Metformina 850mg, Salbutamol"
                      className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-1">
                    Pautas de trato tranquilo (una por línea)
                  </label>
                  <textarea
                    rows={2}
                    value={calmText}
                    onChange={(e) => setCalmText(e.target.value)}
                    placeholder="Hablar en tono pausado&#10;No retirar la pulsera"
                    className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E6EFFF]">
                  <div>
                    <label className="block text-xs font-bold text-[#0A2540] mb-1">
                      Contacto de emergencia
                    </label>
                    <input
                      type="text"
                      value={profileForm.emergencyContactName}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          emergencyContactName: e.target.value,
                        }))
                      }
                      placeholder="Ej. Ana Salgado"
                      className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0A2540] mb-1">
                      Parentesco
                    </label>
                    <input
                      type="text"
                      value={profileForm.emergencyContactRelation}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          emergencyContactRelation: e.target.value,
                        }))
                      }
                      placeholder="Madre / Hijo / Pareja"
                      className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0A2540] mb-1">
                      Teléfono directo
                    </label>
                    <input
                      type="tel"
                      value={profileForm.emergencyPhone}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          emergencyPhone: e.target.value,
                        }))
                      }
                      placeholder="+34 600 000 000"
                      className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs font-semibold text-[#3B5575] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profileForm.isPaused}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, isPaused: e.target.checked }))
                    }
                    className="w-4 h-4 rounded accent-[#0057FF]"
                  />
                  <span>
                    Pausar visibilidad pública del QR temporalmente (en caso de extravío)
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-3 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white font-bold text-sm shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  {savingProfile ? 'Guardando ficha...' : 'Guardar ficha médica'}
                </button>
              </form>
            ) : activeModule === 'subscription' ? (
              <div className="space-y-5 max-w-4xl">
                {!subActive && (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-900">
                      <strong>Suscripción pendiente:</strong> activa un plan mensual o
                      periódico para que tu hoja médica sea visible al escanear tu pulsera.
                    </div>
                  </div>
                )}

                <div className="rounded-2xl bg-[#F4F8FF] border border-[#CFE0FF] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-[#0057FF]">
                      Estado actual de cobertura
                    </p>
                    <h2 className="text-lg font-extrabold text-[#0A2540] mt-1">
                      {sub ? currentPlanMeta?.name || sub.planId : 'Sin suscripción activa'}
                    </h2>
                    <p className="text-xs text-[#3B5575] mt-1">
                      {subActive && sub?.currentPeriodEnd
                        ? `Vigente hasta el ${new Date(
                            sub.currentPeriodEnd
                          ).toLocaleDateString('es-ES', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}.`
                        : 'Elige una modalidad debajo para activar o renovar tu plan.'}
                    </p>
                  </div>
                  <span
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold shrink-0 ${
                      subActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {subActive ? 'Suscripción Activa' : 'Pago Pendiente'}
                  </span>
                </div>

                <div>
                  <p className="text-xs font-bold text-[#0A2540] mb-3">
                    Elige el plan para pagar o renovar:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {SUBSCRIPTION_PLANS.map((plan) => {
                      const active = selectedPlanId === plan.id;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={() => setSelectedPlanId(plan.id)}
                          className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                            active
                              ? 'bg-[#F4F8FF] border-[#0057FF] ring-2 ring-[#0057FF]/15'
                              : 'bg-white border-[#DCE8FF] hover:border-[#8AB8FF]'
                          }`}
                        >
                          <p className="text-xs font-bold text-[#0057FF]">
                            {plan.billingCycle}
                          </p>
                          <p className="text-base font-extrabold text-[#0A2540] mt-1">
                            {plan.name}
                          </p>
                          <p className="font-mono text-2xl font-extrabold text-[#0A2540] tabular-nums mt-2">
                            ${plan.totalPrice.toFixed(plan.totalPrice % 1 === 0 ? 0 : 2)}
                          </p>
                          <p className="text-xs text-[#4A678C] mt-0.5">
                            {plan.monthlyEquivalent}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-[#DCE8FF] bg-white p-4">
                  <p className="text-xs text-[#3B5575]">
                    Al confirmar el pago, el sistema extiende automáticamente la vigencia de
                    tu pulsera.
                  </p>
                  <button
                    type="button"
                    onClick={handlePaySubscription}
                    disabled={payingSubscription}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white font-bold text-sm whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {payingSubscription
                      ? 'Procesando pago...'
                      : 'Pagar / Renovar suscripción'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 max-w-4xl">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-[#0A2540]">
                    Historial de pedidos ({overview?.orders.length ?? 0})
                  </h2>
                  <button
                    type="button"
                    onClick={onOpenOrder}
                    className="px-4 py-2 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-xs font-bold cursor-pointer"
                  >
                    Solicitar nueva pulsera
                  </button>
                </div>

                {overview?.orders.length ? (
                  <div className="space-y-3">
                    {overview.orders.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-2xl border border-[#DCE8FF] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-extrabold text-[#0057FF]">
                              {o.orderCode}
                            </span>
                            <span
                              className={`text-xs font-bold ${
                                o.paymentStatus === 'paid'
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              · {o.paymentStatus === 'paid' ? 'Pagado' : 'Pendiente'}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-[#0A2540] mt-1">
                            Pulsera{' '}
                            {o.color === 'cobalt'
                              ? 'Azul'
                              : o.color === 'polar'
                              ? 'Blanca'
                              : 'Gris'}{' '}
                            ({o.size === 'child' ? 'Infantil' : 'Estándar'}) + Plan {o.planId}
                          </p>
                          <p className="text-xs text-[#4A678C] mt-0.5">
                            Envío: {o.address}
                            {o.assignedWristbandCode
                              ? ` · Pulsera asignada: ${o.assignedWristbandCode}`
                              : ' · Pendiente de asignar pulsera impresa'}
                          </p>
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="font-mono text-lg font-extrabold text-[#0A2540] tabular-nums">
                            ${(o.totalCents / 100).toFixed(2)}
                          </p>
                          <p className="text-xs text-[#5B779B]">
                            {new Date(o.createdAt).toLocaleDateString('es-ES')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[#BFD6FF] p-8 text-center text-sm text-[#4A678C]">
                    Todavía no tienes pedidos registrados en esta cuenta.
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      <QrCameraScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={handleCameraDetected}
      />
    </div>
  );
};
