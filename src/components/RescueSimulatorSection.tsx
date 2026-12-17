import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from 'motion/react';
import {
  PhoneCall,
  MapPin,
  Droplet,
  AlertCircle,
  Pill,
  HeartHandshake,
  PhoneOff,
  QrCode,
  ArrowLeft,
  Send,
  CheckCheck,
  RotateCcw,
  MessageCircle,
  Navigation,
} from 'lucide-react';
import { ProfileKey, RESCUE_PROFILES } from '../data/helpMeNowData';

interface RescueSimulatorSectionProps {
  activeProfile: ProfileKey;
  onSelectProfile: (profile: ProfileKey) => void;
  onOpenOrder: (profile: ProfileKey) => void;
}

type ShareStep = 'idle' | 'map-drop' | 'whatsapp-draft' | 'whatsapp-sent';

const DEMO_STEPS = [
  {
    index: '01',
    title: 'Lectura QR y hoja clínica',
    subtitle: 'Alergias, grupo sanguíneo, tratamiento vigente y pautas de calma al instante.',
    shortLabel: 'Hoja QR',
  },
  {
    index: '02',
    title: 'Punto exacto sobre el mapa',
    subtitle: 'Ubica calle y coordenadas precisas del lugar donde se brinda ayuda.',
    shortLabel: 'Mapa GPS',
  },
  {
    index: '03',
    title: 'Aviso directo por WhatsApp',
    subtitle: 'Envía el mapa y el código de la pulsera al contacto familiar prioritario.',
    shortLabel: 'WhatsApp',
  },
];

