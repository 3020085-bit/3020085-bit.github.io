import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Box, Heart, Sparkles, Star } from 'lucide-react';
import Me3D from './Me3D';
import GuideWidget from './GuideWidget';

const THEMES = [
  {
    bg: '#F4845F',
    panel: '#F79B7F',
    word: '3D ME',
    wordSize: 'clamp(92px, 22vw, 330px)',
    Icon: Sparkles,
  },
  {
    bg: '#6BBF7A',
    panel: '#85CC92',
    word: 'REAL ME',
    wordSize: 'clamp(86px, 20vw, 300px)',
    Icon: Star,
  },
  {
    bg: '#E882B4',
    panel: '#ED9DC4',
    word: 'MY SHAPE',
    wordSize: 'clamp(80px, 18vw, 270px)',
    Icon: Heart,
  },
  {
    bg: '#6EB5FF',
    panel: '#8DC4FF',
    word: '3D SHAPE',
    wordSize: 'clamp(80px, 18vw, 270px)',
    Icon: Box,
  },
] as const;

const GUIDE_LOOKS = THEMES.map(({ word, bg }) => ({ word, bg }));

type Direction = 'next' | 'prev';

const FALLBACK_SRC = '/portrait/me-3d-fallback.webp';
const AUTO_ADVANCE_MS = 3000;
const EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
const GRAIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#grain)" opacity="0.08"/></svg>`;
const GRAIN_BACKGROUND = `url("data:image/svg+xml,${encodeURIComponent(GRAIN_SVG)}")`;

