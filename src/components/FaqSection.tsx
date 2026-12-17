import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../data/helpMeNowData';

export const FaqSection: React.FC = () => {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0].id);

  return (
    <section
      id="faq"
      className="relative z-10 bg-[#F4F8FF]/78 py-20 sm:py-24 border-t border-[#E3EEFF]"
    >
      <div className="mx-auto max-w-[1220px] px-5 sm:px-8">
        <div className="w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl bg-white/95 border border-[#DCE8FF] p-6 sm:p-8"
          >
            <p className="text-xs font-semibold tracking-wide text-[#0057FF]">
              Dudas habituales
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0A2540]">
              Preguntas Frecuentes
            </h2>
            <p className="mt-3 text-base text-[#3B5575]">
              Respuestas claras sobre el uso diario sin cables, resguardo de datos y planes de mantenimiento.
            </p>
          </motion.div>

          <div className="mt-6 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openId === item.id;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.04,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`rounded-2xl bg-white/95 border transition-colors overflow-hidden ${
                    isOpen ? 'border-[#0057FF]' : 'border-[#D4E4FF] hover:border-[#8AB8FF]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[#FAFCFF]"
                  >
                    <span className="text-base font-bold text-[#0A2540]">
                      {item.question}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      className="shrink-0 text-[#0057FF]"
                    >
                      <ChevronDown className="w-5 h-5" />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="content"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-5 pt-2 text-sm sm:text-base text-[#3B5575] leading-relaxed border-t border-[#EEF4FF]">
                          {item.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
