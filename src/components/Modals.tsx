import React, { useEffect, useState } from 'react';
import {
  X,
  CheckCircle2,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
  CreditCard,
  ArrowLeft,
  ArrowRight,
  Check,
  Sparkles,
  Truck,
  ShieldCheck,
} from 'lucide-react';
import {
  PlanId,
  ProfileKey,
  SUBSCRIPTION_PLANS,
  WristbandColor,
} from '../data/helpMeNowData';
import { BrandLogo } from './BrandLogo';
import { apiRequest, AuthUser, OrderRecord } from '../utils/api';

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProfile: ProfileKey;
  initialColor: WristbandColor;
  initialPlan: PlanId;
  onColorChange: (color: WristbandColor) => void;
  authToken: string | null;
  authUser: AuthUser | null;
  onOrderCreated?: (order: OrderRecord) => void;
  onGoToDashboard?: () => void;
}

const ORDER_STEPS = [
  { id: 1, label: 'Pulsera', title: 'Personaliza tu pulsera' },
  { id: 2, label: 'Plan', title: 'Elige tu plan de cobertura' },
  { id: 3, label: 'Envío', title: 'Datos de contacto y envío' },
  { id: 4, label: 'Pago', title: 'Resumen y confirmación' },
] as const;

const PROFILE_OPTIONS: Array<{
  id: ProfileKey;
  title: string;
  subtitle: string;
}> = [
  { id: 'senior', title: 'Persona Mayor', subtitle: 'Seguimiento clínico y contacto rápido' },
  { id: 'child', title: 'Infantil / Colegio', subtitle: 'Alergias y aviso inmediato a padres' },
  { id: 'athlete', title: 'Deporte / Ruta', subtitle: 'Resistente al agua y sudor IP68' },
];