export const RescueSimulatorSection: React.FC<RescueSimulatorSectionProps> = ({
  activeProfile,
  onSelectProfile,
  onOpenOrder,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  const [scrollStage, setScrollStage] = useState<0 | 1 | 2>(0);
  const [manualStep, setManualStep] = useState<ShareStep | null>(null);
  const [callActive, setCallActive] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const timersRef = useRef<number[]>([]);

  const profile = RESCUE_PROFILES[activeProfile];

  const clearShareTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const nextStage: 0 | 1 | 2 = latest < 0.34 ? 0 : latest < 0.68 ? 1 : 2;
    setScrollStage((prev) => {
      if (prev !== nextStage) {
        clearShareTimers();
        setManualStep(null);
        return nextStage;
      }
      return prev;
    });
  });

  useEffect(() => {
    clearShareTimers();
    setCallActive(false);
    setCallSeconds(0);
    setManualStep(null);
    return () => clearShareTimers();
  }, [activeProfile]);

  useEffect(() => {
    if (!callActive) return;
    const interval = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [callActive]);

  const scrollDrivenStep: ShareStep =
    scrollStage === 0 ? 'idle' : scrollStage === 1 ? 'map-drop' : 'whatsapp-sent';
  const effectiveShareStep: ShareStep = manualStep ?? scrollDrivenStep;

  const activeStepIndex: 0 | 1 | 2 =
    effectiveShareStep === 'idle'
      ? 0
      : effectiveShareStep === 'map-drop'
      ? 1
      : 2;

  const jumpToDemoStep = (index: 0 | 1 | 2) => {
    clearShareTimers();
    setManualStep(null);
    const el = sectionRef.current;
    if (!el) return;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetFraction = index === 0 ? 0.08 : index === 1 ? 0.5 : 0.88;
    window.scrollTo({
      top: Math.max(0, el.offsetTop + scrollable * targetFraction),
      behavior: 'smooth',
    });
  };

  const startLocationSimulation = () => {
    clearShareTimers();
    setManualStep('map-drop');

    const t1 = window.setTimeout(() => {
      setManualStep('whatsapp-draft');
    }, 1800);

    const t2 = window.setTimeout(() => {
      setManualStep('whatsapp-sent');
    }, 3100);

    timersRef.current = [t1, t2];
  };

  const handleManualSendWhatsapp = () => {
    clearShareTimers();
    setManualStep('whatsapp-sent');
  };

  const closeLocationSimulation = () => {
    clearShareTimers();
    setManualStep('idle');
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <section
      id="ficha-rescate"
      ref={sectionRef}
      className="relative z-10 min-h-[265vh] lg:min-h-[290vh] bg-white/75 border-t border-[#E3EEFF]"
    >
      <div className="sticky top-16 h-[calc(100vh-4rem)] min-h-[600px] w-full flex items-center overflow-hidden">
        <div className="mx-auto max-w-[1220px] w-full px-4 sm:px-8 py-4 sm:py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-center">
            {/* LEFT COLUMN: Title, Profile Switcher, & Scroll-Synced Steps */}
            <div className="lg:col-span-6 space-y-3 sm:space-y-5">
              {/* Header */}
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#0057FF]">
                    0{activeStepIndex + 1} / 03 · Desliza para recorrer la demostración
                  </p>
                  <h2 className="mt-1 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0A2540]">
                    Lo que aparece al escanear el código
                  </h2>
                </div>
              </div>

              {/* Profile Segmented Tabs */}
              <div
                className="flex flex-wrap gap-1.5 bg-[#F4F8FF] p-1 rounded-xl border border-[#DCE8FF]"
                role="tablist"
                aria-label="Ejemplos de ficha médica"
              >
                {(Object.keys(RESCUE_PROFILES) as ProfileKey[]).map((key) => {
                  const item = RESCUE_PROFILES[key];
                  const selected = key === activeProfile;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => onSelectProfile(key)}
                      className={`relative flex-1 min-w-[96px] px-2.5 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'text-white'
                          : 'text-[#3B5575] hover:bg-white/70 hover:text-[#0A2540]'
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="rescue-profile-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[#0057FF] shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{item.tabLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Mobile Compact Step Switcher */}
              <div className="lg:hidden grid grid-cols-3 gap-1.5">
                {DEMO_STEPS.map((step, idx) => {
                  const isActive = idx === activeStepIndex;
                  return (
                    <button
                      key={step.index}
                      type="button"
                      onClick={() => jumpToDemoStep(idx as 0 | 1 | 2)}
                      className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#0057FF] border-[#0057FF] text-white shadow-xs'
                          : 'bg-white/95 border-[#DCE8FF] text-[#3B5575]'
                      }`}
                    >
                      <span className="block font-mono text-[10px] opacity-80">
                        {step.index}
                      </span>
                      <span className="block text-xs font-bold truncate">
                        {step.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Desktop 3 Interactive Scroll-Synced Step Cards */}
              <div className="hidden lg:flex flex-col gap-3">
                {DEMO_STEPS.map((step, idx) => {
                  const isActive = idx === activeStepIndex;
                  return (
                    <motion.button
                      key={step.index}
                      type="button"
                      onClick={() => jumpToDemoStep(idx as 0 | 1 | 2)}
                      animate={{
                        opacity: isActive ? 1 : 0.62,
                        scale: isActive ? 1 : 0.985,
                      }}
                      transition={{ duration: 0.25 }}
                      className={`relative text-left rounded-2xl border p-4 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-white border-[#0057FF] shadow-[0_14px_32px_-12px_rgba(0,87,255,0.2)]'
                          : 'bg-[#F4F8FF]/85 border-[#DCE8FF] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <span
                          className={`w-9 h-9 rounded-xl font-mono text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                            isActive
                              ? 'bg-[#0057FF] text-white'
                              : 'bg-[#E0EEFF] text-[#0057FF]'
                          }`}
                        >
                          {step.index}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-base font-extrabold text-[#0A2540]">
                            {step.title}
                          </h3>
                          <p className="mt-1 text-sm text-[#3B5575] leading-snug">
                            {step.subtitle}
                          </p>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Active Case Compact Footer Link */}
              <div className="hidden lg:flex items-center justify-between rounded-2xl bg-[#F4F8FF] border border-[#DCE8FF] px-5 py-3.5">
                <div className="text-sm text-[#3B5575]">
                  <strong className="text-[#0A2540]">{profile.fullName}</strong> · Familiar:{' '}
                  <strong className="text-[#0057FF]">{profile.emergencyContactName}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenOrder(activeProfile)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0057FF] hover:text-[#0046D1] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Pedir para este perfil</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>

            {/* RIGHT COLUMN: Sticky Phone Mockup Controlled by Scroll & Manual Tap */}
            <div className="lg:col-span-6 flex justify-center">
              <div className="relative w-full max-w-[330px] sm:max-w-[375px] lg:max-w-[390px] rounded-[36px] sm:rounded-[40px] bg-[#0A2540] p-2.5 sm:p-3 shadow-[0_28px_64px_-16px_rgba(10,37,64,0.28)] border border-[#1E3A5F]">
                {/* Dynamic Island */}
                <div className="mx-auto mb-2 h-4 sm:h-5 w-24 sm:w-28 rounded-full bg-[#06182C] flex items-center justify-center gap-2">
                  <span className="w-8 sm:w-10 h-1 rounded-full bg-[#1C3B63]" />
                  <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" />
                </div>

                {/* Fixed Aspect Screen Area so phone size never jumps between steps */}
                <div className="relative h-[470px] sm:h-[535px] rounded-[26px] sm:rounded-[30px] bg-[#F4F8FF] overflow-hidden border border-[#DCE8FF]">
                  {/* STEP 1: Ficha Médica de Rescate */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeProfile}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full flex flex-col justify-between"
                    >
                      <div>
                        <div className="bg-[#0057FF] text-white px-4 sm:px-5 py-3.5 sm:py-4">
                          <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium text-[#D6E6FF]">
                            <span className="inline-flex items-center gap-1">
                              <QrCode className="w-3.5 h-3.5" />
                              <span>HelpMeNow · Hoja QR</span>
                            </span>
                            <span className="font-mono">{profile.lastUpdated}</span>
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-3">
                            <div>
                              <h3 className="text-lg sm:text-xl font-extrabold leading-tight text-white">
                                {profile.fullName}
                              </h3>
                              <p className="text-[11px] sm:text-xs text-[#E0EEFF] mt-0.5">
                                {profile.age} años · {profile.conditionSummary}
                              </p>
                            </div>
                            <div className="shrink-0 rounded-xl bg-white text-[#0A2540] px-2.5 sm:px-3 py-1.5 text-center shadow-xs">
                              <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-[#0057FF]">
                                <Droplet className="w-3 h-3" />
                                <span>Grupo</span>
                              </div>
                              <div className="font-mono text-sm sm:text-base font-extrabold tabular-nums">
                                {profile.bloodType}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="p-3 sm:p-4 space-y-2.5">
                          <div className="rounded-xl bg-white border border-[#D4E4FF] p-3">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0057FF]">
                              <AlertCircle className="w-4 h-4 shrink-0" />
                              <span>Alergias críticas</span>
                            </div>
                            <ul className="mt-1 space-y-0.5">
                              {profile.allergies.map((allergy) => (
                                <li
                                  key={allergy}
                                  className="text-xs font-semibold text-[#0A2540]"
                                >
                                  · {allergy}
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="rounded-xl bg-white border border-[#D4E4FF] p-3">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0057FF]">
                              <Pill className="w-4 h-4 shrink-0" />
                              <span>Medicación actual</span>
                            </div>
                            <ul className="mt-1 space-y-0.5">
                              {profile.medications.map((med) => (
                                <li key={med} className="text-xs text-[#284263]">
                                  · {med}
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="rounded-xl bg-[#E8F1FF] border border-[#C6DCFF] p-3">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A2540]">
                              <HeartHandshake className="w-4 h-4 text-[#0057FF] shrink-0" />
                              <span>Pautas de trato tranquilo</span>
                            </div>
                            <ol className="mt-1 space-y-1">
                              {profile.calmProtocol.slice(0, 2).map((step, i) => (
                                <li
                                  key={step}
                                  className="text-[11px] sm:text-xs text-[#1E3A5F] leading-snug flex gap-1.5"
                                >
                                  <span className="font-mono font-bold text-[#0057FF] shrink-0">
                                    {i + 1}.
                                  </span>
                                  <span>{step}</span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        </div>
                      </div>

                      <div className="px-3 sm:px-4 pb-3.5 sm:pb-4 space-y-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCallSeconds(0);
                            setCallActive(true);
                          }}
                          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white font-semibold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2">
                            <PhoneCall className="w-4 h-4 shrink-0" />
                            <span>Llamar a familiar</span>
                          </span>
                          <span className="font-mono text-[11px] text-[#D6E6FF]">
                            {profile.emergencyContactName}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={startLocationSimulation}
                          className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#9BBDF5] hover:border-[#0057FF] hover:bg-[#EDF4FF] text-[#0A2540] font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                        >
                          <MapPin className="w-4 h-4 text-[#0057FF] shrink-0" />
                          <span>Enviar punto en el mapa</span>
                        </button>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {/* STEP 2 & 3 OVERLAYS: Scroll-Driven OR Tap-Driven Map Pin-Drop -> WhatsApp */}
                  <AnimatePresence mode="wait">
                    {effectiveShareStep === 'map-drop' && (
                      <motion.div
                        key="sim-map"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-0 z-20 bg-[#F4F8FF] flex flex-col justify-between"
                      >
                        <div className="relative z-10 flex items-center justify-between px-4 py-3 bg-white/95 border-b border-[#DCE8FF]">
                          <button
                            type="button"
                            onClick={closeLocationSimulation}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B5575] hover:text-[#0A2540] cursor-pointer"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Ficha</span>
                          </button>
                          <span className="text-[11px] font-bold text-[#0057FF]">
                            Paso 02 · Ubicación en mapa
                          </span>
                        </div>

                        <div className="relative flex-1 overflow-hidden bg-[#EAF2FF]">
                          <motion.svg
                            viewBox="0 0 360 400"
                            className="w-full h-full"
                            initial={{ scale: 1.14 }}
                            animate={{ scale: 1 }}
                            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                          >
                            <rect x="20" y="30" width="110" height="90" rx="14" fill="#DCEBFF" />
                            <rect x="225" y="235" width="115" height="105" rx="14" fill="#DCEBFF" />
                            <rect x="148" y="25" width="90" height="65" rx="8" fill="#FFFFFF" />
                            <rect x="255" y="25" width="85" height="65" rx="8" fill="#FFFFFF" />
                            <rect x="20" y="138" width="110" height="80" rx="8" fill="#FFFFFF" />
                            <rect x="148" y="110" width="90" height="108" rx="8" fill="#FFFFFF" />
                            <rect x="255" y="110" width="85" height="108" rx="8" fill="#FFFFFF" />
                            <rect x="20" y="235" width="185" height="105" rx="8" fill="#FFFFFF" />
                            <path
                              d="M0 100 H360 M0 226 H360 M139 0 V400 M246 0 V400"
                              stroke="#C8DEFF"
                              strokeWidth="8"
                            />
                            <path
                              d="M0 320 L360 150"
                              stroke="#B8D4FF"
                              strokeWidth="5"
                            />
                            <text
                              x="148"
                              y="222"
                              fill="#5B779B"
                              fontSize="10"
                              fontWeight="700"
                              fontFamily="Plus Jakarta Sans, sans-serif"
                            >
                              C. Mayor 42
                            </text>
                            <text
                              x="254"
                              y="97"
                              fill="#5B779B"
                              fontSize="10"
                              fontWeight="700"
                              fontFamily="Plus Jakarta Sans, sans-serif"
                            >
                              Av. Central
                            </text>
                          </motion.svg>

                          {/* Target Crosshair & Dropping Pin */}
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="relative flex items-center justify-center">
                              <motion.span
                                initial={{ scale: 0.3, opacity: 0.85 }}
                                animate={{ scale: 2.6, opacity: 0 }}
                                transition={{
                                  duration: 1.4,
                                  repeat: Infinity,
                                  ease: 'easeOut',
                                }}
                                className="absolute w-16 h-16 rounded-full border-2 border-[#0057FF]"
                              />
                              <motion.span
                                initial={{ scale: 0.3, opacity: 0.7 }}
                                animate={{ scale: 2.0, opacity: 0 }}
                                transition={{
                                  duration: 1.4,
                                  delay: 0.45,
                                  repeat: Infinity,
                                  ease: 'easeOut',
                                }}
                                className="absolute w-16 h-16 rounded-full bg-[#0057FF]/20"
                              />
                              <motion.span
                                initial={{ scale: 0.2, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ delay: 0.25, duration: 0.25 }}
                                className="w-3.5 h-1.5 rounded-full bg-[#0A2540]/35 mt-8"
                              />
                              <motion.div
                                initial={{ y: -70, scale: 1.25, opacity: 0 }}
                                animate={{ y: -14, scale: 1, opacity: 1 }}
                                transition={{
                                  type: 'spring',
                                  stiffness: 320,
                                  damping: 18,
                                  delay: 0.12,
                                }}
                                className="absolute flex flex-col items-center"
                              >
                                <div className="w-11 h-11 rounded-full bg-[#0057FF] border-4 border-white shadow-[0_8px_20px_rgba(0,87,255,0.45)] flex items-center justify-center text-white">
                                  <MapPin className="w-5 h-5" />
                                </div>
                              </motion.div>
                            </div>
                          </div>
                        </div>

                        <div className="bg-white border-t border-[#DCE8FF] p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#0A2540]">
                              <Navigation className="w-4 h-4 text-[#0057FF]" />
                              <span>C. Mayor 42 · 40.4168° N, 3.7038° W</span>
                            </div>
                          </div>
                          <p className="text-[11px] font-medium text-[#4A678C]">
                            Listo para enviar por WhatsApp a {profile.emergencyContactName}.
                          </p>
                          <button
                            type="button"
                            onClick={() => jumpToDemoStep(2)}
                            className="w-full py-2 px-3 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Enviar a familiar ahora →
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {(effectiveShareStep === 'whatsapp-draft' ||
                      effectiveShareStep === 'whatsapp-sent') && (
                      <motion.div
                        key="sim-whatsapp"
                        initial={{ opacity: 0, x: 26 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-0 z-20 bg-[#EEF4FF] flex flex-col justify-between"
                      >
                        <div className="bg-[#0A2540] text-white px-4 py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={closeLocationSimulation}
                              aria-label="Volver a ficha médica"
                              className="p-1 rounded-lg hover:bg-white/10 text-white cursor-pointer"
                            >
                              <ArrowLeft className="w-4 h-4" />
                            </button>
                            <div className="w-8 h-8 rounded-full bg-[#0057FF] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                              {profile.emergencyContactName
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .slice(0, 2)}
                            </div>
                            <div className="truncate">
                              <p className="text-xs font-bold leading-tight truncate">
                                {profile.emergencyContactName}
                              </p>
                              <p className="text-[10px] text-[#99C2FF] truncate">
                                Paso 03 · WhatsApp Familiar
                              </p>
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#A8C9FF] shrink-0">
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>En línea</span>
                          </span>
                        </div>

                        <div className="flex-1 p-3.5 flex flex-col justify-end space-y-2.5 overflow-hidden">
                          <div className="mx-auto px-3 py-1 rounded-lg bg-white/90 border border-[#D4E4FF] text-[10px] font-medium text-[#4A678C] text-center">
                            Simulación visual · Ubicación enviada al contacto
                          </div>

                          {effectiveShareStep === 'whatsapp-sent' ? (
                            <motion.div
                              initial={{ opacity: 0, y: 18, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                              className="ml-auto max-w-[92%] rounded-2xl rounded-tr-xs bg-[#0057FF] text-white p-2.5 shadow-sm space-y-2"
                            >
                              <div className="rounded-xl overflow-hidden bg-[#EAF2FF] border border-[#BFD6FF] relative h-24">
                                <svg viewBox="0 0 240 100" className="w-full h-full">
                                  <rect x="10" y="10" width="60" height="34" rx="5" fill="#FFFFFF" />
                                  <rect x="82" y="10" width="70" height="34" rx="5" fill="#FFFFFF" />
                                  <rect x="164" y="10" width="64" height="34" rx="5" fill="#DCEBFF" />
                                  <rect x="10" y="56" width="95" height="34" rx="5" fill="#FFFFFF" />
                                  <rect x="117" y="56" width="110" height="34" rx="5" fill="#FFFFFF" />
                                  <path
                                    d="M0 50 H240 M76 0 V100 M158 0 V100"
                                    stroke="#C2DBFF"
                                    strokeWidth="5"
                                  />
                                </svg>
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <div className="w-8 h-8 rounded-full bg-[#0057FF] border-2 border-white shadow flex items-center justify-center text-white">
                                    <MapPin className="w-4 h-4" />
                                  </div>
                                </div>
                              </div>

                              <div className="px-1 space-y-1">
                                <p className="text-[11px] font-bold leading-snug">
                                  Ubicación en tiempo real · C. Mayor 42
                                </p>
                                <p className="text-[11px] text-[#E0EEFF] leading-snug">
                                  Hola {profile.emergencyContactName.split(' ')[0]}, estoy
                                  asistiendo a {profile.fullName} ({profile.wristbandId}).
                                  Ubicación exacta: 40.4168° N, 3.7038° W.
                                </p>
                                <div className="flex items-center justify-end gap-1 pt-0.5 text-[10px] text-[#BFD6FF] font-mono">
                                  <span>Enviado</span>
                                  <CheckCheck className="w-3.5 h-3.5 text-white" />
                                </div>
                              </div>
                            </motion.div>
                          ) : (
                            <div className="rounded-2xl bg-white border border-[#CFE0FF] p-3 space-y-2 shadow-xs">
                              <p className="text-[11px] font-bold text-[#0057FF]">
                                Ubicación lista para enviar por WhatsApp
                              </p>
                              <div className="flex items-center gap-2.5 rounded-xl bg-[#F4F8FF] border border-[#DCE8FF] p-2">
                                <div className="w-9 h-9 rounded-lg bg-[#0057FF] text-white flex items-center justify-center shrink-0">
                                  <MapPin className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-[11px] font-bold text-[#0A2540] truncate">
                                    C. Mayor 42 · Madrid
                                  </p>
                                  <p className="font-mono text-[10px] text-[#4A678C] truncate">
                                    40.4168° N, 3.7038° W
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {effectiveShareStep === 'whatsapp-draft' ? (
                          <div className="bg-white border-t border-[#DCE8FF] p-3 flex items-center gap-2">
                            <div className="flex-1 rounded-xl bg-[#F4F8FF] border border-[#DCE8FF] px-3 py-2 text-[11px] text-[#3B5575] truncate">
                              Punto GPS · {profile.wristbandId}
                            </div>
                            <button
                              type="button"
                              onClick={handleManualSendWhatsapp}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-xs font-bold cursor-pointer shrink-0"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Enviar</span>
                            </button>
                          </div>
                        ) : (
                          <div className="bg-white border-t border-[#DCE8FF] p-3 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={startLocationSimulation}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#F4F8FF] hover:bg-[#E0EEFF] text-[#0057FF] text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Repetir</span>
                            </button>
                            <button
                              type="button"
                              onClick={closeLocationSimulation}
                              className="flex-1 py-2 px-3 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Volver a ficha
                            </button>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Simulated Call Overlay */}
                  {callActive && (
                    <div className="absolute inset-0 z-30 bg-[#0A2540] text-white flex flex-col items-center justify-between p-7 text-center">
                      <div className="mt-4 space-y-2">
                        <p className="text-xs font-semibold tracking-wide text-[#99C2FF]">
                          Llamada de emergencia simulada
                        </p>
                        <h4 className="text-2xl font-extrabold">
                          {profile.emergencyContactName}
                        </h4>
                        <p className="text-sm text-[#BFD6FF]">
                          {profile.emergencyContactRelation}
                        </p>
                        <p className="font-mono text-base text-white pt-1 tabular-nums">
                          {profile.emergencyPhone}
                        </p>
                      </div>

                      <div className="w-24 h-24 rounded-full bg-[#0057FF]/25 border border-[#4D8BFF] flex items-center justify-center">
                        <PhoneCall className="w-10 h-10 text-white" />
                      </div>

                      <div className="w-full space-y-5 mb-2">
                        <p className="font-mono text-sm text-[#BFD6FF] tabular-nums">
                          Conectado · {formatTimer(callSeconds)}
                        </p>
                        <button
                          type="button"
                          onClick={() => setCallActive(false)}
                          className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-white text-[#0A2540] font-bold text-sm hover:bg-[#E0EEFF] transition-colors cursor-pointer"
                        >
                          <PhoneOff className="w-4 h-4 text-[#0057FF]" />
                          <span>Finalizar prueba</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
