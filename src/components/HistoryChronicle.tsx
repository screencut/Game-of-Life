import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, ChevronLeft, ChevronRight } from 'lucide-react';
import { TranslationSet } from '../translations';
import ulamPortraitImg from '../assets/images/history_ulam_portrait_clean_1797733944524.jpg';
import vonNeumannImg from '../assets/images/history_vonneumann_conway_1797733914825.jpg';
import wolframImg from '../assets/images/history_wolfram_fractals_1797733916030.jpg';
import modernAppsImg from '../assets/images/history_modern_applications_1797733916414.jpg';

interface HistoryChronicleProps {
  t: TranslationSet;
  language?: 'pl' | 'en';
}

export function HistoryChronicle({ t, language = 'en' }: HistoryChronicleProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const hasAutoStartedRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const chapters = useMemo(
    () => [
      {
        id: 'ulam',
        year: t.histEra1Year,
        tag: t.histEra1Tag,
        title: t.histEra1Title,
        lead: t.histEra1Lead,
        body: t.histEra1Body,
        caption: t.histEra1Caption,
        image: ulamPortraitImg,
        extra: null as string[] | null,
      },
      {
        id: 'conway',
        year: t.histEra2Year,
        tag: t.histEra2Tag,
        title: t.histEra2Title,
        lead: t.histEra2Lead,
        body: t.histEra2Body,
        caption: t.histEra2Caption,
        image: vonNeumannImg,
        extra: null as string[] | null,
      },
      {
        id: 'wolfram',
        year: t.histEra3Year,
        tag: t.histEra3Tag,
        title: t.histEra3Title,
        lead: t.histEra3Lead,
        body: t.histEra3Body,
        caption: t.histEra3Caption,
        image: wolframImg,
        extra: null as string[] | null,
      },
      {
        id: 'today',
        year: t.histEra4Year,
        tag: t.histEra4Tag,
        title: t.histEra4Title,
        lead: t.histEra4Lead,
        body: t.histEra4Body,
        caption: t.histEra4Caption,
        image: modernAppsImg,
        extra: [t.histUse1, t.histUse2, t.histUse3, t.histUse4],
      },
    ],
    [t]
  );

  const [isInView, setIsInView] = useState(false);

  // Auto-start timeline playback once when user scrolls to this section, pause while off-screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setIsInView(visible);
        if (visible && !hasAutoStartedRef.current) {
          hasAutoStartedRef.current = true;
          setIsPlaying(true);
        }
      },
      { threshold: 0.18 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isPlaying || !isInView) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % chapters.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [isPlaying, isInView, chapters.length]);

  const active = chapters[activeIndex];

  return (
    <section
      ref={sectionRef}
      id="history-section"
      className="scroll-mt-16 relative w-full border-b border-[#DCD6CA] overflow-hidden"
      style={{
        background:
          'radial-gradient(ellipse 85% 90% at 32% 52%, #F8F5EF 0%, #EFEBE2 58%, #E4DED2 100%)',
      }}
    >
      {/* Subtle architectural timeline progress ribbon across top */}
      <div className="w-full px-6 sm:px-10 lg:px-14 pt-16 md:pt-20 pb-8 border-b border-[#DCD6CA]/80 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
        <div className="max-w-3xl space-y-3">
          <p className="font-mono text-[14px] text-[#9B1736]">{t.histKicker}</p>
          <h2 className="font-serif text-[clamp(2.15rem,3.9vw,3.5rem)] leading-[1.08] tracking-[-0.015em] text-[#232024] text-balance">
            {t.histTitle}
          </h2>
          <p className="text-[17px] md:text-[18px] leading-relaxed text-[#454046] max-w-2xl">
            {t.histSub}
          </p>
        </div>

        {/* Autoplay + Prev/Next controls */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setActiveIndex((prev) => (prev - 1 + chapters.length) % chapters.length);
            }}
            aria-label={language === 'pl' ? 'Poprzedni etap' : 'Previous chapter'}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#C9C2B3] text-[#232024] hover:border-[#9B1736] hover:text-[#9B1736] transition-colors cursor-pointer"
          >
            <ChevronLeft size={19} />
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#9B1736] hover:bg-[#7F122C] text-[#F7F3EE] text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
            <span>{isPlaying ? t.histPauseBtn : t.histPlayBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setActiveIndex((prev) => (prev + 1) % chapters.length);
            }}
            aria-label={language === 'pl' ? 'Następny etap' : 'Next chapter'}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#C9C2B3] text-[#232024] hover:border-[#9B1736] hover:text-[#9B1736] transition-colors cursor-pointer"
          >
            <ChevronRight size={19} />
          </button>
        </div>
      </div>

      {/* Main Full-Bleed Animated Visual Stage */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 min-h-[500px] lg:min-h-[560px]">
        {/* Left: Seamless Archival Lithograph / Engraving with Multiply Blend */}
        <div className="lg:col-span-7 relative flex flex-col justify-center items-center px-6 sm:px-10 lg:pl-14 lg:pr-6 py-10 lg:py-12 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.figure
              key={active.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-2xl space-y-3 mix-blend-multiply"
            >
              <div className="relative w-full aspect-[4/3] overflow-hidden">
                <img
                  src={active.image}
                  alt={active.caption}
                  referrerPolicy="no-referrer"
                  style={{
                    maskImage:
                      'radial-gradient(ellipse 88% 88% at 50% 50%, black 62%, transparent 99%)',
                    WebkitMaskImage:
                      'radial-gradient(ellipse 88% 88% at 50% 50%, black 62%, transparent 99%)',
                  }}
                  className="w-full h-full object-contain brightness-[1.09] contrast-[1.18] saturate-[0.90]"
                />
              </div>
              <figcaption className="font-serif italic text-[15px] text-[#5A535C] text-center">
                {active.caption}
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>

        {/* Right: Transparent Frosted Editorial Story Column */}
        <div className="lg:col-span-5 bg-[#F8F5EF]/14 backdrop-blur-md lg:border-l border-t lg:border-t-0 border-[#232024]/10 px-6 sm:px-10 lg:px-14 py-12 lg:py-16 flex flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6 max-w-xl"
            >
              <div className="space-y-2 border-b border-[#232024]/12 pb-5">
                <div className="flex flex-wrap items-center gap-3 font-mono text-[14px]">
                  <span className="text-[#9B1736] font-medium tabular-nums">
                    {active.year}
                  </span>
                  <span className="text-[#B9B0A0]" aria-hidden="true">·</span>
                  <span className="text-[#5A535C]">{active.tag}</span>
                </div>
                <h3 className="font-serif text-[32px] lg:text-[38px] leading-[1.12] text-[#232024]">
                  {active.title}
                </h3>
              </div>

              <p className="font-serif italic text-[22px] lg:text-[24px] leading-[1.52] text-[#232024]">
                {active.lead}
              </p>

              <p className="text-[17px] leading-[1.72] text-[#3F3A40]">
                {active.body}
              </p>

              {active.extra && (
                <div className="grid grid-cols-2 gap-x-6 gap-y-3 pt-4 border-t border-[#232024]/12">
                  {active.extra.map((item, idx) => (
                    <div
                      key={item}
                      className="flex items-baseline gap-2.5 text-[16px] text-[#232024]"
                    >
                      <span className="font-mono text-[13px] text-[#9B1736] tabular-nums">
                        0{idx + 1}
                      </span>
                      <span className="font-serif">{item}</span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Interactive Chronological Scrubber Bar across bottom */}
      <div className="w-full px-6 sm:px-10 lg:px-14 border-t border-[#DCD6CA]/85 grid grid-cols-2 lg:grid-cols-4">
        {chapters.map((chapter, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveIndex(idx);
              }}
              className={`relative py-5 pr-4 text-left border-t-2 transition-colors duration-200 cursor-pointer ${
                isCurrent
                  ? 'border-[#9B1736] text-[#232024]'
                  : 'border-transparent text-[#69626B] hover:text-[#232024]'
              }`}
            >
              <span
                className={`block font-mono text-[14px] tabular-nums mb-1 ${
                  isCurrent ? 'text-[#9B1736] font-medium' : 'text-[#69626B]'
                }`}
              >
                {chapter.year}
              </span>
              <span className="block font-serif text-[19px] leading-snug">
                {chapter.title}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