export const OrderModal: React.FC<OrderModalProps> = ({
  isOpen,
  onClose,
  initialProfile,
  initialColor,
  initialPlan,
  onColorChange,
  authToken,
  authUser,
  onOrderCreated,
  onGoToDashboard,
}) => {
  const [step, setStep] = useState<number>(1);
  const [profile, setProfile] = useState<ProfileKey>(initialProfile);
  const [size, setSize] = useState<'child' | 'standard'>('standard');
  const [color, setColor] = useState<WristbandColor>(initialColor);
  const [planId, setPlanId] = useState<PlanId>(initialPlan);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [payNow, setPayNow] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setProfile(initialProfile);
      setColor(initialColor);
      setPlanId(initialPlan);
      setSize(initialProfile === 'child' ? 'child' : 'standard');
      setFullName(authUser?.fullName || '');
      const rawEmail = authUser?.email || '';
      setEmail(rawEmail.endsWith('@users.helpmenow.app') ? '' : rawEmail);
      setPayNow(true);
      setError(null);
      setCreatedOrder(null);
    }
  }, [isOpen, initialProfile, initialColor, initialPlan, authUser]);

  if (!isOpen) return null;

  const selectedPlanObj =
    SUBSCRIPTION_PLANS.find((p) => p.id === planId) || SUBSCRIPTION_PLANS[0];
  const totalToday = 25 + selectedPlanObj.totalPrice;
  const currentStepMeta = ORDER_STEPS.find((s) => s.id === step) || ORDER_STEPS[0];
  const progressPercent = (step / ORDER_STEPS.length) * 100;

  const colorLabel =
    color === 'cobalt'
      ? 'Azul Intenso'
      : color === 'polar'
      ? 'Blanco Hielo'
      : 'Gris Grafito';

  const profileLabel =
    PROFILE_OPTIONS.find((p) => p.id === profile)?.title || 'Persona Mayor';

  const validateShippingStep = () => {
    if (!fullName.trim()) {
      setError('Ingresa el nombre completo del titular para el envío.');
      return false;
    }
    if (phone.trim().length < 7) {
      setError('Ingresa un teléfono de contacto válido (mínimo 7 dígitos).');
      return false;
    }
    if (!email.includes('@') || !email.includes('.')) {
      setError('Ingresa un correo electrónico válido para recibir la confirmación.');
      return false;
    }
    if (address.trim().length < 5) {
      setError('Ingresa la dirección completa de envío.');
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    setError(null);
    if (step === 3 && !validateShippingStep()) {
      return;
    }
    setStep((prev) => Math.min(4, prev + 1));
  };

  const handlePrevStep = () => {
    setError(null);
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleJumpToStep = (targetStep: number) => {
    if (targetStep < step) {
      setError(null);
      setStep(targetStep);
      return;
    }
    if (targetStep === step + 1) {
      handleNextStep();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateShippingStep()) {
      setStep(3);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: OrderRecord }>('/api/orders', {
        method: 'POST',
        token: authToken,
        body: {
          customerName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          profileType: profile,
          color,
          size,
          planId,
          payNow,
        },
      });
      setCreatedOrder(res.order);
      onOrderCreated?.(res.order);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo registrar tu pedido.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2540]/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
    >
      <div className="relative w-full max-w-2xl rounded-3xl bg-white border border-[#CFE0FF] shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-5 bg-[#F4F8FF] border-b border-[#DCE8FF]">
          <div>
            <h2 id="order-modal-title" className="text-xl font-extrabold text-[#0A2540]">
              Solicitar pulsera HelpMeNow
            </h2>
            <p className="text-xs font-medium text-[#4A678C] mt-0.5">
              {createdOrder
                ? 'Solicitud completada'
                : `Paso ${step} de ${ORDER_STEPS.length} · ${currentStepMeta.title}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="w-9 h-9 rounded-lg bg-white border border-[#CFE0FF] text-[#3B5575] hover:text-[#0A2540] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Visual Step Progress Bar */}
        {!createdOrder && (
          <div className="px-6 pt-5 pb-4 bg-white border-b border-[#E6EFFF] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#0057FF]">
                Paso {step} de {ORDER_STEPS.length}: {currentStepMeta.label}
              </span>
              <span className="font-mono text-[#4A678C]">
                {Math.round(progressPercent)}%
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-[#E6EFFF] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0057FF] transition-all duration-300 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-4 gap-2 pt-1">
              {ORDER_STEPS.map((item) => {
                const isDone = item.id < step;
                const isActive = item.id === step;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleJumpToStep(item.id)}
                    disabled={item.id > step + 1}
                    className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold border transition-colors ${
                      isActive
                        ? 'bg-[#0057FF] border-[#0057FF] text-white shadow-xs cursor-pointer'
                        : isDone
                        ? 'bg-[#E8F1FF] border-[#BFD6FF] text-[#0057FF] hover:bg-[#DCE8FF] cursor-pointer'
                        : 'bg-[#F8FBFF] border-[#E6EFFF] text-[#7D97B8] cursor-default'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 ${
                        isActive
                          ? 'bg-white text-[#0057FF]'
                          : isDone
                          ? 'bg-[#0057FF] text-white'
                          : 'bg-[#E2ECFA] text-[#5B779B]'
                      }`}
                    >
                      {isDone ? <Check className="w-2.5 h-2.5" /> : item.id}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {createdOrder ? (
          <div className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-[#E0EEFF] text-[#0057FF] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <p className="font-mono text-xs font-bold text-[#0057FF]">
                PEDIDO REGISTRADO · {createdOrder.orderCode}
              </p>
              <h3 className="mt-1.5 text-2xl font-extrabold text-[#0A2540]">
                {createdOrder.paymentStatus === 'paid'
                  ? `Pago y pedido confirmados para ${createdOrder.customerName}`
                  : `Pedido pendiente de pago para ${createdOrder.customerName}`}
              </h3>
              <p className="mt-2 text-sm text-[#3B5575]">
                {createdOrder.paymentStatus === 'paid'
                  ? 'Tu pedido quedó marcado como pagado en el sistema. Cuando recibas tu pulsera física impresa, podrás vincular su código QR y llenar tu ficha médica cuando gustes.'
                  : 'Tu pedido quedó registrado como pendiente. Puedes completar el pago o renovarlo desde tu cuenta.'}
              </p>
            </div>

            <div className="rounded-2xl bg-[#F4F8FF] border border-[#D4E4FF] p-5 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-[#4A678C]">Pulsera física ($25):</span>
                <span className="font-semibold text-[#0A2540]">
                  {colorLabel} · Talla {size === 'child' ? 'Infantil' : 'Estándar'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4A678C]">Plan de suscripción:</span>
                <span className="font-semibold text-[#0A2540]">
                  {selectedPlanObj.name} (${selectedPlanObj.totalPrice.toFixed(2)})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4A678C]">Estado del pago:</span>
                <span
                  className={`font-bold ${
                    createdOrder.paymentStatus === 'paid'
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {createdOrder.paymentStatus === 'paid' ? 'Pagado' : 'Pendiente'}
                </span>
              </div>
              <div className="pt-2 border-t border-[#DCE8FF] flex justify-between text-base font-extrabold text-[#0057FF]">
                <span>Total:</span>
                <span className="font-mono tabular-nums">
                  ${(createdOrder.totalCents / 100).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {onGoToDashboard && (
                <button
                  type="button"
                  onClick={onGoToDashboard}
                  className="flex-1 py-3 px-5 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  Ir a mi Dashboard
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className={`py-3 px-5 rounded-xl font-semibold text-sm transition-colors cursor-pointer ${
                  onGoToDashboard
                    ? 'sm:w-auto border border-[#BFD6FF] bg-white hover:bg-[#F4F8FF] text-[#0057FF]'
                    : 'w-full bg-[#0057FF] hover:bg-[#0046D1] text-white'
                }`}
              >
                Volver a HelpMeNow
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-2">
                    1. ¿Para quién es la pulsera?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {PROFILE_OPTIONS.map((opt) => {
                      const active = profile === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setProfile(opt.id);
                            if (opt.id === 'child') setSize('child');
                          }}
                          className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                            active
                              ? 'bg-[#F4F8FF] border-[#0057FF] ring-2 ring-[#0057FF]/15'
                              : 'bg-white border-[#D4E4FF] hover:border-[#8AB8FF]'
                          }`}
                        >
                          <p className="text-sm font-extrabold text-[#0A2540]">
                            {opt.title}
                          </p>
                          <p className="mt-1 text-xs text-[#4A678C] leading-snug">
                            {opt.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-2">
                    2. Elige la talla del brazalete
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSize('child')}
                      className={`p-3.5 rounded-2xl text-left border transition-colors cursor-pointer ${
                        size === 'child'
                          ? 'bg-[#0057FF] border-[#0057FF] text-white'
                          : 'bg-[#F4F8FF] border-[#D4E4FF] text-[#0A2540] hover:border-[#8AB8FF]'
                      }`}
                    >
                      <p className="text-sm font-extrabold">Talla Infantil</p>
                      <p
                        className={`text-xs mt-0.5 ${
                          size === 'child' ? 'text-[#DCE8FF]' : 'text-[#4A678C]'
                        }`}
                      >
                        Muñecas de 14 a 17 cm
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSize('standard')}
                      className={`p-3.5 rounded-2xl text-left border transition-colors cursor-pointer ${
                        size === 'standard'
                          ? 'bg-[#0057FF] border-[#0057FF] text-white'
                          : 'bg-[#F4F8FF] border-[#D4E4FF] text-[#0A2540] hover:border-[#8AB8FF]'
                      }`}
                    >
                      <p className="text-sm font-extrabold">Talla Estándar</p>
                      <p
                        className={`text-xs mt-0.5 ${
                          size === 'standard' ? 'text-[#DCE8FF]' : 'text-[#4A678C]'
                        }`}
                      >
                        Muñecas de 17 a 22 cm
                      </p>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-2">
                    3. Color de silicona clínica ($25 pago único)
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setColor('black');
                        onColorChange('black');
                      }}
                      className={`py-3 px-3 rounded-2xl text-xs font-bold border flex items-center justify-center gap-2 cursor-pointer ${
                        color === 'black'
                          ? 'bg-white border-[#0057FF] text-[#0A2540] ring-2 ring-[#0057FF]/15'
                          : 'bg-[#F4F8FF] border-[#D4E4FF] text-[#3B5575]'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-[#252B34] border border-[#11161D] shrink-0" />
                      <span>Gris Grafito</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setColor('cobalt');
                        onColorChange('cobalt');
                      }}
                      className={`py-3 px-3 rounded-2xl text-xs font-bold border flex items-center justify-center gap-2 cursor-pointer ${
                        color === 'cobalt'
                          ? 'bg-white border-[#0057FF] text-[#0A2540] ring-2 ring-[#0057FF]/15'
                          : 'bg-[#F4F8FF] border-[#D4E4FF] text-[#3B5575]'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-[#0052CC] shrink-0" />
                      <span>Azul Intenso</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setColor('polar');
                        onColorChange('polar');
                      }}
                      className={`py-3 px-3 rounded-2xl text-xs font-bold border flex items-center justify-center gap-2 cursor-pointer ${
                        color === 'polar'
                          ? 'bg-white border-[#0057FF] text-[#0A2540] ring-2 ring-[#0057FF]/15'
                          : 'bg-[#F4F8FF] border-[#D4E4FF] text-[#3B5575]'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-[#EDF3FC] border border-[#9BBDF5] shrink-0" />
                      <span>Blanco Hielo</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <p className="text-xs font-bold text-[#0A2540]">
                  Selecciona el plan para mantener activa tu hoja médica QR:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SUBSCRIPTION_PLANS.map((p) => {
                    const active = planId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPlanId(p.id)}
                        className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                          active
                            ? 'bg-[#F4F8FF] border-[#0057FF] ring-2 ring-[#0057FF]/15'
                            : 'bg-white border-[#DCE8FF] hover:border-[#8AB8FF]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0057FF]">
                            {p.billingCycle}
                          </span>
                          {p.savingsNote && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                              <Sparkles className="w-3 h-3" />
                              <span>{p.savingsNote}</span>
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex items-baseline justify-between gap-2">
                          <span className="text-base font-extrabold text-[#0A2540]">
                            {p.name}
                          </span>
                          <span className="font-mono text-xl font-extrabold text-[#0057FF]">
                            ${p.totalPrice.toFixed(p.totalPrice % 1 === 0 ? 0 : 2)}
                          </span>
                        </div>
                        <p className="text-xs text-[#4A678C] mt-0.5">
                          Equivale a {p.monthlyEquivalent}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0057FF] bg-[#F4F8FF] border border-[#DCE8FF] rounded-xl px-3.5 py-2.5">
                  <Truck className="w-4 h-4 shrink-0" />
                  <span>
                    Ingresa los datos de contacto y dirección donde enviaremos tu pulsera física.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#0A2540] mb-1">
                      Nombre completo del destinatario
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ej. Lucía Salgado"
                      className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#0A2540] mb-1">
                      Teléfono de contacto
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+34 612 000 000"
                      className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-1">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0A2540] mb-1">
                    Dirección completa de envío
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Calle, número, ciudad y código postal"
                    className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#F4F8FF] border border-[#CFE0FF] p-4 space-y-2.5 text-sm">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#0057FF] pb-1 border-b border-[#DCE8FF]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Resumen de tu solicitud</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#4A678C]">Pulsera física ($25):</span>
                    <span className="font-semibold text-[#0A2540] text-right">
                      {profileLabel} · {colorLabel} · Talla{' '}
                      {size === 'child' ? 'Infantil' : 'Estándar'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#4A678C]">Plan seleccionado:</span>
                    <span className="font-semibold text-[#0A2540]">
                      {selectedPlanObj.name} ($
                      {selectedPlanObj.totalPrice.toFixed(
                        selectedPlanObj.totalPrice % 1 === 0 ? 0 : 2
                      )}
                      )
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#4A678C]">Envío a:</span>
                    <span className="font-semibold text-[#0A2540] text-right">
                      {fullName} · {address}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-[#4A678C]">Contacto:</span>
                    <span className="font-semibold text-[#0A2540] text-right">
                      {phone} · {email}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#DCE8FF] flex justify-between items-baseline">
                    <span className="font-bold text-[#0A2540]">Total hoy:</span>
                    <span className="font-mono text-2xl font-extrabold text-[#0057FF] tabular-nums">
                      ${totalToday.toFixed(totalToday % 1 === 0 ? 0 : 2)}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-[#F8FBFF] border border-[#DCE8FF] p-3.5 space-y-2.5">
                  <p className="text-xs text-[#2D4769] leading-relaxed">
                    <strong>Nota sobre tu ficha médica:</strong> todos tus datos clínicos
                    comienzan vacíos para que tú los completes con calma cuando gustes desde tu
                    panel.
                  </p>
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-[#0A2540] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={payNow}
                      onChange={(e) => setPayNow(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#0057FF]"
                    />
                    <span className="inline-flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-[#0057FF]" />
                      <span>Confirmar pago ahora (activa pedido y suscripción)</span>
                    </span>
                  </label>
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            {/* Step Navigation Footer */}
            <div className="pt-2 border-t border-[#E6EFFF] flex items-center justify-between gap-3">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#BFD6FF] bg-white hover:bg-[#F4F8FF] text-xs sm:text-sm font-bold text-[#0A2540] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Anterior</span>
                </button>
              ) : (
                <div className="text-xs font-medium text-[#4A678C]">
                  Pulsera $25 + {selectedPlanObj.name}
                </div>
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white font-semibold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
                >
                  <span>
                    {step === 1
                      ? 'Siguiente: Elegir plan'
                      : step === 2
                      ? 'Siguiente: Datos de envío'
                      : 'Siguiente: Revisar y pagar'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-6 py-3 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Procesando...'
                      : payNow
                      ? 'Pagar y solicitar'
                      : 'Registrar pedido'}
                  </span>
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (token: string, user: AuthUser) => void;
  initialTab?: 'login' | 'register';
  pendingQrCode?: string | null;
  pendingOrder?: boolean;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  initialTab = 'login',
  pendingQrCode,
  pendingOrder = false,
}) => {
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setError(null);
      setPassword('');
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = tab === 'register' ? '/api/auth/register' : '/api/auth/login';

      const res = await apiRequest<{ token: string; user: AuthUser }>(endpoint, {
        method: 'POST',
        body: {
          username: username.trim(),
          password,
          fullName: fullName.trim() || undefined,
        },
      });
      onAuthSuccess(res.token, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de autenticación.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2540]/60 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#CFE0FF] shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 bg-[#F4F8FF] border-b border-[#DCE8FF]">
          <BrandLogo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar acceso"
            className="w-9 h-9 rounded-lg bg-white border border-[#CFE0FF] text-[#3B5575] hover:text-[#0A2540] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-7">
          {pendingQrCode && (
            <div className="mb-4 rounded-xl bg-[#E8F1FF] border border-[#BFD6FF] px-3.5 py-2.5 text-xs font-semibold text-[#0057FF]">
              Inicia sesión o regístrate para vincular la pulsera{' '}
              <span className="font-mono">{pendingQrCode}</span> a tu cuenta.
            </div>
          )}

          {!pendingQrCode && pendingOrder && (
            <div className="mb-4 rounded-xl bg-[#E8F1FF] border border-[#BFD6FF] px-3.5 py-2.5 text-xs font-semibold text-[#0057FF]">
              Inicia sesión o regístrate para continuar con tu solicitud de pulsera.
            </div>
          )}

          {/* Customer Mode Tabs (Entrar / Registro) */}
          <div className="grid grid-cols-2 gap-1.5 bg-[#F4F8FF] p-1 rounded-xl border border-[#DCE8FF]">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tab === 'login'
                  ? 'bg-[#0057FF] text-white shadow-xs'
                  : 'text-[#3B5575] hover:text-[#0A2540]'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Entrar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tab === 'register'
                  ? 'bg-[#0057FF] text-white shadow-xs'
                  : 'text-[#3B5575] hover:text-[#0A2540]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Registro</span>
            </button>
          </div>

          <div className="mt-5">
            <h2 id="login-modal-title" className="text-xl font-extrabold text-[#0A2540]">
              {tab === 'register'
                ? 'Crear cuenta simple'
                : 'Iniciar sesión en tu cuenta'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#3B5575]">
              {tab === 'register'
                ? 'Solo necesitas un usuario y contraseña para gestionar tu pulsera y suscripción.'
                : 'Vincula tu pulsera impresa, edita tu ficha clínica o revisa tu plan.'}
            </p>
          </div>

          <form onSubmit={handlePasswordAuth} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                Usuario
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ej. lucia_salgado"
                autoComplete="username"
                className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
              />
            </div>

            {tab === 'register' && (
              <div>
                <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                  Nombre completo (opcional)
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Lucía Salgado"
                  className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#0A2540] mb-1.5">
                Contraseña {tab === 'register' ? '(mínimo 6 caracteres)' : ''}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                  className="w-full rounded-xl border border-[#BFD6FF] px-3.5 py-2.5 pr-10 text-sm text-[#0A2540] placeholder:text-[#8DA7C7] focus:border-[#0057FF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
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

            {error && (
              <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading
                ? 'Procesando...'
                : tab === 'register'
                ? 'Crear cuenta'
                : 'Entrar a mi cuenta'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
