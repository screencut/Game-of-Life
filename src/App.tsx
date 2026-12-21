import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Trash2,
  RotateCcw,
  Check,
  X,
  ArrowDownRight,
  Menu,
  ArrowRight,
  Info,
  Box,
  Square,
  Undo2,
  Redo2,
} from 'lucide-react';
import { GameCanvas, GameCanvasHandle } from './components/GameCanvas';
import { FullscreenMenu, MenuSectionLink } from './components/FullscreenMenu';
import { CellularEvolution3D } from './components/CellularEvolution3D';
import { SpecimenSketch } from './components/SpecimenSketch';
import { HistoryChronicle } from './components/HistoryChronicle';
import { Pattern, Theme } from './types';
import { PATTERNS } from './patterns';
import { translations } from './translations';
import heroSketchImg from './assets/images/hero_nautilus_spiral_clean_1797751884630.jpg';
import heroBustUlam from './assets/images/hero_bust_ulam_cutout_v2.png';
import heroBustConway from './assets/images/hero_bust_conway_cutout_v2.png';
import heroBustVonNeumann from './assets/images/hero_bust_vonneumann_cutout_v2.png';
import treatisePlateImg from './assets/images/treatise_organic_emergence_1797747534034.jpg';

interface Quest {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Scholar';
  description: string;
  instructions: string;
  successCondition: string;
  initialCells: [number, number][];
  readyCells: [number, number][];
}

type ArchiveFilter = 'all' | 'spaceship' | 'oscillator' | 'methuselah' | 'metapixel';

