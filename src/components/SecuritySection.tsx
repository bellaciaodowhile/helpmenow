import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  EyeOff,
  Radio,
  ShieldOff,
  LockKeyhole,
  Check,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { SECURITY_PROTOCOLS } from '../data/helpMeNowData';
import { AnimatedSwitch, SpotlightCard } from './AnimatePrimitives';

export const SecuritySection: React.FC = () => {
  // Interactive living primitive states inside each Security card
  const [showAllergies, setShowAllergies] = useState(true);
  const [showMeds, setShowMeds] = useState(true);
  const [gpsConsentPreview, setGpsConsentPreview] = useState(false);
  const [qrPaused, setQrPaused] = useState(false);
  const [syncCount, setSyncCount] = useState(1);

  return (
    <section
      id="seguridad"
      className="relative z-10 bg-white/75 py-20 sm:py-24 border-t border-[#E3EEFF]"
    >
      <div className="mx-auto max-w-[1220px] px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl rounded-2xl bg-white/95 border border-[#E3EEFF] p-6 sm:p-7"
        >
          <p className="text-xs font-semibold tracking-wide text-[#0057FF]">
            Resguardo de datos en tus manos
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0A2540]">
            Control y privacidad en cada lectura
          </h2>
          <p className="mt-4 text-base text-[#3B5575] leading-relaxed">
            La información clínica solo debe ayudar en el momento justo. Prueba estos
            ajustes interactivos para comprobar cómo proteges cada campo.
          </p>
        </motion.div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 01. Visibilidad mínima necesaria */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <SpotlightCard className="p-7 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-sm font-bold text-[#0057FF]">
                    {SECURITY_PROTOCOLS[0].index}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-[#E0EEFF] text-[#0057FF] flex items-center justify-center shrink-0">
                    <EyeOff className="w-5 h-5" />
                  </div>
                </div>

                <h3 className="mt-4 text-xl font-extrabold text-[#0A2540]">
                  {SECURITY_PROTOCOLS[0].title}
                </h3>
                <p className="mt-2 text-sm text-[#3B5575] leading-relaxed">
                  {SECURITY_PROTOCOLS[0].description}
                </p>

                {/* Interactive Animated Switch Primitives */}
                <div className="mt-5 rounded-2xl bg-[#F4F8FF] border border-[#DCE8FF] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-[#0A2540]">
                        Alergias críticas
                      </p>
                      <p className="text-[11px] text-[#5B779B]">
                        {showAllergies ? 'Visible al escanear' : 'Oculto en ficha'}
                      </p>
                    </div>
                    <AnimatedSwitch
                      checked={showAllergies}
                      onChange={() => setShowAllergies((v) => !v)}
                      label="Alternar visibilidad de alergias"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#E3EEFF]">
                    <div>
                      <p className="text-xs font-bold text-[#0A2540]">
                        Medicación actual
                      </p>
                      <p className="text-[11px] text-[#5B779B]">
                        {showMeds ? 'Visible al escanear' : 'Oculto en ficha'}
                      </p>
                    </div>
                    <AnimatedSwitch
                      checked={showMeds}
                      onChange={() => setShowMeds((v) => !v)}
                      label="Alternar visibilidad de medicación"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#E3EEFF]">
                    <div>
                      <p className="text-xs font-bold text-[#0A2540]">
                        Dirección exacta
                      </p>
                      <p className="text-[11px] text-[#0057FF] font-semibold">
                        Bloqueada por privacidad
                      </p>
                    </div>
                    <AnimatedSwitch
                      checked={false}
                      disabled
                      onChange={() => {}}
                      label="Dirección bloqueada por defecto"
                    />
                  </div>
                </div>
              </div>

              <p className="mt-5 pt-4 border-t border-[#E8F0FF] text-xs font-semibold text-[#0057FF]">
                {SECURITY_PROTOCOLS[0].detail}
              </p>
            </SpotlightCard>
          </motion.div>

          {/* 02. Lectura pasiva sin rastreo */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          >
            <SpotlightCard className="p-7 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-sm font-bold text-[#0057FF]">
                    {SECURITY_PROTOCOLS[1].index}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-[#E0EEFF] text-[#0057FF] flex items-center justify-center shrink-0">
                    <Radio className="w-5 h-5" />
                  </div>
                </div>

                <h3 className="mt-4 text-xl font-extrabold text-[#0A2540]">
                  {SECURITY_PROTOCOLS[1].title}
                </h3>
                <p className="mt-2 text-sm text-[#3B5575] leading-relaxed">
                  {SECURITY_PROTOCOLS[1].description}
                </p>

                {/* Interactive Passive vs On-Demand Signal Primitive */}
                <div className="mt-5 rounded-2xl bg-[#F4F8FF] border border-[#DCE8FF] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0A2540]">
                      Modo de ubicación
                    </span>
                    <button
                      type="button"
                      onClick={() => setGpsConsentPreview((v) => !v)}
                      className="px-3 py-1 rounded-lg bg-white border border-[#BFD6FF] hover:border-[#0057FF] text-[11px] font-semibold text-[#0057FF] transition-colors cursor-pointer"
                    >
                      {gpsConsentPreview ? 'Volver a reposo' : 'Simular consentimiento'}
                    </button>
                  </div>

                  <div className="relative h-20 rounded-xl bg-white border border-[#DCE8FF] flex items-center justify-center overflow-hidden px-4">
                    <AnimatePresence mode="wait">
                      {gpsConsentPreview ? (
                        <motion.div
                          key="consent-on"
                          initial={{ opacity: 0, scale: 0.94 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          className="flex items-center gap-3 text-xs font-semibold text-[#0057FF]"
                        >
                          <span className="relative flex h-8 w-8 items-center justify-center">
                            <motion.span
                              initial={{ scale: 0.6, opacity: 0.8 }}
                              animate={{ scale: 1.8, opacity: 0 }}
                              transition={{ duration: 1.3, repeat: Infinity }}
                              className="absolute inset-0 rounded-full border border-[#0057FF]"
                            />
                            <span className="w-3 h-3 rounded-full bg-[#0057FF]" />
                          </span>
                          <span>
                            Quien auxilia aprobó enviar ubicación al familiar
                          </span>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="consent-off"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="text-xs font-medium text-[#4A678C] text-center"
                        >
                          Brazalete pasivo · Ninguna señal inalámbrica activa
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              <p className="mt-5 pt-4 border-t border-[#E8F0FF] text-xs font-semibold text-[#0057FF]">
                {SECURITY_PROTOCOLS[1].detail}
              </p>
            </SpotlightCard>
          </motion.div>

          {/* 03. Revocación inmediata */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          >
            <SpotlightCard className="p-7 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-sm font-bold text-[#0057FF]">
                    {SECURITY_PROTOCOLS[2].index}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-[#E0EEFF] text-[#0057FF] flex items-center justify-center shrink-0">
                    <ShieldOff className="w-5 h-5" />
                  </div>
                </div>

                <h3 className="mt-4 text-xl font-extrabold text-[#0A2540]">
                  {SECURITY_PROTOCOLS[2].title}
                </h3>
                <p className="mt-2 text-sm text-[#3B5575] leading-relaxed">
                  {SECURITY_PROTOCOLS[2].description}
                </p>

                {/* Interactive Kill-Switch Segmented Primitive */}
                <div className="mt-5 rounded-2xl bg-[#F4F8FF] border border-[#DCE8FF] p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-xl border border-[#DCE8FF]">
                    <button
                      type="button"
                      onClick={() => setQrPaused(false)}
                      className={`relative py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        !qrPaused ? 'text-white' : 'text-[#3B5575]'
                      }`}
                    >
                      {!qrPaused && (
                        <motion.span
                          layoutId="qr-revoke-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[#0057FF]"
                        />
                      )}
                      <span className="relative z-10">QR Activo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setQrPaused(true)}
                      className={`relative py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        qrPaused ? 'text-white' : 'text-[#3B5575]'
                      }`}
                    >
                      {qrPaused && (
                        <motion.span
                          layoutId="qr-revoke-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[#0A2540]"
                        />
                      )}
                      <span className="relative z-10">Pausar por pérdida</span>
                    </button>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={qrPaused ? 'paused' : 'active'}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 ${
                        qrPaused
                          ? 'bg-[#0A2540] text-[#BFD6FF]'
                          : 'bg-white border border-[#CFE0FF] text-[#0057FF]'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>
                        {qrPaused
                          ? 'Identificador revocado · Ficha oculta al público'
                          : 'ID HMN-8492 activo · Listo para emergencias'}
                      </span>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <p className="mt-5 pt-4 border-t border-[#E8F0FF] text-xs font-semibold text-[#0057FF]">
                {SECURITY_PROTOCOLS[2].detail}
              </p>
            </SpotlightCard>
          </motion.div>

          {/* 04. Cifrado HTTPS y edición autenticada */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <SpotlightCard className="p-7 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-sm font-bold text-[#0057FF]">
                    {SECURITY_PROTOCOLS[3].index}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-[#E0EEFF] text-[#0057FF] flex items-center justify-center shrink-0">
                    <LockKeyhole className="w-5 h-5" />
                  </div>
                </div>

                <h3 className="mt-4 text-xl font-extrabold text-[#0A2540]">
                  {SECURITY_PROTOCOLS[3].title}
                </h3>
                <p className="mt-2 text-sm text-[#3B5575] leading-relaxed">
                  {SECURITY_PROTOCOLS[3].description}
                </p>

                {/* Interactive Real-Time Encrypted Sync Primitive */}
                <div className="mt-5 rounded-2xl bg-[#F4F8FF] border border-[#DCE8FF] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-mono text-xs font-semibold text-[#0A2540] tabular-nums">
                      Versión ficha v{syncCount}.0 · TLS 1.3
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setSyncCount((c) => c + 1)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0057FF] hover:bg-[#0046D1] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Simular edición</span>
                    </motion.button>
                  </div>

                  <motion.div
                    key={syncCount}
                    initial={{ opacity: 0.4, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                    className="rounded-xl bg-white border border-[#CFE0FF] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A2540]">
                      <Check className="w-3.5 h-3.5 text-[#0057FF]" />
                      <span>Dosis y contacto actualizados al instante</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#0057FF] tabular-nums">
                      0.2s
                    </span>
                  </motion.div>
                </div>
              </div>

              <p className="mt-5 pt-4 border-t border-[#E8F0FF] text-xs font-semibold text-[#0057FF]">
                {SECURITY_PROTOCOLS[3].detail}
              </p>
            </SpotlightCard>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