export default function ToonhubHero() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const animationTimer = useRef<number | null>(null);
  const theme = THEMES[activeIndex];
  const ActiveIcon = theme.Icon;

  const startTransition = useCallback(
    (update: (previous: number) => number) => {
      if (isAnimating) return;

      setIsAnimating(true);
      setActiveIndex(update);

      animationTimer.current = window.setTimeout(() => {
        setIsAnimating(false);
        animationTimer.current = null;
      }, 650);
    },
    [isAnimating],
  );

  const navigate = useCallback(
    (direction: Direction) => {
      startTransition((previous) =>
        direction === 'next'
          ? (previous + 1) % THEMES.length
          : (previous + 3) % THEMES.length,
      );
    },
    [startTransition],
  );

  const selectLook = useCallback(
    (index: number) => {
      startTransition(() => (index + THEMES.length) % THEMES.length);
    },
    [startTransition],
  );

  // Loop the four looks automatically. The timer resets whenever the active
  // look changes, so manual navigation also restarts the dwell time.
  useEffect(() => {
    if (isAnimating) return;

    const autoAdvanceTimer = window.setTimeout(() => {
      navigate('next');
    }, AUTO_ADVANCE_MS);

    return () => window.clearTimeout(autoAdvanceTimer);
  }, [activeIndex, isAnimating, navigate]);

  useEffect(
    () => () => {
      if (animationTimer.current !== null) {
        window.clearTimeout(animationTimer.current);
      }
    },
    [],
  );

  return (
    <div
      className="relative w-full overflow-hidden"
      style={{
        backgroundColor: theme.bg,
        transition: `background-color 650ms ${EASE}`,
        fontFamily: "'Inter', sans-serif",
      }}
    >
      <div className="relative w-full" style={{ height: '100vh', overflow: 'hidden' }}>
        <h1 className="sr-only">TOONHUB — 3D ME. Aaron Li's live point-cloud figurine.</h1>

        {/* Halo behind the portrait */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-[46%] z-[1] aspect-square w-[min(82vw,46vh,330px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/25 sm:w-[min(58vmin,62vh,590px)]"
          style={{
            backgroundColor: theme.panel,
            transition: `background-color 650ms ${EASE}`,
            backgroundImage: 'radial-gradient(circle at 50% 42%, rgba(18, 10, 6, 0.34) 0%, rgba(18, 10, 6, 0.16) 45%, rgba(18, 10, 6, 0.02) 68%, transparent 75%)',
            boxShadow: 'inset 0 0 130px rgba(0, 0, 0, 0.22), inset 0 0 80px rgba(255, 255, 255, 0.16)',
          }}
        />

        {/* Giant cycling display text */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[18%] z-[2] flex select-none items-center justify-center"
        >
          <span
            key={activeIndex}
            className="hero-word-in"
            style={{
              fontFamily: "'Anton', sans-serif",
              fontSize: theme.wordSize,
              fontWeight: 900,
              color: '#ffffff',
              opacity: 1,
              lineHeight: 1,
              textTransform: 'uppercase',
              letterSpacing: '-0.02em',
              whiteSpace: 'nowrap',
            }}
          >
            {theme.word}
          </span>
        </div>

        {/* Orbit rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[46%] z-[3] aspect-square w-[min(82vw,46vh,330px)] -translate-x-1/2 -translate-y-1/2 sm:w-[min(58vmin,62vh,590px)]"
        >
          <div className="hero-orbit absolute -inset-4 rounded-full border border-dashed border-white/40" />
          <div
            className="hero-orbit absolute -inset-9 rounded-full border border-white/20"
            style={{ animationDirection: 'reverse', animationDuration: '70s' }}
          />
        </div>

        {/* Small floating icons around the halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[46%] z-[6] aspect-square w-[min(82vw,46vh,330px)] -translate-x-1/2 -translate-y-1/2 sm:w-[min(58vmin,62vh,590px)]"
        >
          <div
            key={`icon-main-${activeIndex}`}
            className="hero-icon-in absolute -right-5 top-[4%] sm:left-[-10%] sm:right-auto sm:top-[64%]"
          >
            <ActiveIcon
              className="hero-float h-12 w-12 text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.18)] sm:h-16 sm:w-16"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </div>
          <div
            key={`icon-small-${activeIndex}`}
            className="hero-icon-in absolute -left-[8%] bottom-[18%] sm:bottom-auto sm:left-auto sm:right-[-6%] sm:top-[72%]"
            style={{ animationDelay: '90ms' }}
          >
            <ActiveIcon
              className="hero-float h-7 w-7 text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.18)] sm:h-10 sm:w-10"
              strokeWidth={1.6}
              style={{ animationDelay: '900ms' }}
              aria-hidden="true"
            />
          </div>
          <Sparkles
            className="hero-twinkle absolute left-[4%] top-[22%] h-5 w-5 text-white sm:h-7 sm:w-7"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span className="hero-twinkle absolute -right-2 bottom-[10%] h-3 w-3 rounded-full bg-white sm:h-4 sm:w-4" />
          <span className="absolute left-[12%] top-[72%] h-2 w-2 rounded-full bg-white/80" />
        </div>

        {/* Live 3D figurine */}
        <Me3D className="hero-stage" fallbackSrc={FALLBACK_SRC} />

        {/* Film grain */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-50"
          style={{
            backgroundImage: GRAIN_BACKGROUND,
            backgroundRepeat: 'repeat',
            backgroundSize: '200px 200px',
            opacity: 0.4,
          }}
        />

        {/* Brand and creator */}
        <div className="absolute left-4 top-6 z-[60] sm:left-8">
          <p
            className="text-xs font-semibold uppercase text-white"
            style={{ opacity: 0.9, letterSpacing: '0.18em' }}
          >
            TOONHUB
          </p>
          <p
            className="creator-name mt-2.5 text-[22px] uppercase leading-none text-white sm:mt-3 sm:text-[26px]"
            style={{ fontFamily: "'Anton', sans-serif", fontWeight: 400, letterSpacing: '0.02em' }}
          >
            Aaron Li
          </p>
          <p
            className="creator-meta mt-2 text-[9px] font-semibold uppercase leading-[1.35] text-white/80 sm:text-[10px]"
            style={{ letterSpacing: '0.16em' }}
          >
            11 years old · Born in Hong Kong
          </p>
          <p
            className="creator-interests mt-1.5 text-[9px] font-semibold uppercase leading-[1.35] text-white/70 sm:text-[10px]"
            style={{ letterSpacing: '0.16em' }}
          >
            <span className="text-white/45">Likes</span> Chess &amp; Brawl Stars
          </p>
        </div>

        {/* Personal edition stamp */}
        <div id="guide-edition" className="absolute right-4 top-6 z-[60] flex items-center gap-3 sm:right-8">
          <span
            className="hidden text-[10px] font-semibold uppercase text-white/80 sm:inline"
            style={{ letterSpacing: '0.18em' }}
          >
            Personal 3D edition
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-white/60 px-3 py-1.5 text-[10px] font-semibold uppercase text-white"
            style={{ letterSpacing: '0.16em', opacity: 0.95 }}
          >
            <Star size={11} strokeWidth={2.25} aria-hidden="true" />
            1 of 1
          </span>
        </div>

        {/* Copy and look controls */}
        <div className="absolute bottom-6 left-4 z-[60] max-w-[320px] sm:bottom-20 sm:left-24">
          <p
            className="mb-2 text-base font-bold uppercase tracking-widest text-white sm:mb-3 sm:text-[22px]"
            style={{ opacity: 0.95, letterSpacing: '0.02em' }}
          >
            TOONHUB FIGURINES
          </p>
          <p
            className="mb-4 hidden text-xs text-white sm:mb-5 sm:text-sm lg:block"
            style={{ opacity: 0.85, lineHeight: 1.6 }}
          >
            The artwork is stunning, shipped fully prepared. The finish is a vision, the 3D
            craft is flawless. Many thanks! Wishing you the win. Order now.
          </p>
          <div id="guide-controls" className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => navigate('prev')}
              aria-label="Previous look"
              className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-transparent text-white transition-[transform,background-color] duration-150 ease-out hover:[transform:scale(1.08)] hover:bg-[rgba(255,255,255,0.12)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:h-16 sm:w-16"
            >
              <ArrowLeft size={26} strokeWidth={2.25} />
            </button>
            <button
              type="button"
              onClick={() => navigate('next')}
              aria-label="Next look"
              className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-transparent text-white transition-[transform,background-color] duration-150 ease-out hover:[transform:scale(1.08)] hover:bg-[rgba(255,255,255,0.12)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:h-16 sm:w-16"
            >
              <ArrowRight size={26} strokeWidth={2.25} />
            </button>
          </div>
        </div>

        {/* Discover link */}
        <a
          id="guide-discover"
          href="https://elvis-leather-hills-bobby.trycloudflare.com/"
          className="group absolute bottom-6 right-4 z-[60] flex items-center gap-1.5 text-white no-underline opacity-95 transition-opacity duration-200 hover:opacity-100 sm:bottom-20 sm:right-10 sm:gap-3"
          style={{
            fontFamily: "'Anton', sans-serif",
            fontSize: 'clamp(20px, 4vw, 56px)',
            fontWeight: 400,
            letterSpacing: '-0.02em',
            lineHeight: 1,
            textTransform: 'uppercase',
          }}
        >
          DISCOVER IT
          <ArrowRight
            className="h-5 w-5 shrink-0 sm:h-8 sm:w-8"
            strokeWidth={2.25}
            aria-hidden="true"
          />
        </a>

        <GuideWidget
          activeIndex={activeIndex}
          busy={isAnimating}
          looks={GUIDE_LOOKS}
          onNextLook={() => navigate('next')}
          onPreviousLook={() => navigate('prev')}
          onSelectLook={selectLook}
        />
      </div>
    </div>
  );
}
