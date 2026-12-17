import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  QrCode,
  Radio,
  Droplets,
  Lock,
} from 'lucide-react';
import { SCROLLY_STAGES, WristbandColor } from '../data/helpMeNowData';
import { AnchorProjection } from './PersistentWristband3D';
import { SpotlightCard } from './AnimatePrimitives';

interface WristbandScrollySectionProps {
  activeStageIndex: number;
  inScrollyZone: boolean;
  anchor: AnchorProjection;
  selectedColor: WristbandColor;
  onSelectColor: (color: WristbandColor) => void;
  onOpenOrder: () => void;
}

const STAGE_ICONS = [QrCode, Droplets, Lock, Radio];

const CORNER_POSITIONS = [
  'md:top-10 md:left-8',
  'md:top-10 md:right-8',
  'md:bottom-28 md:left-8',
  'md:bottom-28 md:right-8',
];

export const WristbandScrollySection: React.FC<WristbandScrollySectionProps> = ({
  activeStageIndex,
  inScrollyZone,
  anchor,
  selectedColor,
  onSelectColor,
  onOpenOrder,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [boxSize, setBoxSize] = useState({ width: 1280, height: 720 });

  useEffect(() => {
    const el = stageBoxRef.current;
    if (!el) return;
    const update = () => {
      setBoxSize({
        width: el.clientWidth || 1280,
        height: el.clientHeight || 720,
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleStepClick = (index: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.7);
    const targetFraction = index * 0.25 + 0.12;
    const topPos = el.offsetTop - window.innerHeight * 0.15 + total * targetFraction;
    window.scrollTo({ top: Math.max(0, topPos), behavior: 'smooth' });
  };

  const currentStage = SCROLLY_STAGES[activeStageIndex];
  const MobileIcon = STAGE_ICONS[activeStageIndex];

  // Exact pixel endpoints inside the sticky stage for each corner card
  const cardWidth = boxSize.width >= 1024 ? 305 : 280;
  const beamEndPoints = [
    { x: 32 + cardWidth, y: 120 },
    { x: Math.max(32, boxSize.width - 32 - cardWidth), y: 120 },
    { x: 32 + cardWidth, y: Math.max(160, boxSize.height - 205) },
    {
      x: Math.max(32, boxSize.width - 32 - cardWidth),
      y: Math.max(160, boxSize.height - 205),
    },
  ];
  const activeBeamEnd = beamEndPoints[activeStageIndex];

  return (
    <section
      id="pulsera-3d"
      ref={sectionRef}
      className="relative z-10 min-h-[280vh] lg:min-h-[320vh] pointer-events-none"
      aria-label="Recorrido 3D interactivo de la pulsera HelpMeNow"
    >
      <div
        ref={stageBoxRef}
        className="sticky top-16 h-[calc(100vh-4rem)] min-h-[580px] w-full overflow-hidden"
      >
        {/* Subtle Animated Signal Connector from 3D Anchor to Active Corner Card (Desktop) */}
        {anchor.visible && !dockCollapsed && inScrollyZone && (
          <svg
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-0 w-full h-full z-10"
          >
            <motion.line
              key={`beam-${activeStageIndex}`}
              x1={anchor.x}
              y1={anchor.y}
              x2={activeBeamEnd.x}
              y2={activeBeamEnd.y}
              stroke="#0057FF"
              strokeWidth="1.75"
              strokeDasharray="5 5"
              initial={{ opacity: 0, pathLength: 0 }}
              animate={{ opacity: 0.6, pathLength: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            />
            <circle
              cx={anchor.x}
              cy={anchor.y}
              r="6"
              fill="#FFFFFF"
              stroke="#0057FF"
              strokeWidth="2.5"
            />
            <circle cx={activeBeamEnd.x} cy={activeBeamEnd.y} r="4" fill="#0057FF" />
          </svg>
        )}

        {/* Top-Center Progress Header inside radial showcase */}
        {!dockCollapsed && (
          <div className="hidden md:flex absolute top-4 left-1/2 -translate-x-1/2 z-20 flex-col items-center text-center pointer-events-none">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-wide text-[#0057FF]">
              <span className="font-mono">0{activeStageIndex + 1} / 04</span>
              <span aria-hidden="true" className="text-[#9BBDF5]">·</span>
              <span>Recorre hacia abajo para descubrir cada detalle</span>
            </div>
            <div className="mt-1.5 w-36 h-1 rounded-full bg-[#DCE8FF] overflow-hidden">
              <motion.div
                animate={{ scaleX: (activeStageIndex + 1) / 4 }}
                transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                style={{ transformOrigin: 'left' }}
                className="h-full w-full bg-[#0057FF]"
              />
            </div>
          </div>
        )}

        {/* DESKTOP: Progressive 1-by-1 Emergence Around Central 3D Wristband */}
        {!dockCollapsed && (
          <div className="hidden md:block">
            {SCROLLY_STAGES.map((stage, idx) => {
              const Icon = STAGE_ICONS[idx];
              const isRevealed = idx <= activeStageIndex;
              const isActive = idx === activeStageIndex;

              return (
                <AnimatePresence key={stage.id}>
                  {isRevealed && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.88, y: 22 }}
                      animate={{
                        opacity: isActive ? 1 : 0.72,
                        scale: isActive ? 1.02 : 0.96,
                        y: 0,
                      }}
                      exit={{ opacity: 0, scale: 0.88, y: 16 }}
                      transition={{
                        type: 'spring',
                        stiffness: 300,
                        damping: 26,
                      }}
                      className={`pointer-events-auto absolute z-20 w-[280px] lg:w-[305px] ${CORNER_POSITIONS[idx]}`}
                    >
                      <SpotlightCard
                        active={isActive}
                        onClick={() => handleStepClick(idx)}
                        className="p-4 lg:p-5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0057FF]">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                                isActive
                                  ? 'bg-[#0057FF] text-white'
                                  : 'bg-[#E0EEFF] text-[#0057FF]'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <span className="font-mono">{stage.stepNumber}</span>
                          </span>

                          <span className="font-mono text-[11px] font-medium text-[#5B779B] tabular-nums">
                            {stage.rangeLabel}
                          </span>
                        </div>

                        <h3 className="mt-2.5 text-base lg:text-lg font-extrabold text-[#0A2540] leading-snug">
                          {stage.title}
                        </h3>

                        <p className="mt-1.5 text-xs sm:text-sm text-[#3B5575] leading-relaxed">
                          {stage.description}
                        </p>

                        {isActive && (
                          <motion.p
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.25 }}
                            className="mt-2.5 pt-2 border-t border-[#E6EFFF] text-xs font-semibold text-[#0057FF]"
                          >
                            {stage.specLabel}
                          </motion.p>
                        )}
                      </SpotlightCard>
                    </motion.div>
                  )}
                </AnimatePresence>
              );
            })}
          </div>
        )}

        {/* MOBILE: Active Feature Card Revealed Progressively on Scroll */}
        {!dockCollapsed && (
          <div className="md:hidden pointer-events-none absolute top-3 left-3 right-3 z-20">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStage.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-auto rounded-2xl bg-white/95 border border-[#CFE0FF] p-4 shadow-md"
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#0057FF]">
                  <span className="inline-flex items-center gap-1.5">
                    <MobileIcon className="w-4 h-4" />
                    <span>Detalle {currentStage.stepNumber} de 04</span>
                  </span>
                  <span className="font-mono text-[#5B779B]">{currentStage.rangeLabel}</span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-[#0A2540]">
                  {currentStage.title}
                </h3>
                <p className="mt-1 text-sm text-[#3B5575] leading-relaxed">
                  {currentStage.description}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        {/* Collapsible Bottom Control Dock */}
        <div className="pointer-events-auto absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(900px,94vw)] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-white/95 border border-[#CFE0FF] text-[11px] font-semibold text-[#3B5575] hover:text-[#0057FF] transition-colors cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Mostrar controles 3D</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Ocultar panel</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="w-full rounded-2xl bg-white/95 border border-[#CFE0FF] p-2.5 sm:p-3 shadow-[0_16px_40px_-12px_rgba(10,37,64,0.14)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
              <div
                className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 flex-1"
                role="tablist"
                aria-label="Vistas de la pulsera 3D"
              >
                {SCROLLY_STAGES.map((stage, idx) => {
                  const isActive = idx === activeStageIndex;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleStepClick(idx)}
                      className={`relative px-3 py-2 rounded-xl text-left transition-colors cursor-pointer whitespace-nowrap truncate ${
                        isActive
                          ? 'text-white font-semibold'
                          : 'bg-[#F4F8FF] text-[#3B5575] hover:bg-[#E0EEFF] hover:text-[#0A2540] font-medium'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="scrolly-active-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl bg-[#0057FF]"
                        />
                      )}
                      <span className="relative z-10 font-mono text-[11px] opacity-85 mr-1.5">
                        {stage.stepNumber}
                      </span>
                      <span className="relative z-10 text-xs">
                        {idx === 0
                          ? 'Código QR'
                          : idx === 1
                          ? 'Elastómero IP68'
                          : idx === 2
                          ? 'Anclaje Seguro'
                          : 'Control 24/7'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden md:block w-px h-8 bg-[#DCE8FF]" />

              <div className="flex items-center justify-between md:justify-end gap-2 px-1">
                <div className="inline-flex flex-wrap items-center gap-1 bg-[#F4F8FF] p-1 rounded-xl border border-[#DCE8FF]">
                  <button
                    type="button"
                    onClick={() => onSelectColor('black')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      selectedColor === 'black'
                        ? 'bg-white text-[#0A2540] shadow-xs border border-[#CFE0FF]'
                        : 'text-[#4A678C] hover:text-[#0A2540]'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full bg-[#252B34] border border-[#11161D] shrink-0" />
                    <span>Gris Oscuro</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectColor('cobalt')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      selectedColor === 'cobalt'
                        ? 'bg-white text-[#0A2540] shadow-xs border border-[#CFE0FF]'
                        : 'text-[#4A678C] hover:text-[#0A2540]'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full bg-[#0052CC] shrink-0" />
                    <span>Azul</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectColor('polar')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      selectedColor === 'polar'
                        ? 'bg-white text-[#0A2540] shadow-xs border border-[#CFE0FF]'
                        : 'text-[#4A678C] hover:text-[#0A2540]'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full bg-[#EDF3FC] border border-[#9BBDF5] shrink-0" />
                    <span>Blanco</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onOpenOrder}
                  className="hidden sm:inline-flex px-3.5 py-2 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Pedir ($25)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
