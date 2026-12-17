import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, ShieldCheck, Sparkles } from 'lucide-react';
import {
  PlanId,
  SUBSCRIPTION_PLANS,
  WristbandColor,
} from '../data/helpMeNowData';
import { SpotlightCard } from './AnimatePrimitives';

interface PricingSectionProps {
  selectedColor: WristbandColor;
  onSelectColor: (color: WristbandColor) => void;
  selectedPlan: PlanId;
  onSelectPlan: (planId: PlanId) => void;
  onOrderWithSelection: (planId: PlanId) => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({
  selectedColor,
  onSelectColor,
  selectedPlan,
  onSelectPlan,
  onOrderWithSelection,
}) => {
  return (
    <section
      id="planes"
      className="relative z-10 bg-white/75 py-20 sm:py-24 border-t border-[#E3EEFF]"
    >
      <div className="mx-auto max-w-[1220px] px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="w-full rounded-2xl bg-white/95 border border-[#E3EEFF] p-6 sm:p-8"
        >
          <p className="text-xs font-semibold tracking-wide text-[#0057FF]">
            Tarifas claras y directas
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0A2540]">
            Elige tu brazalete y cobertura digital
          </h2>
          <p className="mt-3 text-base text-[#3B5575] leading-relaxed max-w-3xl">
            Compra la pulsera física una única vez y selecciona la modalidad anual o periódica
            para mantener tu hoja de emergencia editable y siempre disponible.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mt-8 w-full"
        >
          <div className="w-full rounded-3xl bg-gradient-to-br from-[#0057FF] via-[#004CE6] to-[#0037A8] text-white border border-[#3B82F6] p-7 sm:p-9 shadow-[0_24px_54px_-16px_rgba(0,87,255,0.48)]">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div className="space-y-4 lg:max-w-2xl">
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#CFE2FF]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-white" />
                    <span>Elastómero clínico IP68</span>
                  </span>
                  <span aria-hidden="true" className="text-[#84B3FF]">·</span>
                  <span>Compra única</span>
                </div>

                <div className="flex flex-wrap items-baseline gap-4">
                  <h3 className="text-2xl sm:text-4xl font-extrabold text-white">
                    Pulsera Física HelpMeNow
                  </h3>
                  <span className="font-mono text-3xl sm:text-4xl font-extrabold text-white tabular-nums">
                    $25
                  </span>
                </div>

                <p className="text-sm sm:text-base text-[#E6F0FF] leading-relaxed">
                  Construida en silicona hipoalergénica de uso diario con un código QR que no
                  se borra y cierre metálico reforzado. Disponible en medida Infantil y
                  Estándar.
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#E6F0FF]">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-white" />
                    <span>Despacho protegido incluido</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-white" />
                    <span>Grabado de alta legibilidad garantizado</span>
                  </span>
                </div>

                <div className="pt-2">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onOrderWithSelection(selectedPlan)}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#EAF2FF] text-[#0057FF] font-extrabold text-sm sm:text-base shadow-md transition-colors cursor-pointer"
                  >
                    <span>Solicitar pulsera ahora ($25)</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>

              <div className="lg:w-[390px] shrink-0 space-y-3 rounded-2xl bg-white text-[#0A2540] border border-[#CFE0FF] p-5 shadow-lg">
                <p className="text-xs font-bold text-[#0A2540]">
                  Selecciona el color del brazalete (se refleja al instante en el visor 3D):
                </p>
                <div className="flex flex-col gap-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelectColor('black')}
                    className={`w-full inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                      selectedColor === 'black'
                        ? 'bg-white border-[#0057FF] text-[#0A2540] shadow-xs ring-2 ring-[#0057FF]/15'
                        : 'bg-[#F4F8FF]/70 border-[#D4E4FF] text-[#3B5575] hover:border-[#8AB8FF]'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-[#252B34] border border-[#11161D] shrink-0" />
                    <span>Gris Grafito Mate (Principal)</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelectColor('cobalt')}
                    className={`w-full inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                      selectedColor === 'cobalt'
                        ? 'bg-white border-[#0057FF] text-[#0A2540] shadow-xs ring-2 ring-[#0057FF]/15'
                        : 'bg-[#F4F8FF]/70 border-[#D4E4FF] text-[#3B5575] hover:border-[#8AB8FF]'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-[#0052CC] border border-[#003D99] shrink-0" />
                    <span>Azul Intenso</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelectColor('polar')}
                    className={`w-full inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all cursor-pointer ${
                      selectedColor === 'polar'
                        ? 'bg-white border-[#0057FF] text-[#0A2540] shadow-xs ring-2 ring-[#0057FF]/15'
                        : 'bg-[#F4F8FF]/70 border-[#D4E4FF] text-[#3B5575] hover:border-[#8AB8FF]'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-[#EDF3FC] border border-[#9BBDF5] shrink-0" />
                    <span>Blanco Hielo</span>
                  </motion.button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          {SUBSCRIPTION_PLANS.map((plan, idx) => {
            const isSelected = selectedPlan === plan.id;
            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <SpotlightCard
                  active={plan.popular || isSelected}
                  onClick={() => onSelectPlan(plan.id)}
                  className={`p-7 h-full cursor-pointer ${
                    plan.popular ? 'bg-[#F4F8FF]/95' : ''
                  }`}
                >
                  <div className="flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-center justify-between gap-2 min-h-[24px]">
                        <span className="text-xs font-semibold text-[#0057FF]">
                          {plan.popular ? 'Más popular' : plan.billingCycle}
                        </span>
                        {plan.savingsNote && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0057FF]">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{plan.savingsNote}</span>
                          </span>
                        )}
                      </div>

                      <h3 className="mt-3 text-xl font-bold text-[#0A2540]">
                        {plan.name}
                      </h3>

                      <div className="mt-4 flex items-baseline gap-2">
                        <span className="font-mono text-4xl font-extrabold text-[#0A2540] tabular-nums">
                          ${plan.totalPrice.toFixed(plan.totalPrice % 1 === 0 ? 0 : 2)}
                        </span>
                        <span className="text-sm font-medium text-[#4A678C]">
                          ({plan.monthlyEquivalent})
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-[#5B779B]">{plan.billingCycle}</p>

                      <ul className="mt-6 space-y-3 border-t border-[#E0EEFF] pt-5">
                        {plan.features.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-start gap-2.5 text-sm text-[#1E3A5F]"
                          >
                            <Check className="w-4 h-4 text-[#0057FF] mt-0.5 shrink-0" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOrderWithSelection(plan.id);
                        }}
                        className={`w-full py-3 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          plan.popular
                            ? 'bg-[#0057FF] hover:bg-[#0046D1] text-white shadow-sm'
                            : 'bg-[#F4F8FF] hover:bg-[#0057FF] text-[#0057FF] hover:text-white border border-[#BFD6FF] hover:border-[#0057FF]'
                        }`}
                      >
                        Pedir pulsera + {plan.name.replace('Plan ', '')}
                      </motion.button>
                    </div>
                  </div>
                </SpotlightCard>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
