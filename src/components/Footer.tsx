import React from 'react';
import { motion } from 'motion/react';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onOpenOrder: () => void;
  onOpenLogin: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenOrder, onOpenLogin }) => {
  return (
    <footer className="relative z-10 bg-[#EBF3FF]/82 text-[#0A2540] py-16 border-t border-[#C6DCFF]">
      <div className="mx-auto max-w-[1220px] px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="w-full rounded-3xl bg-white/95 border border-[#CFE0FF] p-7 sm:p-9 shadow-[0_14px_34px_-14px_rgba(10,37,64,0.08)]"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-7 border-b border-[#E3EEFF]">
            <div className="space-y-2.5 max-w-md">
              <BrandLogo />
              <p className="text-sm text-[#3B5575] leading-relaxed">
                Perfil clínico de emergencia accesible mediante código QR grabado sobre silicona IP68. Pensado para operar sin cargas eléctricas ni aplicaciones externas.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenLogin}
                className="px-4 py-2.5 rounded-xl border border-[#BFD6FF] bg-white hover:bg-[#F4F8FF] text-sm font-semibold text-[#0057FF] transition-colors cursor-pointer whitespace-nowrap"
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={onOpenOrder}
                className="px-4 py-2.5 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Pedir por $25
              </button>
            </div>
          </div>

          <nav
            className="pt-6 pb-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm font-medium text-[#3B5575] border-b border-[#E3EEFF]"
            aria-label="Enlaces de pie de página"
          >
            <a href="#pulsera-3d" className="hover:text-[#0057FF] transition-colors">
              Diseño 3D
            </a>
            <a href="#ficha-rescate" className="hover:text-[#0057FF] transition-colors">
              Hoja de Auxilio
            </a>
            <a href="#perfiles" className="hover:text-[#0057FF] transition-colors">
              Etapas de Uso
            </a>
            <a href="#seguridad" className="hover:text-[#0057FF] transition-colors">
              Privacidad
            </a>
            <a href="#planes" className="hover:text-[#0057FF] transition-colors">
              Precios
            </a>
            <a href="#faq" className="hover:text-[#0057FF] transition-colors">
              Preguntas Frecuentes
            </a>
          </nav>

          <div className="pt-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#5B779B]">
            <p>© {new Date().getFullYear()} HelpMeNow. Plataforma de Consulta Médica QR.</p>
            <p>
              Brinda acceso rápido a antecedentes médicos y no reemplaza la atención de los
              servicios oficiales de emergencia (112 / 911).
            </p>
          </div>
        </motion.div>
      </div>
    </footer>
  );
};
