import React, { useCallback, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { QrCameraScannerModal } from './QrCameraScannerModal';
import { WristbandPrototypeCard } from './WristbandPrototypeCard';
import {
  AdminDashboardData,
  apiRequest,
  AuthUser,
  WristbandRecord,
} from '../utils/api';

type AdminModule = 'overview' | 'orders' | 'subscriptions' | 'customers' | 'batches';

interface AdminPortalPageProps {
  authToken: string | null;
  authUser: AuthUser | null;
  onAuthSuccess: (token: string, user: AuthUser) => void;
  onLogout: () => void;
  onNavigateHome: () => void;
  onTestQr: (code: string) => void;
}

const ADMIN_NAV_ITEMS: Array<{
  id: AdminModule;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Resumen', icon: LayoutDashboard },
  { id: 'orders', label: 'Pedidos y Pagos', icon: ShoppingBag },
  { id: 'subscriptions', label: 'Suscripciones', icon: CreditCard },
  { id: 'customers', label: 'Clientes y Fichas', icon: Users },
  { id: 'batches', label: 'Lotes QR (x50)', icon: QrCode },
];

export const AdminPortalPage: React.FC<AdminPortalPageProps> = ({
  authToken,
  authUser,
  onAuthSuccess,
  onLogout,
  onNavigateHome,
  onTestQr,
}) => {
  // Admin Auth Gate state
  const [adminStatus, setAdminStatus] = useState<{
    claimed: boolean;
    envPasscodeConfigured: boolean;
  } | null>(null);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard workspace state
  const [activeModule, setActiveModule] = useState<AdminModule>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [orderFilter, setOrderFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [assignSelections, setAssignSelections] = useState<Record<number, string>>({});

  const [batchCount, setBatchCount] = useState<number>(50);
  const [batchColor, setBatchColor] = useState<'black' | 'cobalt' | 'polar'>('black');
  const [batchSize, setBatchSize] = useState<'standard' | 'child'>('standard');
  const [generatingBatch, setGeneratingBatch] = useState(false);
  const [selectedBatchFilter, setSelectedBatchFilter] = useState<string>('all');
  const [batchSearchQuery, setBatchSearchQuery] = useState<string>('');
  const [batchScannerOpen, setBatchScannerOpen] = useState(false);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  const isAdmin = Boolean(authToken && authUser?.role === 'admin');

  useEffect(() => {
    if (!isAdmin) {
      apiRequest<{ claimed: boolean; envPasscodeConfigured: boolean }>(
        '/api/auth/admin/status'
      )
        .then(setAdminStatus)
        .catch(() => {});
    }
  }, [isAdmin]);

  const loadDashboard = useCallback(async () => {
    if (!authToken || authUser?.role !== 'admin') return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AdminDashboardData>('/api/admin/dashboard', {
        token: authToken,
      });
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al cargar el panel de administración.'
      );
    } finally {
      setLoading(false);
    }
  }, [authToken, authUser?.role]);

  useEffect(() => {
    if (isAdmin) {
      loadDashboard();
    }
  }, [isAdmin, loadDashboard]);

  const batchNumbers = useMemo(() => {
    if (!data) return [];
    const unique = Array.from(new Set(data.wristbands.map((w) => w.batchNumber)));
    return unique.sort((a, b) => b - a);
  }, [data]);

  const visibleWristbands = useMemo(() => {
    if (!data) return [];
    const query = batchSearchQuery.trim().toLowerCase();
    if (query) {
      return data.wristbands.filter(
        (w) =>
          w.code.toLowerCase().includes(query) ||
          (w.ownerUsername && w.ownerUsername.toLowerCase().includes(query)) ||
          (w.ownerFullName && w.ownerFullName.toLowerCase().includes(query)) ||
          `lote #${w.batchNumber}`.includes(query)
      );
    }
    if (selectedBatchFilter === 'all') {
      return data.wristbands.slice(0, 100);
    }
    const targetBatch = Number(selectedBatchFilter);
    return data.wristbands.filter((w) => w.batchNumber === targetBatch);
  }, [data, selectedBatchFilter, batchSearchQuery]);

  const searchedQrRecord = useMemo(() => {
    if (!data) return null;
    const normalized = batchSearchQuery.trim().toUpperCase();
    if (!normalized) return null;
    return data.wristbands.find((w) => w.code.toUpperCase() === normalized) || null;
  }, [data, batchSearchQuery]);

  useEffect(() => {
    if (!isAdmin || activeModule !== 'batches' || visibleWristbands.length === 0) return;
    let cancelled = false;

    const buildQrs = async () => {
      const missing = visibleWristbands.filter((w) => !qrMap[w.code]);
      if (missing.length === 0) return;

      const entries = await Promise.all(
        missing.map(async (w) => {
          const url = `${window.location.origin}/?qr=${encodeURIComponent(w.code)}`;
          const dataUrl = await QRCode.toDataURL(url, {
            width: 220,
            margin: 1,
            color: { dark: '#0A2540', light: '#FFFFFF' },
          });
          return [w.code, dataUrl] as const;
        })
      );

      if (!cancelled) {
        setQrMap((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
      }
    };

    buildQrs().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAdmin, activeModule, visibleWristbands, qrMap]);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }),
    []
  );

  const needsAdminClaim =
    adminStatus !== null && !adminStatus.claimed && !adminStatus.envPasscodeConfigured;
  const usesEnvPasscode = Boolean(adminStatus?.envPasscodeConfigured);

  const handleAdminPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = needsAdminClaim ? '/api/auth/admin/claim' : '/api/auth/admin/login';
      const res = await apiRequest<{ token: string; user: AuthUser }>(endpoint, {
        method: 'POST',
        body: {
          username: username.trim(),
          password,
          fullName: fullName.trim() || undefined,
        },
      });
      setPassword('');
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Error al iniciar sesión.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEnvPasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>(
        '/api/auth/admin/passcode',
        {
          method: 'POST',
          body: { passcode: adminPasscode },
        }
      );
      setAdminPasscode('');
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Código de administrador inválido.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Dedicated Admin Sign-In / Setup View when not authenticated as Admin
  if (!isAdmin) {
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
            <span className="font-mono text-xs font-semibold text-[#4A678C]">/admin</span>
          </div>

          <div className="rounded-3xl bg-white border border-[#CFE0FF] shadow-[0_20px_50px_-20px_rgba(10,37,64,0.14)] overflow-hidden">
            <div className="px-6 py-5 bg-[#0A2540] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-[#8AB8FF]" />
                <div>
                  <p className="text-xs font-medium text-[#99C2FF]">Acceso restringido</p>
                  <h1 className="text-base font-extrabold">Administración HelpMeNow</h1>
                </div>
              </div>
              <div className="bg-white rounded-lg px-2 py-1">
                <BrandLogo />
              </div>
            </div>

            <div className="p-6 sm:p-7">
              {authUser && authUser.role !== 'admin' ? (
                <div className="space-y-4 text-center py-2">
                  <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
                  <div>
                    <h2 className="text-lg font-extrabold text-[#0A2540]">
                      Sesión de cliente activa
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#3B5575]">
                      Actualmente estás conectado como{' '}
                      <span className="font-mono font-bold">@{authUser.username}</span>.
                      Esta ruta es exclusiva para administración.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={onLogout}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#0A2540] hover:bg-[#13355B] text-white text-xs font-bold cursor-pointer"
                    >
                      Cerrar sesión y entrar como Admin
                    </button>
                    <button
                      type="button"
                      onClick={onNavigateHome}
                      className="w-full py-2.5 px-4 rounded-xl border border-[#BFD6FF] text-[#0A2540] text-xs font-bold hover:bg-[#F4F8FF] cursor-pointer"
                    >
                      Ir a la tienda
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <h2 className="text-xl font-extrabold text-[#0A2540]">
                      {needsAdminClaim
                        ? 'Configurar Administrador Inicial'
                        : 'Iniciar sesión como Administrador'}
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-[#3B5575]">
                      {needsAdminClaim
                        ? 'Crea por única vez tu usuario y contraseña principal de administración.'
                        : 'Controla pedidos, pagos de suscripciones y lotes de 50 pulseras QR.'}
                    </p>
                  </div>

                  {usesEnvPasscode ? (
                    <form onSubmit={handleEnvPasscodeSubmit} className="mt-5 space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                          Código de administrador del servidor
                        </label>
                        <input
                          type="password"
                          required
                          value={adminPasscode}
                          onChange={(e) => setAdminPasscode(e.target.value)}
                          placeholder="••••••••"
                          className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] focus:border-[#0057FF] focus:outline-none"
                        />
                      </div>

                      {authError && (
                        <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                          {authError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={authLoading}
                        className="w-full py-3 px-4 rounded-xl bg-[#0A2540] hover:bg-[#13355B] text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {authLoading ? 'Verificando...' : 'Entrar al Panel Admin'}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleAdminPasswordSubmit} className="mt-5 space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                          Usuario administrador
                        </label>
                        <input
                          type="text"
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="ej. admin_helpmenow"
                          autoComplete="username"
                          className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                        />
                      </div>

                      {needsAdminClaim && (
                        <div>
                          <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                            Nombre completo (opcional)
                          </label>
                          <input
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Administrador General"
                            className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                          Contraseña {needsAdminClaim ? '(mínimo 8 caracteres)' : ''}
                        </label>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            autoComplete={needsAdminClaim ? 'new-password' : 'current-password'}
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
                        className="w-full py-3 px-4 rounded-xl bg-[#0A2540] hover:bg-[#13355B] text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {authLoading
                          ? 'Verificando...'
                          : needsAdminClaim
                          ? 'Crear cuenta Admin y entrar'
                          : 'Entrar al Panel de Administración'}
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Minimalist Sidebar Admin Workspace
  const availableWristbands = (data?.wristbands ?? []).filter(
    (w) => w.status === 'available'
  );

  const filteredOrders = (data?.orders ?? []).filter((o) => {
    if (orderFilter === 'paid') return o.paymentStatus === 'paid';
    if (orderFilter === 'pending') return o.paymentStatus !== 'paid';
    return true;
  });

  const handleToggleOrderPayment = async (orderId: number, currentStatus: string) => {
    if (!authToken) return;
    setError(null);
    setNotice(null);
    const nextStatus = currentStatus === 'paid' ? 'pending' : 'paid';
    try {
      await apiRequest(`/api/admin/orders/${orderId}/payment`, {
        method: 'PATCH',
        token: authToken,
        body: { paymentStatus: nextStatus },
      });
      setNotice(
        nextStatus === 'paid'
          ? 'Pedido marcado como pagado. Si había stock disponible, se asignó un QR automáticamente.'
          : 'Pedido cambiado a pendiente.'
      );
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el pago.');
    }
  };

  const handleAssignWristband = async (orderId: number) => {
    if (!authToken) return;
    const code = assignSelections[orderId] || availableWristbands[0]?.code;
    if (!code) {
      setError('No hay pulseras disponibles. Genera un lote QR primero.');
      return;
    }
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/api/admin/orders/${orderId}/assign-wristband`, {
        method: 'POST',
        token: authToken,
        body: { code },
      });
      setNotice(`Pulsera ${code} asignada al pedido.`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al asignar pulsera.');
    }
  };

  const handleUpdateSubscriptionStatus = async (
    subId: number,
    status: 'active' | 'pending' | 'past_due'
  ) => {
    if (!authToken) return;
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/api/admin/subscriptions/${subId}/status`, {
        method: 'PATCH',
        token: authToken,
        body: { status },
      });
      setNotice(
        status === 'active'
          ? 'Suscripción activada. Si el cliente no tenía QR y había stock disponible, se le asignó uno automáticamente.'
          : 'Estado de suscripción actualizado.'
      );
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar suscripción.');
    }
  };

  const handleGenerateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setError(null);
    setNotice(null);
    setGeneratingBatch(true);
    try {
      const res = await apiRequest<{
        batchNumber: number;
        wristbands: WristbandRecord[];
      }>('/api/admin/wristbands/batch', {
        method: 'POST',
        token: authToken,
        body: {
          count: batchCount,
          color: batchColor,
          size: batchSize,
        },
      });
      setSelectedBatchFilter(String(res.batchNumber));
      setNotice(
        `Lote #${res.batchNumber} creado con ${res.wristbands.length} códigos QR únicos listos para imprimir.`
      );
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar el lote.');
    } finally {
      setGeneratingBatch(false);
    }
  };

  const handleToggleWristbandStatus = async (
    wristbandId: number,
    currentStatus: string
  ) => {
    if (!authToken) return;
    setError(null);
    try {
      const nextStatus = currentStatus === 'available' ? 'paused' : 'available';
      await apiRequest(`/api/admin/wristbands/${wristbandId}/status`, {
        method: 'PATCH',
        token: authToken,
        body: { status: nextStatus },
      });
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cambiar estado.');
    }
  };

  const handleDownloadCsv = () => {
    if (visibleWristbands.length === 0) return;
    const header = 'codigo,lote,estado,color,talla,url_escaneo';
    const rows = visibleWristbands.map((w) => {
      const url = `${window.location.origin}/?qr=${w.code}`;
      return `${w.code},${w.batchNumber},${w.status},${w.color},${w.size},${url}`;
    });
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      selectedBatchFilter === 'all'
        ? 'helpmenow-pulseras-qr.csv'
        : `helpmenow-lote-${selectedBatchFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const m = data?.metrics;
  const activeNavMeta =
    ADMIN_NAV_ITEMS.find((item) => item.id === activeModule) || ADMIN_NAV_ITEMS[0];
  const paidOrderRatio =
    m && m.totalOrders > 0 ? Math.round((m.paidOrdersCount / m.totalOrders) * 100) : 0;
  const assignedBandRatio =
    m && m.totalWristbands > 0
      ? Math.round((m.assignedWristbands / m.totalWristbands) * 100)
      : 0;
  const activeSubRatio =
    m && m.totalUsers > 0
      ? Math.round((m.activeSubscriptionsCount / m.totalUsers) * 100)
      : 0;

  const selectModule = (mod: AdminModule) => {
    setActiveModule(mod);
    setMobileMenuOpen(false);
    setError(null);
    setNotice(null);
  };

  const adminInitials = (authUser?.fullName || authUser?.username || 'AD')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <div className="min-h-screen bg-[#EBF3FF] p-3 sm:p-5 lg:p-6 flex print:hidden">
        <div className="mx-auto w-full max-w-[1420px] flex flex-col lg:flex-row gap-4 lg:gap-6 min-h-[calc(100vh-1.5rem)] sm:min-h-[calc(100vh-2.5rem)] lg:min-h-[calc(100vh-3rem)]">
          {/* Left Floating Rounded Sidebar */}
          <aside className="lg:w-[260px] shrink-0 bg-[#0A2540] text-white rounded-[28px] shadow-[0_20px_50px_-20px_rgba(10,37,64,0.2)] flex flex-col justify-between overflow-hidden">
            <div>
              {/* Profile Header + Mobile Toggle */}
              <div className="p-5 flex items-center justify-between lg:block border-b border-white/10 lg:border-b-0">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-[#0057FF] border-2 border-[#8AB8FF]/40 flex items-center justify-center text-sm font-extrabold tracking-tight text-white shrink-0">
                    {adminInitials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {authUser?.fullName || 'Administrador'}
                    </p>
                    <p className="font-mono text-xs text-[#9EB8D9] truncate">
                      @{authUser?.username}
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

              {/* Left Sidebar Modules */}
              <nav
                aria-label="Módulos administrativos"
                className={`${
                  mobileMenuOpen ? 'block' : 'hidden'
                } lg:block px-3 pb-4 lg:pt-2 space-y-1`}
              >
                {ADMIN_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  const badgeCount =
                    item.id === 'orders'
                      ? m?.totalOrders
                      : item.id === 'subscriptions'
                      ? data?.subscriptions.length
                      : item.id === 'customers'
                      ? data?.users.length
                      : undefined;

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
                      {typeof badgeCount === 'number' && badgeCount > 0 && (
                        <span className="font-mono text-xs tabular-nums text-[#8AB8FF]">
                          {badgeCount}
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
            <header className="px-6 sm:px-8 py-5 border-b border-[#E6EFFF] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#0A2540] tracking-tight">
                  {activeModule === 'overview'
                    ? `Hola, ${authUser?.fullName || authUser?.username || 'Administrador'}`
                    : activeNavMeta.label}
                </h1>
                <p className="text-xs font-medium text-[#5B779B] mt-0.5 capitalize">
                  {todayFormatted} · Panel de administración
                </p>
              </div>

              <button
                type="button"
                onClick={loadDashboard}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#BFD6FF] bg-white hover:bg-[#F4F8FF] text-[#0A2540] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-4 h-4 text-[#0057FF]" />
                <span>Actualizar datos</span>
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

              {loading && !data ? (
                <div className="py-16 text-center text-sm text-[#4A678C]">
                  Cargando métricas y registros...
                </div>
              ) : activeModule === 'overview' && m ? (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  {/* Left-Center Overview Column */}
                  <div className="xl:col-span-8 space-y-6">
                    {/* Highlight Banner */}
                    <div className="rounded-2xl bg-[#0057FF] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-[#CFE2FF]">
                          Resumen financiero y operativo
                        </p>
                        <h2 className="text-lg sm:text-xl font-extrabold">
                          {m.uniquePaidCustomersCount}{' '}
                          {m.uniquePaidCustomersCount === 1
                            ? 'persona ha confirmado su pago'
                            : 'personas han confirmado su pago'}
                        </h2>
                        <p className="text-xs text-[#E6F0FF] tabular-nums">
                          Ingresos acumulados:{' '}
                          <span className="font-mono font-bold">
                            ${(m.totalRevenueCents / 100).toFixed(2)}
                          </span>{' '}
                          · QRs disponibles:{' '}
                          <span className="font-mono font-bold">
                            {m.availableWristbands}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => selectModule('batches')}
                        className="px-4 py-2.5 rounded-xl bg-white text-[#0057FF] hover:bg-[#EAF2FF] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Generar lote de 50 QRs
                      </button>
                    </div>

                    {/* 3 Clean Minimalist KPI Tiles */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <button
                        type="button"
                        onClick={() => selectModule('orders')}
                        className="text-left rounded-2xl border border-[#DCE8FF] bg-white hover:border-[#8AB8FF] p-5 transition-colors cursor-pointer"
                      >
                        <p className="font-mono text-3xl font-extrabold text-[#0A2540] tabular-nums">
                          {m.totalOrders}
                        </p>
                        <p className="text-xs font-semibold text-[#4A678C] mt-1">
                          Pedidos totales ({m.paidOrdersCount} pagados)
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => selectModule('subscriptions')}
                        className="text-left rounded-2xl border border-[#DCE8FF] bg-white hover:border-[#8AB8FF] p-5 transition-colors cursor-pointer"
                      >
                        <p className="font-mono text-3xl font-extrabold text-[#0057FF] tabular-nums">
                          {m.activeSubscriptionsCount}
                        </p>
                        <p className="text-xs font-semibold text-[#4A678C] mt-1">
                          Suscripciones activas
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => selectModule('customers')}
                        className="text-left rounded-2xl border border-[#DCE8FF] bg-white hover:border-[#8AB8FF] p-5 transition-colors cursor-pointer"
                      >
                        <p className="font-mono text-3xl font-extrabold text-[#0A2540] tabular-nums">
                          {m.totalUsers}
                        </p>
                        <p className="text-xs font-semibold text-[#4A678C] mt-1">
                          Cuentas registradas
                        </p>
                      </button>
                    </div>

                    {/* Latest Orders Preview */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-extrabold text-[#0A2540]">
                          Pedidos recientes
                        </h3>
                        <button
                          type="button"
                          onClick={() => selectModule('orders')}
                          className="text-xs font-bold text-[#0057FF] hover:underline cursor-pointer"
                        >
                          Ver todos
                        </button>
                      </div>

                      {data && data.orders.length > 0 ? (
                        <div className="divide-y divide-[#E6EFFF] rounded-2xl border border-[#DCE8FF] bg-white">
                          {data.orders.slice(0, 4).map((o) => (
                            <div
                              key={o.id}
                              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div>
                                <p className="text-sm font-bold text-[#0A2540]">
                                  {o.customerName}{' '}
                                  <span className="font-mono text-xs font-semibold text-[#0057FF]">
                                    · {o.orderCode}
                                  </span>
                                </p>
                                <p className="text-xs text-[#4A678C]">
                                  {o.paymentStatus === 'paid' ? 'Pagado' : 'Pendiente'} · Plan{' '}
                                  {o.planId} ·{' '}
                                  {o.assignedWristbandCode
                                    ? `Pulsera ${o.assignedWristbandCode}`
                                    : 'Sin asignar'}
                                </p>
                              </div>
                              <span className="font-mono text-sm font-extrabold text-[#0A2540] tabular-nums">
                                ${(o.totalCents / 100).toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-[#BFD6FF] p-6 text-center text-sm text-[#4A678C]">
                          Todavía no hay pedidos registrados.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right-Hand Minimalist Ice-Blue Summary Column (no yellow) */}
                  <aside className="xl:col-span-4 space-y-5">
                    <WristbandPrototypeCard onViewBatches={() => selectModule('batches')} />

                    <div className="rounded-2xl bg-[#F4F8FF] border border-[#DCE8FF] p-5 space-y-5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-extrabold text-[#0A2540]">
                          Rendimiento e inventario
                        </h3>
                        <span className="text-xs font-semibold text-[#0057FF]">
                          Tiempo real
                        </span>
                      </div>

                    <div className="space-y-3">
                      <div className="rounded-xl bg-white border border-[#DCE8FF] p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-[#0A2540]">Ingresos confirmados</span>
                          <span className="font-mono text-[#0057FF] tabular-nums">
                            ${(m.totalRevenueCents / 100).toFixed(2)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#E6EFFF] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0057FF]"
                            style={{ width: `${Math.max(8, paidOrderRatio)}%` }}
                          />
                        </div>
                        <p className="text-xs text-[#4A678C] tabular-nums">
                          {m.paidOrdersCount} de {m.totalOrders} pedidos pagados (
                          {paidOrderRatio}%)
                        </p>
                      </div>

                      <div className="rounded-xl bg-white border border-[#DCE8FF] p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-[#0A2540]">Inventario QR impreso</span>
                          <span className="font-mono text-[#0A2540] tabular-nums">
                            {m.availableWristbands}/{m.totalWristbands} libres
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#E6EFFF] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0057FF]"
                            style={{ width: `${Math.max(6, assignedBandRatio)}%` }}
                          />
                        </div>
                        <p className="text-xs text-[#4A678C] tabular-nums">
                          {m.assignedWristbands} pulseras asignadas ({assignedBandRatio}%)
                        </p>
                      </div>

                      <div className="rounded-xl bg-white border border-[#DCE8FF] p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-[#0A2540]">Suscripciones activas</span>
                          <span className="font-mono text-emerald-700 tabular-nums">
                            {m.activeSubscriptionsCount}/{m.totalUsers}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#E6EFFF] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600"
                            style={{ width: `${Math.max(6, activeSubRatio)}%` }}
                          />
                        </div>
                        <p className="text-xs text-[#4A678C] tabular-nums">
                          {activeSubRatio}% de cuentas con cobertura vigente
                        </p>
                      </div>
                    </div>
                    </div>
                  </aside>
                </div>
              ) : activeModule === 'orders' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {(['all', 'paid', 'pending'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setOrderFilter(f)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                          orderFilter === f
                            ? 'bg-[#0057FF] border-[#0057FF] text-white'
                            : 'bg-white border-[#BFD6FF] text-[#3B5575]'
                        }`}
                      >
                        {f === 'all'
                          ? `Todos (${data?.orders.length ?? 0})`
                          : f === 'paid'
                          ? `Pagados (${m?.paidOrdersCount ?? 0})`
                          : `Pendientes (${m?.pendingOrdersCount ?? 0})`}
                      </button>
                    ))}
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#BFD6FF] p-8 text-center text-sm text-[#4A678C]">
                      No hay pedidos en esta categoría todavía.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredOrders.map((o) => (
                        <div
                          key={o.id}
                          className="rounded-2xl border border-[#DCE8FF] bg-white p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono font-extrabold text-[#0057FF]">
                                {o.orderCode}
                              </span>
                              <span aria-hidden="true" className="text-[#9BBDF5]">
                                ·
                              </span>
                              <span
                                className={`font-bold ${
                                  o.paymentStatus === 'paid'
                                    ? 'text-emerald-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {o.paymentStatus === 'paid' ? 'Pagado' : 'Pendiente'}
                              </span>
                              <span aria-hidden="true" className="text-[#9BBDF5]">
                                ·
                              </span>
                              <span className="font-bold text-[#0A2540]">
                                {o.customerName}
                              </span>
                              {o.username && (
                                <span className="font-mono text-[#4A678C]">
                                  (@{o.username})
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#3B5575]">
                              {o.email} · {o.phone} · {o.address}
                            </p>
                            <p className="text-xs text-[#4A678C]">
                              Color: {o.color} · Talla: {o.size} · Plan: {o.planId} ·
                              Total:{' '}
                              <span className="font-mono font-bold text-[#0A2540] tabular-nums">
                                ${(o.totalCents / 100).toFixed(2)}
                              </span>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleOrderPayment(o.id, o.paymentStatus)}
                              className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                                o.paymentStatus === 'paid'
                                  ? 'bg-white border-[#BFD6FF] text-[#3B5575] hover:bg-amber-50'
                                  : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                              }`}
                            >
                              {o.paymentStatus === 'paid'
                                ? 'Pasar a pendiente'
                                : 'Confirmar pago'}
                            </button>

                            {o.assignedWristbandCode ? (
                              <button
                                type="button"
                                onClick={() => onTestQr(o.assignedWristbandCode!)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E8F1FF] text-[#0057FF] font-mono text-xs font-bold cursor-pointer"
                              >
                                <span>{o.assignedWristbandCode}</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            ) : availableWristbands.length > 0 ? (
                              <div className="flex items-center gap-1.5">
                                <select
                                  value={
                                    assignSelections[o.id] || availableWristbands[0].code
                                  }
                                  onChange={(e) =>
                                    setAssignSelections((prev) => ({
                                      ...prev,
                                      [o.id]: e.target.value,
                                    }))
                                  }
                                  className="rounded-xl border border-[#BFD6FF] bg-white px-2.5 py-2 font-mono text-xs text-[#0A2540]"
                                >
                                  {availableWristbands.slice(0, 50).map((w) => (
                                    <option key={w.id} value={w.code}>
                                      {w.code} (L#{w.batchNumber})
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => handleAssignWristband(o.id)}
                                  className="px-3 py-2 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-xs font-bold cursor-pointer"
                                >
                                  Asignar pulsera
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => selectModule('batches')}
                                className="px-3 py-2 rounded-xl border border-dashed border-[#0057FF] text-[#0057FF] text-xs font-bold cursor-pointer"
                              >
                                Generar lote QR
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : activeModule === 'subscriptions' ? (
                <div className="space-y-3">
                  {data?.subscriptions.length ? (
                    data.subscriptions.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-2xl border border-[#DCE8FF] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="text-sm font-extrabold text-[#0A2540]">
                              {s.fullName || s.username}
                            </span>
                            <span className="font-mono text-[#4A678C]">@{s.username}</span>
                            <span aria-hidden="true" className="text-[#9BBDF5]">
                              ·
                            </span>
                            <span
                              className={`font-bold ${
                                s.status === 'active'
                                  ? 'text-emerald-700'
                                  : s.status === 'past_due'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {s.status === 'active'
                                ? 'Activa'
                                : s.status === 'past_due'
                                ? 'Vencida'
                                : 'Pendiente'}
                            </span>
                          </div>
                          <p className="text-xs text-[#3B5575] tabular-nums">
                            Plan <span className="font-bold">{s.planId}</span> (
                            {s.billingCycleMonths} mes
                            {s.billingCycleMonths > 1 ? 'es' : ''}) · $
                            {(s.amountCents / 100).toFixed(2)} ·{' '}
                            {s.currentPeriodEnd
                              ? `Vence ${new Date(s.currentPeriodEnd).toLocaleDateString(
                                  'es-ES'
                                )}`
                              : 'Sin fecha de vigencia'}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {s.wristbandCodes && s.wristbandCodes.length > 0 ? (
                              s.wristbandCodes.map((code) => (
                                <button
                                  key={code}
                                  type="button"
                                  onClick={() => onTestQr(code)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E8F1FF] hover:bg-[#D4E4FF] text-[#0057FF] font-mono text-xs font-bold cursor-pointer"
                                >
                                  <span>QR asignado: {code}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </button>
                              ))
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#F4F8FF] border border-[#DCE8FF] text-xs font-semibold text-[#5B779B]">
                                Sin QR asignado
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleUpdateSubscriptionStatus(s.id, 'active')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Activar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSubscriptionStatus(s.id, 'past_due')
                            }
                            className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold cursor-pointer"
                          >
                            Marcar vencida
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[#BFD6FF] p-8 text-center text-sm text-[#4A678C]">
                      Aún no hay suscripciones registradas.
                    </div>
                  )}
                </div>
              ) : activeModule === 'customers' ? (
                <div className="space-y-3">
                  {data?.users.filter((u) => u.role !== 'admin').length ? (
                    data.users
                      .filter((u) => u.role !== 'admin')
                      .map((u) => (
                      <div
                        key={u.id}
                        className="rounded-2xl border border-[#DCE8FF] bg-white p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="text-sm font-extrabold text-[#0A2540]">
                              {u.fullName || u.username}
                            </span>
                            <span className="font-mono text-[#4A678C]">@{u.username}</span>
                            <span aria-hidden="true" className="text-[#9BBDF5]">
                              ·
                            </span>
                            <span className="font-semibold text-[#0057FF]">
                              Cliente
                            </span>
                            <span aria-hidden="true" className="text-[#9BBDF5]">
                              ·
                            </span>
                            <span
                              className={`font-bold ${
                                u.subscriptionStatus === 'active'
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {u.subscriptionStatus === 'active'
                                ? `Suscripción activa (${u.subscriptionPlanId || 'mensual'})`
                                : 'Suscripción pendiente'}
                            </span>
                          </div>

                          <p className="text-xs text-[#3B5575] tabular-nums">
                            Pedidos: <strong>{u.ordersCount}</strong> (pagados:{' '}
                            <strong>{u.paidOrdersCount}</strong>) · Ficha médica:{' '}
                            <strong
                              className={
                                u.medicalProfileFilled
                                  ? 'text-emerald-700'
                                  : 'text-[#5B779B]'
                              }
                            >
                              {u.medicalProfileFilled
                                ? 'Completada por el usuario'
                                : 'Vacía (pendiente por llenar)'}
                            </strong>
                          </p>

                          {u.medicalProfileFilled && u.medicalProfileSummary && (
                            <p className="text-xs text-[#4A678C]">
                              Titular: {u.medicalProfileSummary.fullName || '—'} · Grupo:{' '}
                              {u.medicalProfileSummary.bloodType || '—'} · Contacto:{' '}
                              {u.medicalProfileSummary.emergencyContactName || '—'}{' '}
                              {u.medicalProfileSummary.emergencyPhone
                                ? `(${u.medicalProfileSummary.emergencyPhone})`
                                : ''}
                            </p>
                          )}

                          {u.wristbandCodes.length > 0 ? (
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              {u.wristbandCodes.map((code) => (
                                <button
                                  key={code}
                                  type="button"
                                  onClick={() => onTestQr(code)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F1FF] hover:bg-[#D4E4FF] text-[#0057FF] font-mono text-xs font-bold cursor-pointer"
                                >
                                  <span>QR asignado: {code}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </button>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs font-semibold text-[#5B779B]">
                              Sin QR asignado todavía
                            </p>
                          )}
                        </div>

                        <div className="text-xs text-[#5B779B] shrink-0 tabular-nums">
                          Registro:{' '}
                          {new Date(u.createdAt).toLocaleDateString('es-ES', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[#BFD6FF] p-8 text-center text-sm text-[#4A678C]">
                      Aún no hay usuarios registrados.
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Live Inventory Summary Bar */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-2xl border border-[#DCE8FF] bg-[#F4F8FF] px-4 py-3.5">
                      <p className="font-mono text-2xl font-extrabold text-[#0057FF] tabular-nums">
                        {m?.availableWristbands ?? 0}
                      </p>
                      <p className="text-xs font-bold text-[#0A2540] mt-0.5">
                        QRs disponibles para asignar
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#DCE8FF] bg-white px-4 py-3.5">
                      <p className="font-mono text-2xl font-extrabold text-[#0A2540] tabular-nums">
                        {m?.assignedWristbands ?? 0}
                      </p>
                      <p className="text-xs font-bold text-[#4A678C] mt-0.5">
                        QRs asignados a clientes
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#DCE8FF] bg-white px-4 py-3.5">
                      <p className="font-mono text-2xl font-extrabold text-[#0A2540] tabular-nums">
                        {m?.totalWristbands ?? 0}
                      </p>
                      <p className="text-xs font-bold text-[#4A678C] mt-0.5">
                        Total en lotes generados
                      </p>
                    </div>
                  </div>

                  {/* QR Code & Camera Search Bar */}
                  <div className="rounded-2xl border border-[#DCE8FF] bg-white p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-[#5B779B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={batchSearchQuery}
                          onChange={(e) => setBatchSearchQuery(e.target.value)}
                          placeholder="Buscar QR por código (ej. HMN-4K8P2R) o @usuario asignado..."
                          className="w-full rounded-xl border border-[#BFD6FF] bg-[#F8FBFF] pl-10 pr-20 py-2.5 text-xs sm:text-sm text-[#0A2540] placeholder:text-[#7D97B8] focus:border-[#0057FF] focus:bg-white focus:outline-none"
                        />
                        {batchSearchQuery.trim() && (
                          <button
                            type="button"
                            onClick={() => setBatchSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-lg text-xs font-bold text-[#0057FF] hover:bg-[#E8F1FF] cursor-pointer"
                          >
                            Limpiar
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setBatchScannerOpen(true)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0A2540] hover:bg-[#13355B] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Camera className="w-4 h-4 text-[#60A5FA]" />
                        <span>Buscar QR con cámara</span>
                      </button>
                    </div>

                    {batchSearchQuery.trim() && (
                      <div className="rounded-xl bg-[#F4F8FF] border border-[#DCE8FF] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        {searchedQrRecord ? (
                          <>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-extrabold text-[#0057FF]">
                                {searchedQrRecord.code}
                              </span>
                              <span className="text-[#4A678C]">
                                · Lote #{searchedQrRecord.batchNumber}
                              </span>
                              <span
                                className={`font-bold ${
                                  searchedQrRecord.status === 'available'
                                    ? 'text-emerald-700'
                                    : searchedQrRecord.status === 'assigned'
                                    ? 'text-[#0057FF]'
                                    : 'text-[#5B779B]'
                                }`}
                              >
                                ·{' '}
                                {searchedQrRecord.status === 'available'
                                  ? 'Disponible'
                                  : searchedQrRecord.status === 'assigned'
                                  ? `Asignada a @${
                                      searchedQrRecord.ownerUsername || 'cliente'
                                    }`
                                  : 'Pausada'}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onTestQr(searchedQrRecord.code)}
                              className="inline-flex items-center gap-1 font-bold text-[#0057FF] hover:underline cursor-pointer"
                            >
                              <span>Ver ficha QR</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </>
                        ) : (
                          <span className="text-[#3B5575]">
                            Mostrando{' '}
                            <strong className="font-mono">{visibleWristbands.length}</strong>{' '}
                            coincidencia{visibleWristbands.length === 1 ? '' : 's'} para{' '}
                            <span className="font-mono font-bold text-[#0A2540]">
                              {batchSearchQuery.trim()}
                            </span>
                            .
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <form
                    onSubmit={handleGenerateBatch}
                    className="rounded-2xl bg-[#F4F8FF] border border-[#CFE0FF] p-4 flex flex-wrap items-end gap-3"
                  >
                    <div>
                      <label className="block text-xs font-bold text-[#0A2540] mb-1">
                        Cantidad a imprimir
                      </label>
                      <select
                        value={batchCount}
                        onChange={(e) => setBatchCount(Number(e.target.value))}
                        className="rounded-xl border border-[#BFD6FF] bg-white px-3 py-2 text-xs font-bold text-[#0A2540]"
                      >
                        <option value={10}>10 pulseras QR</option>
                        <option value={25}>25 pulseras QR</option>
                        <option value={50}>50 pulseras QR (Lote estándar)</option>
                        <option value={100}>100 pulseras QR</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#0A2540] mb-1">
                        Color de lote
                      </label>
                      <select
                        value={batchColor}
                        onChange={(e) =>
                          setBatchColor(e.target.value as 'black' | 'cobalt' | 'polar')
                        }
                        className="rounded-xl border border-[#BFD6FF] bg-white px-3 py-2 text-xs font-bold text-[#0A2540]"
                      >
                        <option value="black">Gris Grafito</option>
                        <option value="cobalt">Azul Intenso</option>
                        <option value="polar">Blanco Hielo</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#0A2540] mb-1">
                        Talla
                      </label>
                      <select
                        value={batchSize}
                        onChange={(e) =>
                          setBatchSize(e.target.value as 'standard' | 'child')
                        }
                        className="rounded-xl border border-[#BFD6FF] bg-white px-3 py-2 text-xs font-bold text-[#0A2540]"
                      >
                        <option value="standard">Estándar</option>
                        <option value="child">Infantil</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={generatingBatch}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      <Plus className="w-4 h-4" />
                      <span>
                        {generatingBatch
                          ? 'Generando...'
                          : `Generar ${batchCount} pulseras QR`}
                      </span>
                    </button>
                  </form>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-bold text-[#0A2540]">
                        Ver lote:
                      </label>
                      <select
                        value={selectedBatchFilter}
                        onChange={(e) => setSelectedBatchFilter(e.target.value)}
                        className="rounded-xl border border-[#BFD6FF] bg-white px-3 py-1.5 text-xs font-bold text-[#0A2540]"
                      >
                        <option value="all">Últimas 100 pulseras</option>
                        {batchNumbers.map((bn) => (
                          <option key={bn} value={String(bn)}>
                            Lote #{bn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadCsv}
                        disabled={visibleWristbands.length === 0}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#BFD6FF] bg-white hover:bg-[#F4F8FF] text-xs font-bold text-[#0A2540] cursor-pointer disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5 text-[#0057FF]" />
                        <span>Exportar CSV (láser)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        disabled={visibleWristbands.length === 0}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A2540] hover:bg-[#13355B] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Imprimir planilla ({visibleWristbands.length} QRs)</span>
                      </button>
                    </div>
                  </div>

                  {visibleWristbands.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#BFD6FF] p-8 text-center text-sm text-[#4A678C]">
                      {batchSearchQuery.trim()
                        ? `No se encontró ningún código QR que coincida con "${batchSearchQuery.trim()}".`
                        : 'Todavía no has generado ningún lote de pulseras. Haz clic en "Generar 50 pulseras QR" arriba para crear tu primer lote pre-impreso.'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3">
                      {visibleWristbands.map((w) => (
                        <div
                          key={w.id}
                          className="rounded-2xl border border-[#DCE8FF] bg-white p-3 flex flex-col items-center text-center"
                        >
                          {qrMap[w.code] ? (
                            <img
                              src={qrMap[w.code]}
                              alt={`QR ${w.code}`}
                              className="w-24 h-24 rounded-lg border border-[#E6EFFF]"
                            />
                          ) : (
                            <div className="w-24 h-24 rounded-lg bg-[#F4F8FF] flex items-center justify-center">
                              <QrCode className="w-8 h-8 text-[#0057FF]" />
                            </div>
                          )}
                          <p className="mt-2 font-mono text-xs font-extrabold text-[#0A2540]">
                            {w.code}
                          </p>
                          <p className="text-xs text-[#5B779B]">Lote #{w.batchNumber}</p>
                          <p
                            className={`mt-1 text-xs font-bold ${
                              w.status === 'available'
                                ? 'text-emerald-700'
                                : w.status === 'assigned'
                                ? 'text-[#0057FF]'
                                : 'text-[#5B779B]'
                            }`}
                          >
                            {w.status === 'available'
                              ? 'Disponible'
                              : w.status === 'assigned'
                              ? `@${w.ownerUsername || 'Asignada'}`
                              : 'Pausada'}
                          </p>

                          <div className="mt-2 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onTestQr(w.code)}
                              className="px-2 py-1 rounded-lg bg-[#F4F8FF] hover:bg-[#E0EEFF] text-[#0057FF] text-xs font-bold cursor-pointer"
                            >
                              Probar
                            </button>
                            {w.status !== 'assigned' && (
                              <button
                                type="button"
                                onClick={() => handleToggleWristbandStatus(w.id, w.status)}
                                className="px-2 py-1 rounded-lg border border-[#DCE8FF] text-[#3B5575] text-xs font-bold cursor-pointer"
                              >
                                {w.status === 'available' ? 'Pausar' : 'Activar'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Print-only clean 5-column QR sheet */}
      <div className="hidden print:block p-6 bg-white text-[#0A2540]">
        <div className="mb-4 border-b border-slate-300 pb-2 flex items-center justify-between">
          <h1 className="text-lg font-extrabold">
            HelpMeNow — Planilla de Pulseras QR Pre-Impresas
          </h1>
          <span className="font-mono text-xs tabular-nums">
            Total: {visibleWristbands.length} códigos
          </span>
        </div>
        <div className="grid grid-cols-5 gap-4">
          {visibleWristbands.map((w) => (
            <div
              key={w.id}
              className="border border-slate-300 rounded-lg p-2 flex flex-col items-center text-center break-inside-avoid"
            >
              {qrMap[w.code] && (
                <img src={qrMap[w.code]} alt={w.code} className="w-24 h-24" />
              )}
              <p className="mt-1 font-mono text-[11px] font-bold">{w.code}</p>
              <p className="text-[9px] text-slate-500">
                Lote #{w.batchNumber} · {w.color}
              </p>
            </div>
          ))}
        </div>
      </div>

      <QrCameraScannerModal
        isOpen={batchScannerOpen}
        onClose={() => setBatchScannerOpen(false)}
        onDetected={(detectedCode) => {
          setBatchScannerOpen(false);
          setBatchSearchQuery(detectedCode);
        }}
      />
    </>
  );
};
