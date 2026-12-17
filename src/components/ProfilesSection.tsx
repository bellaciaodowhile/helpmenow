import React, { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from 'motion/react';
import { HeartPulse, GraduationCap, Activity, ArrowRight } from 'lucide-react';
import { CARE_PROFILE_CARDS, ProfileKey } from '../data/helpMeNowData';

interface ProfilesSectionProps {
  onPreviewProfile: (profile: ProfileKey) => void;
}

export const ProfilesSection: React.FC<ProfilesSectionProps> = ({ onPreviewProfile }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const nextIdx = latest < 0.34 ? 0 : latest < 0.68 ? 1 : 2;
    setActiveIdx((prev) => (prev !== nextIdx ? nextIdx : prev));
  });

  const handleSelectStep = (idx: number) => {
    setActiveIdx(idx);
    const el = sectionRef.current;
    if (!el) return;
    const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetFraction = idx === 0 ? 0.08 : idx === 1 ? 0.5 : 0.92;
    window.scrollTo({
      top: el.offsetTop + totalScrollable * targetFraction,
      behavior: 'smooth',
    });
  };

  const getIcon = (key: ProfileKey) => {
    if (key === 'senior') return HeartPulse;
    if (key === 'child') return GraduationCap;
    return Activity;
  };

  const activeProfile = CARE_PROFILE_CARDS[activeIdx];
  const ActiveIcon = getIcon(activeProfile.key);

  return (
    <section
      id="perfiles"
      ref={sectionRef}
      className="relative z-10 bg-[#F4F8FF]/80 border-t border-[#E3EEFF] min-h-[240vh]"
      aria-label="Perfiles reales de cuidado"
    >
      <div className="sticky top-16 min-h-[calc(100vh-4rem)] flex items-center py-12 sm:py-16">
        <div className="mx-auto max-w-[1220px] w-full px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left 8 Columns: Pure Unboxed Editorial Showcase (no cards, no left mini-cards) */}
            <div className="lg:col-span-8 max-w-2xl">
              {/* Section Heading */}
              <div className="pb-6 border-b border-[#CFE0FF]">
                <p className="text-xs font-semibold tracking-wide text-[#0057FF]">
                  Adaptada a cada etapa y necesidad diaria
                </p>

                {/* Minimal typographic step navigation (zero card boxes) */}
                <div
                  className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2"
                  role="tablist"
                  aria-label="Perfiles de cuidado"
                >
                  {CARE_PROFILE_CARDS.map((item, idx) => {
                    const isActive = idx === activeIdx;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => handleSelectStep(idx)}
                        className={`pb-1.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'text-[#0057FF] border-[#0057FF]'
                            : 'text-[#6A85A8] border-transparent hover:text-[#0A2540]'
                        }`}
                      >
                        <span className="font-mono text-xs mr-1.5">0{idx + 1}</span>
                        <span>{item.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Single Focused Editorial Profile View (transitions vertically on scroll) */}
              <div className="pt-8 min-h-[340px] flex items-stretch gap-5 sm:gap-7">
                {/* Continuous Vertical Scroll Progress Track */}
                <div
                  aria-hidden="true"
                  className="w-1 rounded-full bg-[#DCE8FF] overflow-hidden shrink-0 my-1"
                >
                  <motion.div
                    style={{ scaleY: scrollYProgress, transformOrigin: 'top' }}
                    className="w-full h-full bg-[#0057FF]"
                  />
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeProfile.key}
                    initial={{ opacity: 0, y: 32 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -32 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full space-y-6"
                  >
                    <div className="flex items-center gap-3.5">
                      <ActiveIcon className="w-7 h-7 text-[#0057FF] shrink-0" />
                      <span className="font-mono text-sm font-bold text-[#0057FF]">
                        0{activeIdx + 1} / 03
                      </span>
                      <span aria-hidden="true" className="text-[#9BBDF5]">·</span>
                      <span className="text-sm font-semibold text-[#3B5575]">
                        {activeProfile.subtitle}
                      </span>
                    </div>

                    <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0A2540] leading-[1.08]">
                      {activeProfile.title}
                    </h2>

                    <p className="text-base sm:text-lg text-[#2D4769] leading-relaxed max-w-xl">
                      {activeProfile.description}
                    </p>

                    <ul className="space-y-2.5 pt-2">
                      {activeProfile.highlights.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex items-center gap-3 text-sm sm:text-base font-medium text-[#0A2540]"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0057FF] shrink-0" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-3 flex flex-wrap items-center gap-6">
                      <button
                        type="button"
                        onClick={() => onPreviewProfile(activeProfile.key)}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-sm font-semibold shadow-[0_10px_24px_-8px_rgba(0,87,255,0.45)] transition-colors cursor-pointer"
                      >
                        <span>Probar ejemplo en vivo</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      <span className="text-xs font-medium text-[#5B779B]">
                        {activeIdx < 2
                          ? 'Sigue bajando para explorar el siguiente caso'
                          : 'Fin del recorrido · Continúa hacia Privacidad'}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Right 4 Columns left open for the Persistent 3D Wristband */}
            <div aria-hidden="true" className="hidden lg:block lg:col-span-4 min-h-[320px]" />
          </div>
        </div>
      </div>
    </section>
  );
};
