import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

export interface MenuSectionLink {
  id: string;
  label: string;
  isAccent?: boolean;
}

interface FullscreenMenuProps {
  isOpen: boolean;
  onClose: () => void;
  sections: MenuSectionLink[];
  closeLabel: string;
  navLabel?: string;
}

export function FullscreenMenu({
  isOpen,
  onClose,
  sections,
  closeLabel,
  navLabel = 'Page navigation',
}: FullscreenMenuProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleNavigate = (id: string) => {
    onClose();
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={navLabel}
        >
          {/* Left click-to-dismiss area — no opaque darkening so the page stays luminous */}
          <motion.button
            type="button"
            aria-label={closeLabel}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="flex-1 bg-[#232024]/6 cursor-pointer"
          />

          {/* Right ~36% frosted-glass ivory drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-[84vw] sm:w-[58vw] lg:w-[36vw] h-full bg-[#F8F5EF]/68 backdrop-blur-xl border-l border-[#C9C2B3]/60 flex flex-col justify-between px-8 sm:px-12 lg:px-16 py-8 shadow-[-18px_0_48px_rgba(35,32,36,0.08)]"
          >
            {/* Top close control aligned cleanly with the header */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                aria-label={closeLabel}
                className="inline-flex items-center justify-center w-11 h-11 rounded-full text-[#232024] hover:text-[#9B1736] hover:bg-[#ECE8DF]/70 transition-colors cursor-pointer"
              >
                <X size={22} strokeWidth={1.5} />
              </button>
            </div>

            {/* Vertically centered italic serif navigation */}
            <nav className="flex flex-col justify-center gap-5 sm:gap-6 my-auto">
              {sections.map((item, idx) => (
                <motion.a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavigate(item.id);
                  }}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.32,
                    delay: 0.06 + idx * 0.035,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`group flex items-baseline gap-4 font-serif italic text-[22px] sm:text-[26px] lg:text-[32px] leading-snug transition-colors duration-200 focus-visible:outline-none focus-visible:underline ${
                    item.isAccent
                      ? 'text-[#9B1736] font-medium'
                      : 'text-[#232024] hover:text-[#9B1736]'
                  }`}
                >
                  <span
                    className={`font-mono not-italic text-[14px] tabular-nums transition-opacity ${
                      item.isAccent
                        ? 'text-[#9B1736]/80 opacity-100'
                        : 'text-[#69626B] opacity-70 group-hover:opacity-100 group-hover:text-[#9B1736]'
                    }`}
                  >
                    0{idx + 1}
                  </span>
                  <span className="relative">
                    {item.label}
                    <span
                      className={`block h-[1px] origin-left transition-transform duration-300 ${
                        item.isAccent
                          ? 'bg-[#9B1736]/60 scale-x-100'
                          : 'bg-[#9B1736] scale-x-0 group-hover:scale-x-100'
                      }`}
                    />
                  </span>
                </motion.a>
              ))}
            </nav>

            {/* Minimal bottom spacer for balanced optical centering */}
            <div className="h-11" aria-hidden="true" />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
