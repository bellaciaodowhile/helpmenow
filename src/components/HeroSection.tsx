import React from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, QrCode, ChevronDown } from 'lucide-react';

interface HeroSectionProps {
  onOpenOrder: () => void;
  onJumpToSimulator: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onOpenOrder,
  onJumpToSimulator,
}) => {
  const { scrollY } = useScroll();
  const contentY = useTransform(scrollY, [0, 380], [0, -32]);
  const contentOpacity = useTransform(scrollY, [0, 380], [1, 0.2]);

  return (
    <section
      id="inicio"
      className="relative z-10 min-h-[calc(100vh-4rem)] flex flex-col justify-start pt-8 sm:pt-12 pb-60 sm:pb-68"
    >
      <div className="mx-auto max-w-[1220px] w-full px-5 sm:px-8">
        <motion.div
          style={{ y: contentY, opacity: contentOpacity }}
          className="max-w-4xl mx-auto text-center"
        >
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="text-[clamp(2.65rem,5.4vw,4.5rem)] font-extrabold tracking-[-0.035em] leading-[1.03] text-[#0A2540]"
          >
            Tu perfil de auxilio{' '}
            <span className="bg-gradient-to-r from-[#7C3AED] via-[#6366F1] to-[#38BDF8] bg-clip-text text-transparent">
              siempre contigo.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 sm:mt-5 text-lg sm:text-2xl font-medium leading-snug text-[#3B5575] max-w-2xl mx-auto"
          >
            Código QR en silicona clínica para consultar alergias, medicación y avisar a la familia en segundos, libre de cables o descargas.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3.5"
          >
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onOpenOrder}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-base font-semibold text-white bg-[#0057FF] hover:bg-[#0046D1] rounded-xl shadow-[0_14px_28px_-8px_rgba(0,87,255,0.48)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Adquirir pulsera ($25)</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onJumpToSimulator}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-base font-semibold text-[#0057FF] bg-white/95 border border-[#BFD6FF] hover:border-[#0057FF] hover:bg-[#F4F8FF] rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <QrCode className="w-4 h-4" />
              <span>Simular lectura QR</span>
            </motion.button>
          </motion.div>

          {/* Unboxed trust metadata */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.24 }}
            className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-sm font-medium text-[#4A678C]"
          >
            <span>Autonomía total</span>
            <span aria-hidden="true" className="text-[#9BBDF5]">·</span>
            <span>Sumergible IP68</span>
            <span aria-hidden="true" className="text-[#9BBDF5]">·</span>
            <span>Edición online</span>
            <span aria-hidden="true" className="text-[#9BBDF5]">·</span>
            <a
              href="#pulsera-3d"
              className="inline-flex items-center gap-1 font-semibold text-[#0057FF] hover:text-[#0046D1] transition-colors"
            >
              <span>Recorrer en 3D</span>
              <ChevronDown className="w-4 h-4" />
            </a>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

