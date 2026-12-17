import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll } from 'motion/react';
import { LogOut, Menu, User, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { AuthUser } from '../utils/api';

interface NavbarProps {
  authUser: AuthUser | null;
  onOpenLogin: (tab?: 'login' | 'register') => void;
  onOpenAccount: () => void;
  onLogout: () => void;
  onOpenOrder: () => void;
}

const NAV_LINKS = [
  { href: '#pulsera-3d', label: 'Diseño 3D' },
  { href: '#ficha-rescate', label: 'Hoja de Auxilio' },
  { href: '#perfiles', label: 'Etapas de Uso' },
  { href: '#seguridad', label: 'Privacidad' },
  { href: '#planes', label: 'Precios' },
];

export const Navbar: React.FC<NavbarProps> = ({
  authUser,
  onOpenLogin,
  onOpenAccount,
  onLogout,
  onOpenOrder,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollYProgress } = useScroll();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b transition-colors duration-300 print:hidden ${
        scrolled
          ? 'bg-white/95 border-[#DCE8FF]'
          : 'bg-transparent border-transparent'
      }`}
    >
      <div className="mx-auto max-w-[1220px] px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
        <a
          href="#inicio"
          className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0057FF] rounded-lg"
          aria-label="HelpMeNow Inicio"
        >
          <BrandLogo />
        </a>

        <nav className="hidden lg:flex items-center gap-7" aria-label="Navegación principal">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[#3B5575] hover:text-[#0057FF] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#0057FF]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {authUser ? (
            <>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onOpenAccount}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-[#0057FF] border border-[#BFD6FF] bg-white hover:bg-[#F4F8FF] hover:border-[#0057FF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span>Mi Dashboard (@{authUser.username})</span>
              </motion.button>

              <button
                type="button"
                onClick={onLogout}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
                className="inline-flex items-center justify-center w-9 h-9 text-[#3B5575] hover:text-red-700 border border-[#DCE8FF] hover:border-red-200 bg-white rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onOpenOrder}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0057FF] hover:bg-[#0046D1] rounded-lg shadow-[0_6px_18px_-4px_rgba(0,87,255,0.45)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Solicitar pulsera
              </motion.button>
            </>
          ) : (
            <>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onOpenLogin('login')}
                className="px-4 py-2 text-sm font-semibold text-[#0057FF] border border-[#BFD6FF] bg-white hover:bg-[#F4F8FF] hover:border-[#0057FF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Iniciar sesión
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onOpenLogin('register')}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0057FF] hover:bg-[#0046D1] rounded-lg shadow-[0_6px_18px_-4px_rgba(0,87,255,0.45)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Regístrate
              </motion.button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#DCE8FF] text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Continuous Scroll Progress Hairline */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: scrollYProgress, transformOrigin: 'left' }}
        className="h-[2.5px] w-full bg-[#0057FF]"
      />

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden overflow-hidden bg-white border-b border-[#DCE8FF]"
          >
            <div className="px-5 py-4 space-y-3">
              <nav className="flex flex-col space-y-1" aria-label="Navegación móvil">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 text-sm font-semibold text-[#0A2540] hover:bg-[#F4F8FF] hover:text-[#0057FF] rounded-lg transition-colors"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
              <div className="pt-2 border-t border-[#E6EFFF] flex flex-col sm:flex-row gap-2.5">
                {authUser ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onOpenAccount();
                      }}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-[#0057FF] border border-[#BFD6FF] rounded-lg hover:bg-[#F4F8FF] cursor-pointer"
                    >
                      Mi Dashboard (@{authUser.username})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onLogout();
                      }}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-red-700 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                    >
                      Cerrar sesión
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onOpenOrder();
                      }}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0057FF] rounded-lg hover:bg-[#0046D1] cursor-pointer"
                    >
                      Solicitar pulsera
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onOpenLogin('login');
                      }}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-[#0057FF] border border-[#BFD6FF] rounded-lg hover:bg-[#F4F8FF] cursor-pointer"
                    >
                      Iniciar sesión
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onOpenLogin('register');
                      }}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0057FF] rounded-lg hover:bg-[#0046D1] cursor-pointer"
                    >
                      Regístrate
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
