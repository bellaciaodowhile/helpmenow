import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ACTIVATION_STEPS } from '../data/helpMeNowData';
import { SpotlightCard } from './AnimatePrimitives';

export const ActivationStepsSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 85%', 'center 50%'],
  });
  const lineScaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section
      id="activacion"
      ref={sectionRef}
      className="relative z-10 bg-[#F4F8FF]/78 py-20 sm:py-24 border-t border-[#E3EEFF]"
    >
      <div className="mx-auto max-w-[1220px] px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl mx-auto text-center rounded-2xl bg-white/92 border border-[#DCE8FF] p-6 sm:p-7"
        >
          <p className="text-xs font-semibold tracking-wide text-[#0057FF]">
            Puesta en marcha rápida
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0A2540]">
            Vincula y protege en 3 pasos
          </h2>
          <p className="mt-4 text-base text-[#3B5575]">
            Configura el perfil médico en pocos minutos y deja el brazalete operativo todo el año.
          </p>
        </motion.div>

        <div className="relative mt-12">
          {/* Base horizontal line + scroll-animated blue connector */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute top-14 left-[16%] right-[16%] h-0.5 bg-[#DCE8FF] overflow-hidden"
          >
            <motion.div
              style={{ scaleX: lineScaleX, transformOrigin: 'left' }}
              className="h-full w-full bg-[#0057FF]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {ACTIVATION_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.1,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <SpotlightCard className="h-full flex flex-col items-center text-center p-7">
                  <div className="relative z-10 w-14 h-14 rounded-2xl bg-[#0057FF] text-white font-mono text-xl font-bold flex items-center justify-center shadow-[0_8px_20px_-6px_rgba(0,87,255,0.55)]">
                    {item.step}
                  </div>

                  <h3 className="mt-6 text-lg font-bold text-[#0A2540]">{item.title}</h3>
                  <p className="mt-2.5 text-sm text-[#3B5575] leading-relaxed">
                    {item.description}
                  </p>
                </SpotlightCard>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