export default function App() {
  const canvasRef = useRef<GameCanvasHandle | null>(null);
  const autoPlayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  // Pronounced layered depth parallax + antique desk nameplates sliding up smoothly on scroll
  const spiralParallaxY = useTransform(heroScrollProgress, [0, 1], [0, 145]);
  const spiralParallaxScale = useTransform(heroScrollProgress, [0, 1], [1, 1.07]);
  const ulamParallaxY = useTransform(heroScrollProgress, [0, 1], [0, 26]);
  const ulamParallaxX = useTransform(heroScrollProgress, [0, 1], [0, -52]);
  const vonNeumannParallaxY = useTransform(heroScrollProgress, [0, 1], [0, 30]);
  const vonNeumannParallaxX = useTransform(heroScrollProgress, [0, 1], [0, 48]);
  const conwayParallaxY = useTransform(heroScrollProgress, [0, 1], [0, -46]);
  const conwayParallaxScale = useTransform(heroScrollProgress, [0, 1], [1, 1.04]);

  const [language, setLanguage] = useState<'pl' | 'en'>('en');
  const [hasRevealedPlaques, setHasRevealedPlaques] = useState(false);
  const [theme] = useState<Theme>('light');
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [generation, setGeneration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(12);
  const [zoom, setZoom] = useState(20);
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [activePatternId, setActivePatternId] = useState<string | undefined>('glider');
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [canStepBack, setCanStepBack] = useState(false);

  const [currentQuestIndex, setCurrentQuestIndex] = useState<number>(0);
  const [questStatus, setQuestStatus] = useState<'idle' | 'loaded' | 'success' | 'failed'>('idle');
  const [questFeedback, setQuestFeedback] = useState<string>('');
  const [solvedQuests, setSolvedQuests] = useState<Record<string, boolean>>({});

  const [specimenFilter, setSpecimenFilter] = useState<ArchiveFilter>('all');
  const [isScrolled, setIsScrolled] = useState(false);

  const t = translations[language];

  // Sync <html lang> when switching languages
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // Keep header completely transparent over Hero, softly frosted once scrolled (never with a border line)
  // Also reveal pioneer desk nameplates almost immediately and keep them visible permanently once shown
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 36);
      if (y > 18) setHasRevealedPlaques(true);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const menuSections: MenuSectionLink[] = useMemo(
    () => [
      { id: 'intro-section', label: t.menuNavIntro },
      { id: 'challenges-section', label: t.menuNavChallenges },
      { id: 'laboratory-canvas-section', label: t.menuNavAutomaton, isAccent: true },
      { id: 'evolution-section', label: t.menuNavEvolution },
      { id: 'archive-section', label: t.menuNavArchive },
      { id: 'history-section', label: t.menuNavHistory },
      { id: 'treatise-section', label: t.menuNavTreatise },
      { id: 'epilogue-section', label: t.menuNavEpilogue },
    ],
    [t]
  );

  const currentQuests: Quest[] = useMemo(
    () => [
      {
        id: 'quest-1',
        title: t.quest1_title,
        difficulty: 'Beginner',
        description: t.quest1_desc,
        instructions: t.quest1_instructions,
        successCondition: t.quest1_success,
        initialCells: [
          [-5, 0],
          [-4, 0],
          [-3, 0],
          [-2, 0],
          [-1, 0],
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
        ],
        readyCells: [
          [-5, 0],
          [-4, 0],
          [-3, 0],
          [-2, 0],
          [-1, 0],
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
          [4, 0],
        ],
      },
      {
        id: 'quest-2',
        title: t.quest2_title,
        difficulty: 'Intermediate',
        description: t.quest2_desc,
        instructions: t.quest2_instructions,
        successCondition: t.quest2_success,
        initialCells: [
          [0, -1],
          [1, -1],
          [0, 0],
          [0, 1],
        ],
        readyCells: [
          [0, -1],
          [1, -1],
          [-1, 0],
          [0, 0],
          [0, 1],
        ],
      },
      {
        id: 'quest-3',
        title: t.quest3_title,
        difficulty: 'Scholar',
        description: t.quest3_desc,
        instructions: t.quest3_instructions,
        successCondition: t.quest3_success,
        initialCells: [
          [0, -1],
          [1, 0],
          [-1, 1],
          [0, 1],
        ],
        readyCells: [
          [0, -1],
          [1, 0],
          [-1, 1],
          [0, 1],
          [1, 1],
        ],
      },
    ],
    [t]
  );

  const translatedPatterns = useMemo(
    () =>
      PATTERNS.map((p) => {
        if (p.id === 'glider') {
          return { ...p, name: t.pat_glider_name, description: t.pat_glider_desc, storyHook: t.pat_glider_story };
        }
        if (p.id === 'gosper-gun') {
          return { ...p, name: t.pat_gosper_name, description: t.pat_gosper_desc, storyHook: t.pat_gosper_story };
        }
        if (p.id === 'pulsar') {
          return { ...p, name: t.pat_pulsar_name, description: t.pat_pulsar_desc, storyHook: t.pat_pulsar_story };
        }
        if (p.id === 'acorn') {
          return { ...p, name: t.pat_acorn_name, description: t.pat_acorn_desc, storyHook: t.pat_acorn_story };
        }
        if (p.id === 'diehard') {
          return { ...p, name: t.pat_diehard_name, description: t.pat_diehard_desc, storyHook: t.pat_diehard_story };
        }
        if (p.id === 'metapixel') {
          return { ...p, name: t.pat_metapixel_name, description: t.pat_metapixel_desc, storyHook: t.pat_metapixel_story };
        }
        return p;
      }),
    [t]
  );

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const clearAutoPlayTimer = useCallback(() => {
    if (autoPlayTimerRef.current) {
      clearTimeout(autoPlayTimerRef.current);
      autoPlayTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAutoPlayTimer, [clearAutoPlayTimer]);

  const handleLoadPattern = useCallback(
    (pattern: Pattern) => {
      clearAutoPlayTimer();
      setActivePatternId(pattern.id);
      setQuestStatus('idle');
      setQuestFeedback('');
      if (canvasRef.current) {
        canvasRef.current.loadPattern(pattern);
        setIsPlaying(false);
        const canvasElement = document.getElementById('laboratory-canvas-section');
        if (canvasElement) {
          canvasElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    },
    [clearAutoPlayTimer]
  );

  const togglePlay = () => {
    clearAutoPlayTimer();
    const next = !isPlaying;
    setIsPlaying(next);
    canvasRef.current?.setPlayState(next);
  };

  const handleStep = () => {
    clearAutoPlayTimer();
    canvasRef.current?.stepForward();
  };

  const handleStepBack = () => {
    clearAutoPlayTimer();
    canvasRef.current?.stepBackward();
  };

  const handleClear = () => {
    clearAutoPlayTimer();
    setActivePatternId(undefined);
    setIsPlaying(false);
    setQuestStatus('idle');
    setQuestFeedback('');
    canvasRef.current?.clear();
    canvasRef.current?.setPlayState(false);
  };

  const handleRandomize = () => {
    clearAutoPlayTimer();
    setActivePatternId(undefined);
    setIsPlaying(false);
    setQuestStatus('idle');
    setQuestFeedback('');
    canvasRef.current?.randomize();
    canvasRef.current?.setPlayState(false);
  };

  const handleSpeedChange = (newSpeed: number) => {
    setSpeed(newSpeed);
    canvasRef.current?.setSpeed(newSpeed);
  };

  const handleZoomChange = (newZoom: number) => {
    const clamped = Math.max(4, Math.min(64, Math.round(newZoom)));
    setZoom(clamped);
    canvasRef.current?.setZoom(clamped);
  };

  const handleCanvasZoomUpdate = useCallback((newZoom: number) => {
    setZoom(Math.round(newZoom));
  }, []);

  const handleHistoryChange = useCallback((undoAvailable: boolean, redoAvailable: boolean) => {
    setCanUndo(undoAvailable);
    setCanRedo(redoAvailable);
  }, []);

  const handleStepHistoryChange = useCallback((stepBackAvailable: boolean) => {
    setCanStepBack(stepBackAvailable);
  }, []);

  const handleStatsChange = useCallback((gen: number, _pop: number) => {
    setGeneration(gen);
  }, []);

  const handleSelectQuest = (index: number) => {
    setCurrentQuestIndex(index);
    setQuestStatus('idle');
    setQuestFeedback('');
  };

  const handleLoadDraftQuest = (index: number) => {
    clearAutoPlayTimer();
    const quest = currentQuests[index];
    setCurrentQuestIndex(index);
    setQuestStatus('loaded');
    setQuestFeedback(t.feedQuest1Init);
    setIsPlaying(false);

    if (canvasRef.current) {
      canvasRef.current.clear();
      canvasRef.current.setPlayState(false);
      canvasRef.current.loadPattern({
        id: quest.id,
        name: quest.title,
        description: '',
        category:
          quest.id === 'quest-1'
            ? 'oscillator'
            : quest.id === 'quest-2'
              ? 'methuselah'
              : 'spaceship',
        cells: quest.initialCells,
        storyHook: '',
      });
      scrollToSection('laboratory-canvas-section');
    }
  };

  // Load the starting experiment pattern onto the board paused, ready for manual Start or stepping
  const handleVerifyQuest = () => {
    clearAutoPlayTimer();
    const quest = currentQuests[currentQuestIndex];
    setQuestStatus('success');
    setSolvedQuests((prev) => ({ ...prev, [quest.id]: true }));
    setQuestFeedback(t.feedQuestLoadedReady);
    setIsPlaying(false);

    if (canvasRef.current) {
      canvasRef.current.clear();
      canvasRef.current.setPlayState(false);
      canvasRef.current.loadPattern({
        id: quest.id,
        name: quest.title,
        description: quest.description,
        category:
          quest.id === 'quest-1'
            ? 'oscillator'
            : quest.id === 'quest-2'
              ? 'methuselah'
              : 'spaceship',
        cells: quest.readyCells,
        storyHook: '',
      });
      if (quest.id === 'quest-2') {
        canvasRef.current.setZoom(14);
      }
    }
    scrollToSection('laboratory-canvas-section');
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      const glider = PATTERNS.find((p) => p.id === 'glider');
      if (glider && canvasRef.current) {
        canvasRef.current.loadPattern(glider);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  const getCategoryLabel = (category: Pattern['category']) => {
    switch (category) {
      case 'spaceship':
        return t.catSpaceship;
      case 'gun':
        return t.catGun;
      case 'oscillator':
        return t.catOscillator;
      case 'methuselah':
        return t.catMethuselah;
      case 'metapixel':
        return t.catMetapixel;
      default:
        return t.catStillLife;
    }
  };

  const filteredPatterns = translatedPatterns.filter((p) => {
    if (specimenFilter === 'all') return true;
    if (specimenFilter === 'spaceship') return p.category === 'spaceship' || p.category === 'gun';
    return p.category === specimenFilter;
  });

  return (
    <div className="ivory-grain min-h-screen overflow-x-clip bg-[#F4F1EA] text-[#232024] font-sans selection:bg-[#F0E1E5] selection:text-[#7F122C]">
      {/* Borderless Transparent Header — seamless over Hero, soft frosted ivory on scroll */}
      <header
        className={`fixed top-0 inset-x-0 z-40 h-16 transition-colors duration-300 ${
          isScrolled ? 'bg-[#F4F1EA]/78 backdrop-blur-md' : 'bg-transparent'
        }`}
      >
        <div className="w-full h-full px-6 sm:px-10 lg:px-14 flex items-center justify-between gap-6">
          <a
            href="#hero-section"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label={t.brandWordmark}
            className="inline-flex items-baseline gap-1.5 text-[#232024] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
          >
            <span className="font-serif italic font-normal text-[23px] sm:text-[25px] leading-none tracking-[-0.01em]">
              the Game of
            </span>
            <span className="font-sans font-extrabold uppercase text-[18px] sm:text-[20px] leading-none tracking-[0.04em] text-[#9B1736]">
              LIFE
            </span>
          </a>

          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            {/* Language Switcher */}
            <div
              className="flex items-center rounded-lg bg-[#ECE8DF] border border-[#D4CEC2] p-0.5 text-[14px] font-mono"
              role="group"
              aria-label="Language"
            >
              <button
                type="button"
                onClick={() => setLanguage('pl')}
                aria-pressed={language === 'pl'}
                className={`px-3.5 py-1.5 rounded-md transition-all cursor-pointer whitespace-nowrap ${
                  language === 'pl'
                    ? 'bg-[#F8F5EF] text-[#9B1736] font-medium shadow-[0_1px_2px_rgba(35,32,36,0.08)]'
                    : 'text-[#5A535C] hover:text-[#232024]'
                }`}
              >
                PL
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                aria-pressed={language === 'en'}
                className={`px-3.5 py-1.5 rounded-md transition-all cursor-pointer whitespace-nowrap ${
                  language === 'en'
                    ? 'bg-[#F8F5EF] text-[#9B1736] font-medium shadow-[0_1px_2px_rgba(35,32,36,0.08)]'
                    : 'text-[#5A535C] hover:text-[#232024]'
                }`}
              >
                EN
              </button>
            </div>

            {/* Hamburger Trigger */}
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              aria-label={t.menuOpenLabel}
              aria-expanded={isMenuOpen}
              className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#232024] hover:text-[#9B1736] hover:bg-[#ECE8DF]/80 transition-colors cursor-pointer shrink-0"
            >
              <Menu size={24} strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </header>

      {/* Fullscreen 36%-right Frosted-Glass Menu */}
      <FullscreenMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        sections={menuSections}
        closeLabel={t.menuCloseLabel}
        navLabel={language === 'pl' ? 'Nawigacja strony' : 'Page navigation'}
      />

      <main>
        {/* HERO — Layered Parallax: Softened Nautilus Spiral + Archival Pioneer Busts Trio */}
        <section
          ref={heroRef}
          id="hero-section"
          className="relative min-h-[700px] lg:min-h-[780px] flex items-center bg-[#F4F1EA] border-b border-[#DCD6CA] overflow-hidden pt-16"
        >
          {/* Layer 1: Full-Width Nautilus Spiral shifted slightly left with bleed margins so zero seam appears during parallax */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            style={{ y: spiralParallaxY, scale: spiralParallaxScale }}
            aria-hidden="true"
            className="pointer-events-none select-none absolute -inset-x-[4%] -top-[10%] bottom-[-6%] overflow-hidden will-change-transform"
          >
            <img
              src={heroSketchImg}
              alt=""
              referrerPolicy="no-referrer"
              style={{
                maskImage:
                  'linear-gradient(to right, transparent 2%, rgba(0,0,0,0.22) 18%, rgba(0,0,0,0.68) 40%, rgba(0,0,0,0.95) 62%, black 100%)',
                WebkitMaskImage:
                  'linear-gradient(to right, transparent 2%, rgba(0,0,0,0.22) 18%, rgba(0,0,0,0.68) 40%, rgba(0,0,0,0.95) 62%, black 100%)',
              }}
              className="w-full h-full object-cover object-[66%_center] mix-blend-multiply brightness-[1.11] contrast-[1.06] opacity-26 sm:opacity-50 lg:opacity-[0.72]"
            />
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#F4F1EA] to-transparent opacity-60" />
          </motion.div>

          {/* Layer 2: Foreground Archival Pioneer Busts — enlarged to LIFE baseline, smooth full shoulders, right bust cropped cleanly at viewport edge */}
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none select-none absolute inset-x-0 bottom-0 z-[5] overflow-hidden"
          >
            <div className="relative ml-auto w-[560px] lg:w-[740px] xl:w-[860px] h-[365px] lg:h-[445px] xl:h-[470px] opacity-95 lg:opacity-100">
              {/* Stanisław Ulam — rear-left */}
              <motion.img
                src={heroBustUlam}
                alt="Stanisław Ulam"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                style={{ y: ulamParallaxY, x: ulamParallaxX }}
                className="absolute bottom-[-34px] left-[2%] lg:left-[4%] xl:left-[7%] h-[90%] lg:h-[92%] w-auto object-contain object-bottom z-10 will-change-transform"
              />

              {/* John von Neumann — rear-right, intentionally cropped flush off the right viewport edge */}
              <motion.img
                src={heroBustVonNeumann}
                alt="John von Neumann"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
                style={{ y: vonNeumannParallaxY, x: vonNeumannParallaxX }}
                className="absolute bottom-[-36px] right-[-44px] lg:right-[-48px] xl:right-[-52px] h-[91%] lg:h-[93%] w-auto object-contain object-bottom z-10 will-change-transform"
              />

              {/* John Horton Conway — center-front hero figure, full wide shoulders & harmonious proportions */}
              <motion.img
                src={heroBustConway}
                alt="John Horton Conway"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                style={{ y: conwayParallaxY, scale: conwayParallaxScale }}
                className="absolute bottom-[-54px] left-[48%] -translate-x-1/2 h-[96%] lg:h-[98%] w-auto object-contain object-bottom origin-bottom z-20 will-change-transform"
              />

              {/* Ornate antique desk nameplates — appear almost immediately on scroll and stay visible */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={hasRevealedPlaques ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                style={{ x: ulamParallaxX }}
                className="absolute bottom-3.5 left-[15%] lg:left-[17%] xl:left-[19%] -translate-x-1/2 z-30 will-change-transform"
              >
                <span className="inline-flex items-center px-3.5 py-1 rounded-[3px] bg-[#F7F1E4] border border-[#7D6645]/85 ring-1 ring-inset ring-[#CBB99B]/80 font-serif text-[13.5px] font-semibold tracking-[0.06em] text-[#261D14] shadow-[0_4px_14px_rgba(35,32,36,0.22)] whitespace-nowrap">
                  S. Ulam
                </span>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={hasRevealedPlaques ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
                transition={{ duration: 0.45, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="absolute bottom-3.5 left-[48%] -translate-x-1/2 z-30 will-change-transform"
              >
                <span className="inline-flex items-center px-3.5 py-1 rounded-[3px] bg-[#F7F1E4] border border-[#7D6645]/85 ring-1 ring-inset ring-[#CBB99B]/80 font-serif text-[13.5px] font-semibold tracking-[0.06em] text-[#261D14] shadow-[0_4px_14px_rgba(35,32,36,0.22)] whitespace-nowrap">
                  J. Conway
                </span>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={hasRevealedPlaques ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
                transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                style={{ x: vonNeumannParallaxX }}
                className="absolute bottom-3.5 right-[7%] lg:right-[9%] xl:right-[10%] z-30 will-change-transform"
              >
                <span className="inline-flex items-center px-3.5 py-1 rounded-[3px] bg-[#F7F1E4] border border-[#7D6645]/85 ring-1 ring-inset ring-[#CBB99B]/80 font-serif text-[13.5px] font-semibold tracking-[0.06em] text-[#261D14] shadow-[0_4px_14px_rgba(35,32,36,0.22)] whitespace-nowrap">
                  J. von Neumann
                </span>
              </motion.div>
            </div>
          </div>

          {/* Left Typographic Column — grand mixed-font title, understated serif subtitle, concise Conway note */}
          <div className="relative z-10 w-full px-6 sm:px-10 lg:px-14 py-16 md:py-24">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl space-y-6"
            >
              <div className="space-y-4">
                <h1 className="text-[#232024] select-none">
                  <span className="block font-serif italic font-normal text-[clamp(2.55rem,5.2vw,4.6rem)] leading-[0.98] tracking-[-0.015em]">
                    the Game of
                  </span>
                  <span className="block font-sans font-extrabold uppercase text-[clamp(4.1rem,8.8vw,7.8rem)] leading-[0.88] tracking-[0.015em] text-[#9B1736] -ml-0.5 mt-1">
                    LIFE
                  </span>
                </h1>

                <p className="font-serif font-normal text-[clamp(1.3rem,2.1vw,1.65rem)] leading-snug text-[#2D282E] pt-1">
                  {t.headerTitle}
                </p>
              </div>

              <p className="text-[16.5px] md:text-[18px] leading-[1.6] text-[#484349] max-w-[430px]">
                {t.headerDesc}
              </p>

              {/* Single clear primary CTA */}
              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('laboratory-canvas-section')}
                  className="inline-flex items-center gap-2.5 px-8 py-4 rounded-lg bg-[#9B1736] hover:bg-[#7F122C] text-[#F7F3EE] text-[16px] font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap shadow-[0_8px_22px_rgba(155,23,54,0.18)]"
                >
                  <span>{t.heroCtaPrimary}</span>
                  <ArrowRight size={18} strokeWidth={1.8} />
                </button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Introduction & Four Laws — Open full-width editorial flow */}
        <section
          id="intro-section"
          className="scroll-mt-16 bg-[#F8F5EF] border-b border-[#DCD6CA] py-20 md:py-28 px-6 sm:px-10 lg:px-14"
        >
          <div className="max-w-7xl mx-auto space-y-14">
            <div className="max-w-3xl mx-auto text-center space-y-5">
              <p className="font-mono text-[14px] text-[#9B1736]">{t.introSub}</p>
              <h2 className="font-serif text-[clamp(2.15rem,3.8vw,3.4rem)] font-normal leading-[1.1] tracking-[-0.015em] text-[#232024] text-balance">
                {t.introTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 max-w-5xl mx-auto text-[18px] leading-[1.75] text-[#3F3A40]">
              <p>{t.introText1}</p>
              <p>{t.introText2}</p>
            </div>

            {/* Four Laws of Conway — airy hairline columns, no boxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pt-10 border-t border-[#DCD6CA]">
              {[
                { title: t.ruleTitle1, desc: t.ruleDesc1 },
                { title: t.ruleTitle2, desc: t.ruleDesc2 },
                { title: t.ruleTitle3, desc: t.ruleDesc3 },
                { title: t.ruleTitle4, desc: t.ruleDesc4 },
              ].map((rule) => (
                <div key={rule.title} className="space-y-3">
                  <h3 className="font-serif text-[24px] text-[#9B1736] leading-tight">
                    {rule.title}
                  </h3>
                  <p className="text-[16.5px] leading-[1.68] text-[#454046]">
                    {rule.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => scrollToSection('challenges-section')}
                className="inline-flex items-center gap-2 font-serif italic text-[20px] text-[#9B1736] hover:text-[#7F122C] transition-colors cursor-pointer"
              >
                <span>{t.scrollBtn}</span>
                <ArrowDownRight size={19} />
              </button>
            </div>
          </div>
        </section>

        {/* Part I: Scholarly Challenges — Distinct deeper warm parchment (#E5DEC9) separating from Intro & bright Board */}
        <section
          id="challenges-section"
          className="scroll-mt-16 bg-[#E5DEC9] border-b border-[#C7BFA9] py-20 md:py-24 px-6 sm:px-10 lg:px-14"
        >
          <div className="w-full max-w-7xl mx-auto space-y-12">
            <div className="max-w-3xl space-y-4">
              <p className="font-mono text-[14px] text-[#9B1736]">{t.challengesPart}</p>
              <h2 className="font-serif text-[clamp(2.15rem,3.6vw,3.2rem)] font-normal leading-tight text-[#232024]">
                {t.challengesTitle}
              </h2>
              <p className="text-[18px] text-[#3F3A40] leading-relaxed">
                {t.challengesDesc}
              </p>
            </div>

            {/* Underline Quest Selector — ZERO boxed cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-b border-[#C4BBA6]">
              {currentQuests.map((quest, idx) => {
                const isSolved = solvedQuests[quest.id];
                const isCurrent = currentQuestIndex === idx;
                const diffLabel =
                  quest.difficulty === 'Beginner'
                    ? t.beginnerDiff
                    : quest.difficulty === 'Intermediate'
                      ? t.intermediateDiff
                      : t.scholarDiff;
                return (
                  <button
                    key={quest.id}
                    type="button"
                    onClick={() => handleSelectQuest(idx)}
                    className={`pb-5 pt-2 text-left border-b-2 transition-colors duration-200 flex flex-col gap-2.5 cursor-pointer ${
                      isCurrent
                        ? 'border-[#9B1736] text-[#232024]'
                        : 'border-transparent text-[#524B54] hover:text-[#232024] hover:border-[#A99E89]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[14px] font-mono">
                      <span className={isCurrent ? 'text-[#3F3A40]' : 'text-[#615A63]'}>
                        0{idx + 1} · {diffLabel}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 ${
                          isSolved ? 'text-[#245C3B]' : 'text-[#9B1736]'
                        }`}
                      >
                        {isSolved ? (
                          <>
                            <Check size={15} strokeWidth={2.5} />
                            <span>{t.solvedStatus}</span>
                          </>
                        ) : (
                          <span>{isCurrent && questStatus === 'loaded' ? t.loadedStatus : t.openStatus}</span>
                        )}
                      </span>
                    </div>
                    <h3 className="font-serif text-[25px] leading-snug">
                      {quest.title}
                    </h3>
                  </button>
                );
              })}
            </div>

            {/* Active Quest Open Specification — zero outer box, just hairline split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 pt-2">
              <div className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#C4BBA6] pb-3.5">
                  <span className="font-mono text-[14px] text-[#524B54]">
                    {t.blueprintHeader}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleLoadDraftQuest(currentQuestIndex)}
                    className="inline-flex items-center gap-2 font-mono text-[14px] text-[#9B1736] hover:text-[#7F122C] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw size={15} />
                    <span>{t.reloadBtn}</span>
                  </button>
                </div>

                <p className="font-serif italic text-[23px] leading-[1.52] text-[#232024]">
                  {currentQuests[currentQuestIndex].description}
                </p>

                <div className="pt-4 border-t border-[#CFC8B9]/70 space-y-2">
                  <span className="font-mono text-[14px] text-[#5A535C] block">
                    {t.instructionsLabel}
                  </span>
                  <p className="text-[17px] leading-[1.7] text-[#383339]">
                    {currentQuests[currentQuestIndex].instructions}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between gap-8 lg:border-l lg:border-[#CFC8B9] lg:pl-12">
                <div className="space-y-3">
                  <span className="font-mono text-[14px] text-[#5A535C] block">
                    {t.successCriterionLabel}
                  </span>
                  <p className="font-serif italic text-[21px] leading-[1.55] text-[#3F3A40]">
                    {currentQuests[currentQuestIndex].successCondition}
                  </p>
                </div>

                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={handleVerifyQuest}
                    className="w-full sm:w-auto sm:min-w-[280px] flex items-center justify-center gap-2.5 px-7 py-4 bg-[#9B1736] hover:bg-[#7F122C] text-[#F7F3EE] font-sans text-[16px] font-medium rounded-lg transition-colors cursor-pointer"
                  >
                    <Check size={18} />
                    <span>{t.verifyBtn}</span>
                  </button>

                  {questFeedback && (
                    <div
                      role="status"
                      className={`pt-4 border-t flex items-start gap-3 text-[16px] leading-relaxed ${
                        questStatus === 'success'
                          ? 'border-[#89AE95] text-[#1D462E]'
                          : questStatus === 'failed'
                            ? 'border-[#CFA0AC] text-[#6F1229]'
                            : 'border-[#CFC8B9] text-[#383339]'
                      }`}
                    >
                      <span className="mt-1 shrink-0">
                        {questStatus === 'success' ? (
                          <Check size={18} strokeWidth={2.5} />
                        ) : questStatus === 'failed' ? (
                          <X size={18} strokeWidth={2.5} />
                        ) : (
                          <Info size={18} />
                        )}
                      </span>
                      <div className="space-y-1">
                        <span className="block font-mono text-[14px] font-medium">
                          {questStatus === 'success'
                            ? t.logSuccess
                            : questStatus === 'failed'
                              ? t.logFailure
                              : t.logNote}
                        </span>
                        <p>{questFeedback}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Cellular Automaton — BRIGHT DRAFTING STAGE with Controls, Sliders & Hints ABOVE the board */}
        <section
          id="laboratory-canvas-section"
          className="scroll-mt-16 w-full bg-[#F8F5EF] border-b border-[#DCD6CA]"
        >
          {/* Edge-to-edge Apparatus Header Strip with 2D | 3D Toggle */}
          <div className="w-full px-6 sm:px-10 lg:px-14 py-4 bg-[#F4F1EA] border-b border-[#DCD6CA] flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-serif text-[25px] sm:text-[28px] text-[#232024] leading-none">
              {t.apparatusTitle}
            </h2>

            <div className="flex flex-wrap items-center gap-5">
              {/* Switchable 2D / 3D Mode Control */}
              <div
                className="flex items-center rounded-lg bg-[#ECE8DF] border border-[#CFC8B9] p-0.5 text-[14px] font-mono"
                role="group"
                aria-label={language === 'pl' ? 'Tryb widoku automatu' : 'Automaton view mode'}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('2d')}
                  aria-pressed={viewMode === '2d'}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md transition-all cursor-pointer whitespace-nowrap ${
                    viewMode === '2d'
                      ? 'bg-[#9B1736] text-[#F7F3EE] font-medium'
                      : 'text-[#484349] hover:text-[#232024]'
                  }`}
                >
                  <Square size={14} strokeWidth={2} />
                  <span>{t.view2D}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  aria-pressed={viewMode === '3d'}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md transition-all cursor-pointer whitespace-nowrap ${
                    viewMode === '3d'
                      ? 'bg-[#9B1736] text-[#F7F3EE] font-medium'
                      : 'text-[#484349] hover:text-[#232024]'
                  }`}
                >
                  <Box size={14} strokeWidth={2} />
                  <span>{t.view3D}</span>
                </button>
              </div>

              <span className="font-mono text-[14px] text-[#9B1736] hidden sm:inline">
                {t.interactiveBadge}
              </span>
            </div>
          </div>

          {/* Primary Controls + Tempo & Zoom Sliders + Clear Interaction Hints ABOVE the Board */}
          <div className="w-full px-5 sm:px-10 lg:px-14 py-5 bg-[#F8F5EF] border-b border-[#DCD6CA] space-y-4">
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
              {/* Primary Action Controls: Start, Step Back/Forward, Random Seed, Drawing Undo/Redo, Clear */}
              <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={togglePlay}
                  className={`inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-lg font-sans text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isPlaying
                      ? 'bg-[#232024] hover:bg-[#383339] text-[#F7F3EE]'
                      : 'bg-[#9B1736] hover:bg-[#7F122C] text-[#F7F3EE]'
                  }`}
                >
                  {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                  <span>{isPlaying ? t.pauseBtn : t.playBtn}</span>
                </button>

                <div
                  role="group"
                  aria-label={`${t.stepBackTitle} / ${t.stepForwardTitle}`}
                  className="inline-flex items-stretch rounded-lg border border-[#C9C2B3] bg-[#F4F1EA] divide-x divide-[#D4CEC2] overflow-hidden shrink-0"
                >
                  <button
                    type="button"
                    data-testid="step-back-btn"
                    onClick={handleStepBack}
                    disabled={isPlaying || !canStepBack}
                    title={t.stepBackTitle}
                    aria-label={t.stepBackTitle}
                    className="inline-flex items-center gap-1 px-3 sm:px-3.5 py-2.5 text-[#232024] hover:bg-[#EBE6DB] text-[15px] font-medium disabled:opacity-35 disabled:hover:bg-transparent transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ChevronLeft size={17} />
                    <span>{t.stepBtn}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="step-forward-btn"
                    onClick={handleStep}
                    disabled={isPlaying}
                    title={t.stepForwardTitle}
                    aria-label={t.stepForwardTitle}
                    className="inline-flex items-center gap-1 px-3 sm:px-3.5 py-2.5 text-[#232024] hover:bg-[#EBE6DB] text-[15px] font-medium disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{t.stepBtn}</span>
                    <ChevronRight size={17} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleRandomize}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D4CEC2] bg-[#F4F1EA] hover:border-[#9B1736]/60 text-[#232024] text-[15px] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles size={15} className="text-[#9B1736]" />
                  <span>{t.seedBtn}</span>
                </button>

                <button
                  type="button"
                  data-testid="undo-draw-btn"
                  onClick={() => canvasRef.current?.undo()}
                  disabled={!canUndo}
                  title={`${t.undoBtn} (Ctrl+Z)`}
                  aria-label={`${t.undoBtn} (Ctrl+Z)`}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#D4CEC2] bg-[#F4F1EA] hover:border-[#232024] text-[#232024] disabled:opacity-35 transition-colors cursor-pointer shrink-0"
                >
                  <Undo2 size={16} />
                </button>

                <button
                  type="button"
                  data-testid="redo-draw-btn"
                  onClick={() => canvasRef.current?.redo()}
                  disabled={!canRedo}
                  title={`${t.redoBtn} (Ctrl+Y)`}
                  aria-label={`${t.redoBtn} (Ctrl+Y)`}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#D4CEC2] bg-[#F4F1EA] hover:border-[#232024] text-[#232024] disabled:opacity-35 transition-colors cursor-pointer shrink-0"
                >
                  <Redo2 size={16} />
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D9B0BA] bg-[#F8F5EF] hover:bg-[#F0E1E5] text-[#7F122C] text-[15px] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trash2 size={15} />
                  <span>{t.clearBtn}</span>
                </button>
              </div>

              {/* Tempo & Zoom Sliders directly ABOVE the board */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 xl:gap-6 flex-1 xl:max-w-[540px] min-w-0">
                <div className="flex items-center gap-3 min-w-0">
                  <label
                    htmlFor="tempo-slider"
                    className="font-mono text-[14px] text-[#484349] whitespace-nowrap shrink-0"
                  >
                    {t.tempoLabel}
                  </label>
                  <input
                    id="tempo-slider"
                    type="range"
                    min={1}
                    max={40}
                    value={speed}
                    onChange={(e) => handleSpeedChange(parseInt(e.target.value, 10))}
                    className="ivory-range flex-1 min-w-0"
                  />
                  <span className="font-mono text-[14px] tabular-nums text-[#232024] text-right whitespace-nowrap shrink-0">
                    {speed} {t.ticksLabel}
                  </span>
                </div>

                <div className="flex items-center gap-3 min-w-0">
                  <label
                    htmlFor="zoom-slider"
                    className="font-mono text-[14px] text-[#484349] whitespace-nowrap shrink-0"
                  >
                    {t.zoomLabel}
                  </label>
                  <input
                    id="zoom-slider"
                    type="range"
                    min={4}
                    max={64}
                    value={zoom}
                    onChange={(e) => handleZoomChange(parseInt(e.target.value, 10))}
                    className="ivory-range flex-1 min-w-0"
                  />
                  <span
                    data-testid="zoom-value"
                    className="font-mono text-[14px] tabular-nums text-[#232024] w-14 text-right whitespace-nowrap shrink-0"
                  >
                    {zoom} px
                  </span>
                </div>
              </div>
            </div>

            {/* Prominent Interaction Legend directly above the board */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] sm:text-[14px] text-[#484349] border-t border-[#E4DEC9] pt-3">
              <span>
                <strong className="font-mono font-semibold text-[#232024]">
                  {t.legendClick}
                </strong>{' '}
                {t.legendClickDesc}
              </span>
              <span aria-hidden="true" className="text-[#C9C2B3]">·</span>
              <span>
                <strong className="font-mono font-semibold text-[#232024]">
                  {t.legendRight}
                </strong>{' '}
                {t.legendRightDesc}
              </span>
              <span aria-hidden="true" className="text-[#C9C2B3]">·</span>
              <span>
                <strong className="font-mono font-semibold text-[#232024]">
                  {t.legendSpace}
                </strong>{' '}
                {t.legendSpaceDesc}
              </span>
              <span aria-hidden="true" className="text-[#C9C2B3]">·</span>
              <span>
                <strong className="font-mono font-semibold text-[#9B1736]">
                  {t.legendScroll}
                </strong>{' '}
                {t.legendScrollDesc}
              </span>
              <span aria-hidden="true" className="text-[#C9C2B3]">·</span>
              <span>
                <strong className="font-mono font-semibold text-[#232024]">
                  {t.legendUndo}
                </strong>{' '}
                {t.legendUndoDesc}
              </span>
            </div>
          </div>

          {/* Full-Bleed Edge-to-Edge Interactive Bright Drafting Canvas */}
          <div className="w-full h-[520px] sm:h-[620px] lg:h-[660px] relative bg-[#FBF9F4]">
            <GameCanvas
              ref={canvasRef}
              theme={theme}
              viewMode={viewMode}
              onStatsChange={handleStatsChange}
              onZoomChange={handleCanvasZoomUpdate}
              onHistoryChange={handleHistoryChange}
              onStepHistoryChange={handleStepHistoryChange}
              activePatternId={activePatternId}
              labels={{
                modeDraw: t.modeDraw,
                modePan: t.modePan,
                modeOrbit: t.modeOrbit,
                recenterBtn: t.recenterBtn,
              }}
            />

            {questStatus !== 'idle' && (
              <div className="absolute bottom-5 left-5 bg-[#F8F5EF]/95 backdrop-blur-sm border-l-2 border-[#9B1736] px-4 py-2.5 max-w-[300px] pointer-events-none space-y-0.5 shadow-[0_6px_20px_rgba(35,32,36,0.08)]">
                <span className="block font-serif text-[17px] leading-snug text-[#9B1736]">
                  {currentQuests[currentQuestIndex].title}
                </span>
                <p className="font-mono text-[12.5px] leading-snug text-[#3F3A40]">
                  {questStatus === 'success'
                    ? language === 'pl'
                      ? 'Uruchomiono — wypróbuj Widok 3D'
                      : 'Running live — try 3D View'
                    : t.objectiveTarget}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Interactive Full-Bleed 3D Evolution & Concept Explorer */}
        <CellularEvolution3D t={t} onLoadExample={handleLoadPattern} />

        {/* Part III: Specimen Archive Field Guide — positioned close to the automaton with perspective sketches */}
        <section
          id="archive-section"
          className="scroll-mt-16 bg-[#F4F1EA] border-b border-[#DCD6CA] py-20 md:py-28 px-6 sm:px-10 lg:px-14"
        >
          <div className="w-full max-w-7xl mx-auto space-y-14">
            <div className="max-w-3xl mx-auto text-center space-y-4">
              <p className="font-mono text-[14px] text-[#9B1736]">{t.archivePart}</p>
              <h2 className="font-serif text-[clamp(2.15rem,3.8vw,3.3rem)] font-normal leading-tight text-[#232024]">
                {t.archiveTitle}
              </h2>
              <p className="text-[18px] text-[#454046] leading-relaxed">
                {t.archiveSub}
              </p>
            </div>

            {/* Clean Underline Category Filter */}
            <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 border-b border-[#CFC8B9] pb-1">
              {(
                [
                  { id: 'all', label: t.filterAll },
                  { id: 'spaceship', label: t.filterSpaceship },
                  { id: 'oscillator', label: t.filterOscillator },
                  { id: 'methuselah', label: t.filterMethuselah },
                  { id: 'metapixel', label: t.filterMeta },
                ] as const
              ).map((tab) => {
                const isActive = specimenFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSpecimenFilter(tab.id)}
                    className={`pb-3.5 text-[15px] font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'border-[#9B1736] text-[#9B1736]'
                        : 'border-transparent text-[#5A535C] hover:text-[#232024]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Open Editorial Archive Entries with faint hand-drawn perspective background sketches */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-14">
              {filteredPatterns.map((pat) => (
                <article
                  key={pat.id}
                  className="relative overflow-hidden border-t border-[#C9C2B3] pt-7 flex flex-col justify-between gap-7"
                >
                  {/* Hand-drawn perspective pattern sketch peeking from top-right corner */}
                  <SpecimenSketch pattern={pat} />

                  <div className="relative z-10 space-y-4">
                    <div className="space-y-1.5 pr-16">
                      <span className="block font-mono text-[14px] text-[#9B1736]">
                        {getCategoryLabel(pat.category)}
                        {pat.year ? ` · ${pat.year}` : ''}
                      </span>
                      <h3 className="font-serif text-[29px] text-[#232024] leading-tight">
                        {pat.name}
                      </h3>
                    </div>

                    <p className="text-[16.5px] leading-[1.7] text-[#3F3A40]">
                      {pat.description}
                    </p>

                    {pat.storyHook && (
                      <p className="font-serif italic text-[18px] leading-relaxed text-[#524B54]">
                        {pat.storyHook}
                      </p>
                    )}
                  </div>

                  <div className="relative z-10 pt-4 border-t border-[#DCD6CA] flex items-center justify-between gap-4">
                    <span className="text-[14px] font-mono text-[#5A535C]">
                      {pat.author ?? '—'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleLoadPattern(pat)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#232024] hover:bg-[#9B1736] text-[#F7F3EE] text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play size={14} fill="currentColor" />
                      <span>{t.materializeBtn}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Second Interactive Visualization: Concise History & Modern Applications (Stanisław Ulam -> Today) */}
        <HistoryChronicle t={t} language={language} />

        {/* Part III: Theoretical Treatise — Sparse, crisp, unblurred archival ink sketch scaled +18% at 24% opacity */}
        <section
          id="treatise-section"
          className="scroll-mt-16 relative bg-[#F8F5EF] border-b border-[#DCD6CA] py-20 md:py-28 px-6 sm:px-10 lg:px-14 overflow-hidden"
        >
          {/* Full-bleed crisp unblurred hand-drawn organic + Sierpiński ink artwork */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 overflow-hidden"
          >
            <img
              src={treatisePlateImg}
              alt=""
              referrerPolicy="no-referrer"
              style={{
                maskImage:
                  'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 8%, rgba(0,0,0,0.95) 92%, transparent 100%)',
                WebkitMaskImage:
                  'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 8%, rgba(0,0,0,0.95) 92%, transparent 100%)',
              }}
              className="w-full h-full object-cover object-center scale-[1.18] mix-blend-multiply brightness-[1.07] contrast-[1.16] saturate-[0.9] opacity-[0.24]"
            />
          </div>

          <div className="relative z-10 w-full max-w-7xl mx-auto space-y-16">
            <div className="max-w-3xl mx-auto text-center space-y-4">
              <p className="font-mono text-[14px] text-[#9B1736]">{t.treatisePart}</p>
              <h2 className="font-serif text-[clamp(2.15rem,3.8vw,3.4rem)] font-normal leading-tight text-[#232024] text-balance">
                {t.treatiseTitle}
              </h2>
              <p className="text-[18px] text-[#3B363C] leading-relaxed">
                {t.treatiseSub}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-12 pt-2">
              <article className="space-y-5 p-6 sm:p-7 rounded-xl bg-[#F8F5EF]/32">
                <h3 className="font-serif text-[29px] font-normal text-[#232024] border-b border-[#232024]/18 pb-3.5">
                  {t.columnTitle1}
                </h3>
                <p className="text-[17.5px] leading-[1.78] text-[#282329]">
                  <span
                    className={`float-left font-serif text-[58px] leading-[0.82] mt-1.5 text-[#9B1736] ${
                      language === 'pl' ? 'mr-3' : 'mr-2'
                    }`}
                  >
                    {language === 'pl' ? 'W' : 'I'}
                  </span>
                  {t.columnText1_1}
                </p>
                <p className="text-[17.5px] leading-[1.78] text-[#282329]">
                  {t.columnText1_2}
                </p>
              </article>

              <article className="space-y-5 p-6 sm:p-7 rounded-xl bg-[#F8F5EF]/32">
                <h3 className="font-serif text-[29px] font-normal text-[#232024] border-b border-[#232024]/18 pb-3.5">
                  {t.columnTitle2}
                </h3>
                <p className="text-[17.5px] leading-[1.78] text-[#282329]">
                  {t.columnText2_1}
                </p>
                <p className="text-[17.5px] leading-[1.78] text-[#282329]">
                  {t.columnText2_2}
                </p>
                <blockquote className="py-5 my-2 border-y border-[#232024]/20 font-serif italic text-[22px] leading-relaxed text-[#232024]">
                  {t.columnQuote2}
                </blockquote>
              </article>

              <article className="space-y-5 p-6 sm:p-7 rounded-xl bg-[#F8F5EF]/32">
                <h3 className="font-serif text-[29px] font-normal text-[#232024] border-b border-[#232024]/18 pb-3.5">
                  {t.columnTitle3}
                </h3>
                <p className="text-[17.5px] leading-[1.78] text-[#282329]">
                  {t.columnText3_1}
                </p>
                <p className="text-[17.5px] leading-[1.78] text-[#282329]">
                  {t.columnText3_2}
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Epilogue */}
        <section
          id="epilogue-section"
          className="scroll-mt-16 bg-[#F8F5EF] py-24 md:py-32 px-6 sm:px-10"
        >
          <div className="max-w-3xl mx-auto text-center space-y-9">
            <p className="font-mono text-[14px] text-[#9B1736]">{t.epiloguePart}</p>
            <h2 className="font-serif text-[clamp(2.15rem,3.8vw,3.3rem)] font-normal leading-[1.14] text-[#232024] text-balance">
              {t.epilogueTitle}
            </h2>
            <div className="h-[1px] w-20 bg-[#9B1736] mx-auto" />
            <blockquote className="font-serif italic text-[25px] md:text-[30px] leading-[1.52] text-[#232024] max-w-2xl mx-auto">
              „{t.epilogueQuote}”
            </blockquote>
            <p className="text-[18px] leading-[1.78] text-[#3F3A40] max-w-2xl mx-auto">
              {t.epilogueText}
            </p>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#DCD6CA] bg-[#F4F1EA] py-10 px-6 sm:px-10 lg:px-14">
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-[14px] text-[#5A535C]">
          <span>{t.footerLine1}</span>
          <span className="font-serif italic text-[17px] text-[#3F3A40]">
            {t.footerLine2}
          </span>
        </div>
      </footer>
    </div>
  );
}
