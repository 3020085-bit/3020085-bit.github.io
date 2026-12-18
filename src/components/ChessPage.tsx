import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { ArrowRight, ArrowUpRight, Lightbulb, RefreshCw, Sparkles, Trophy } from 'lucide-react';
import { Chessboard } from 'react-chessboard';
import type {
  ChessboardOptions,
  PieceDropHandlerArgs,
  PieceHandlerArgs,
} from 'react-chessboard';
import GuideWidget from './GuideWidget';
import { ZOMBIE_GAME_LABEL, ZOMBIE_GAME_URL } from '../siteInfo';
import {
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
  LICHESS_TRAINING_URL,
  fetchNextPuzzle,
  formatTheme,
  type ChessPuzzle,
  type Difficulty,
} from '../chess/puzzle';

type Phase = 'loading' | 'error' | 'playing' | 'solved';
type PromotionPiece = 'q' | 'r' | 'b' | 'n';

interface PendingPromotion {
  from: string;
  to: string;
}

const CORAL = '#F4845F';
const BOARD_LIGHT = '#F2E5D1';
const BOARD_DARK = '#557260';

const PROMOTION_PIECES: ReadonlyArray<{ piece: PromotionPiece; label: string }> = [
  { piece: 'q', label: 'Queen' },
  { piece: 'r', label: 'Rook' },
  { piece: 'b', label: 'Bishop' },
  { piece: 'n', label: 'Knight' },
];

function parseUci(uci: string) {
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length > 4 ? uci[4].toLowerCase() : undefined,
  };
}

export default function ChessPage() {
  const [difficulty, setDifficulty] = useState<Difficulty>(DEFAULT_DIFFICULTY);
  const [phase, setPhase] = useState<Phase>('loading');
  const [puzzle, setPuzzle] = useState<ChessPuzzle | null>(null);
  const [fen, setFen] = useState<string | null>(null);
  const [orientation, setOrientation] = useState<'white' | 'black'>('white');
  const [feedback, setFeedback] = useState('Finding a puzzle…');
  const [hintSquare, setHintSquare] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [opponentThinking, setOpponentThinking] = useState(false);
  const [solvedCount, setSolvedCount] = useState(0);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const phaseRef = useRef<Phase>('loading');
  const opponentThinkingRef = useRef(false);
  const pendingPromotionRef = useRef<PendingPromotion | null>(null);
  const gameRef = useRef<Chess | null>(null);
  const solutionRef = useRef<string[]>([]);
  const moveIndexRef = useRef(0);
  const playerColorRef = useRef<'w' | 'b'>('w');
  const lastPuzzleIdRef = useRef<string | null>(null);
  const loadTokenRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const replyTimerRef = useRef<number | null>(null);
  const guideTriggerRef = useRef<HTMLButtonElement | null>(null);
  const guideWasOpenRef = useRef(false);

  const updatePhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const updateOpponentThinking = useCallback((next: boolean) => {
    opponentThinkingRef.current = next;
    setOpponentThinking(next);
  }, []);

  const updatePendingPromotion = useCallback((next: PendingPromotion | null) => {
    pendingPromotionRef.current = next;
    setPendingPromotion(next);
  }, []);

  const clearReplyTimer = useCallback(() => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
  }, []);

  const finishSolved = useCallback(() => {
    if (phaseRef.current === 'solved') return;
    updateOpponentThinking(false);
    updatePendingPromotion(null);
    updatePhase('solved');
    setHintSquare(null);
    setFeedback('Solved — nice work!');
    setSolvedCount((count) => count + 1);
  }, [updateOpponentThinking, updatePendingPromotion, updatePhase]);

  const loadPuzzle = useCallback(
    async (level: Difficulty) => {
      loadTokenRef.current += 1;
      const token = loadTokenRef.current;
      abortRef.current?.abort();
      clearReplyTimer();
      const controller = new AbortController();
      abortRef.current = controller;

      updatePhase('loading');
      updateOpponentThinking(false);
      updatePendingPromotion(null);
      setHintSquare(null);
      setFeedback('Finding a puzzle…');
      setPuzzle(null);
      setFen(null);
      solutionRef.current = [];
      moveIndexRef.current = 0;

      try {
        const next = await fetchNextPuzzle(level, {
          signal: controller.signal,
          avoidId: lastPuzzleIdRef.current,
        });
        if (token !== loadTokenRef.current) return;

        const game = new Chess(next.fen);
        if (game.turn() !== next.playerColor) {
          throw new Error('Puzzle side to move does not match');
        }

        gameRef.current = game;
        solutionRef.current = next.solution;
        moveIndexRef.current = 0;
        playerColorRef.current = next.playerColor;
        lastPuzzleIdRef.current = next.id;
        setPuzzle(next);
        setFen(game.fen());
        setOrientation(next.playerColor === 'w' ? 'white' : 'black');
        setFeedback('Find the winning line.');
        updatePhase('playing');
      } catch {
        if (token !== loadTokenRef.current || controller.signal.aborted) return;
        updatePhase('error');
        setFeedback('');
      }
    },
    [clearReplyTimer, updateOpponentThinking, updatePendingPromotion, updatePhase],
  );

  useEffect(() => {
    void loadPuzzle(difficulty);
    return () => {
      loadTokenRef.current += 1;
      abortRef.current?.abort();
      clearReplyTimer();
    };
  }, [clearReplyTimer, difficulty, loadPuzzle]);

  useEffect(() => {
    if (guideWasOpenRef.current && !isGuideOpen) {
      guideTriggerRef.current?.focus({ preventScroll: true });
    }
    guideWasOpenRef.current = isGuideOpen;
  }, [isGuideOpen]);

  const requestHint = () => {
    if (
      phaseRef.current !== 'playing' ||
      opponentThinkingRef.current ||
      pendingPromotionRef.current
    ) {
      return;
    }
    const expected = solutionRef.current[moveIndexRef.current];
    if (!expected) return;
    setHintSquare(expected.slice(0, 2));
    setFeedback(`Hint: look at the piece on ${expected.slice(0, 2)}.`);
  };

  const attemptPlayerMove = (from: string, to: string, promotion?: PromotionPiece) => {
    const game = gameRef.current;
    if (!game || phaseRef.current !== 'playing' || opponentThinkingRef.current) {
      return false;
    }

    const expected = solutionRef.current[moveIndexRef.current];
    const candidate = `${from}${to}${promotion ?? ''}`.toLowerCase();

    if (!expected || candidate !== expected.toLowerCase()) {
      updatePendingPromotion(null);
      setFeedback('Not quite — try again.');
      return false;
    }

    try {
      game.move({ from, to, promotion });
    } catch {
      updatePendingPromotion(null);
      setFeedback('That move is not legal here. Try again.');
      return false;
    }

    updatePendingPromotion(null);
    setHintSquare(null);

    const nextIndex = moveIndexRef.current + 1;
    moveIndexRef.current = nextIndex;
    setFen(game.fen());

    if (nextIndex >= solutionRef.current.length) {
      finishSolved();
      return true;
    }

    const replyUci = solutionRef.current[nextIndex];
    const token = loadTokenRef.current;
    updateOpponentThinking(true);
    setFeedback('Good move. Watch the reply…');
    clearReplyTimer();

    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
      if (token !== loadTokenRef.current) return;

      const replyGame = gameRef.current;
      if (!replyGame) return;

      try {
        const reply = parseUci(replyUci);
        replyGame.move({
          from: reply.from,
          to: reply.to,
          promotion: reply.promotion,
        });
      } catch {
        updateOpponentThinking(false);
        updatePhase('error');
        setFeedback('');
        return;
      }

      const afterIndex = nextIndex + 1;
      moveIndexRef.current = afterIndex;
      setFen(replyGame.fen());
      updateOpponentThinking(false);

      if (afterIndex >= solutionRef.current.length) {
        finishSolved();
      } else {
        setFeedback('Your move.');
      }
    }, 400);

    return true;
  };

  const handlePieceDrop = ({
    piece,
    sourceSquare,
    targetSquare,
  }: PieceDropHandlerArgs) => {
    if (!targetSquare) return false;
    if (
      phaseRef.current !== 'playing' ||
      opponentThinkingRef.current ||
      pendingPromotionRef.current
    ) {
      return false;
    }
    if (piece.pieceType[0] !== playerColorRef.current) return false;

    const game = gameRef.current;
    if (!game || game.turn() !== playerColorRef.current) return false;

    const legalMoves = game
      .moves({ square: sourceSquare as Square, verbose: true })
      .filter((move) => move.to === targetSquare);
    if (legalMoves.length === 0) return false;

    if (legalMoves.some((move) => Boolean(move.promotion))) {
      updatePendingPromotion({ from: sourceSquare, to: targetSquare });
      setFeedback('Choose a piece to promote to.');
      return false;
    }

    return attemptPlayerMove(sourceSquare, targetSquare);
  };

  const canDragPiece = ({ isSparePiece, piece }: PieceHandlerArgs) => {
    if (isSparePiece) return false;
    if (
      phaseRef.current !== 'playing' ||
      opponentThinkingRef.current ||
      pendingPromotionRef.current
    ) {
      return false;
    }
    return piece.pieceType[0] === playerColorRef.current;
  };

  const choosePromotion = (piece: PromotionPiece) => {
    const pending = pendingPromotionRef.current;
    if (!pending) return;
    attemptPlayerMove(pending.from, pending.to, piece);
  };

  const cancelPromotion = () => {
    updatePendingPromotion(null);
    setFeedback('Pick a move on the board.');
  };

  const startNewPuzzle = () => {
    if (phaseRef.current === 'loading') return;
    void loadPuzzle(difficulty);
  };

  const boardOptions: ChessboardOptions | null =
    fen === null
      ? null
      : {
          id: 'puzzle-board',
          position: fen,
          boardOrientation: orientation,
          boardStyle: {
            borderRadius: '12px',
            overflow: 'hidden',
          },
          darkSquareStyle: { backgroundColor: BOARD_DARK },
          lightSquareStyle: { backgroundColor: BOARD_LIGHT },
          darkSquareNotationStyle: { color: 'rgba(246, 235, 221, 0.78)' },
          lightSquareNotationStyle: { color: 'rgba(21, 33, 24, 0.62)' },
          squareStyles: hintSquare
            ? {
                [hintSquare]: {
                  boxShadow: 'inset 0 0 0 4px rgba(244, 132, 95, 0.95)',
                },
              }
            : undefined,
          animationDurationInMs: 180,
          showNotation: true,
          allowDrawingArrows: false,
          allowDragOffBoard: false,
          canDragPiece,
          onPieceDrop: handlePieceDrop,
        };

  const isSolved = phase === 'solved';
  const isLoading = phase === 'loading';
  const sideLabel = puzzle?.playerColor === 'w' ? 'White' : 'Black';
  const hintDisabled =
    phase !== 'playing' || opponentThinking || pendingPromotion !== null;
  const newPuzzleDisabled =
    isLoading || opponentThinking || pendingPromotion !== null;

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden"
      style={{
        backgroundColor: CORAL,
        backgroundImage:
          'radial-gradient(circle at 80% 24%, rgba(247, 155, 127, 0.9) 0%, rgba(247, 155, 127, 0) 38%), radial-gradient(circle at 10% 84%, rgba(246, 235, 221, 0.16) 0%, rgba(246, 235, 221, 0) 30%)',
      }}
    >
      <header className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-wrap items-start justify-between gap-5 px-4 pt-6 sm:px-8 sm:pt-8">
        <div>
          <p
            className="text-xs font-semibold uppercase text-white"
            style={{ opacity: 0.9, letterSpacing: '0.18em' }}
          >
            TOONHUB
          </p>
          <p
            className="mt-2.5 text-[22px] uppercase leading-none text-white sm:mt-3 sm:text-[26px]"
            style={{
              fontFamily: "'Anton', sans-serif",
              fontWeight: 400,
              letterSpacing: '0.02em',
            }}
          >
            Aaron Li
          </p>
          <p
            className="mt-2 text-[9px] font-semibold uppercase leading-[1.35] text-white/80 sm:text-[10px]"
            style={{ letterSpacing: '0.16em' }}
          >
            11 years old · Born in Hong Kong
          </p>
          <p
            className="mt-1.5 text-[9px] font-semibold uppercase leading-[1.35] text-white/70 sm:text-[10px]"
            style={{ letterSpacing: '0.16em' }}
          >
            <span className="text-white/45">Likes</span> Chess &amp; Brawl Stars
          </p>
        </div>
        <div className="ml-auto flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-4">
          <a
            href={ZOMBIE_GAME_URL}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex shrink-0 items-center gap-1.5 text-[17px] uppercase leading-none text-white underline decoration-white/35 underline-offset-[6px] transition-colors duration-150 hover:text-[#F6EBDD] hover:decoration-[#F6EBDD] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none sm:text-[19px]"
            style={{ fontFamily: "'Anton', sans-serif", letterSpacing: '0.04em' }}
          >
            {ZOMBIE_GAME_LABEL}
            <ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <button
            ref={guideTriggerRef}
            type="button"
          onClick={() => setIsGuideOpen((open) => !open)}
          aria-label={
            isGuideOpen
              ? 'Close TOON, the AI site guide'
              : 'Open TOON, the AI site guide'
          }
          aria-expanded={isGuideOpen}
          aria-haspopup="dialog"
          className="flex h-11 shrink-0 cursor-pointer items-center gap-2.5 rounded-full border border-white/30 bg-[#111512]/90 py-1.5 pl-1.5 pr-4 text-white shadow-[0_14px_40px_rgba(0,0,0,0.22)] backdrop-blur-md transition-[transform,background-color] duration-200 ease-out hover:scale-[1.04] hover:bg-[#111512] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transform-none motion-reduce:transition-none"
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#F6EBDD] text-[#142118]">
            <Sparkles size={15} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="guide-launcher-full items-center gap-2">
            <span
              className="text-[10px] font-semibold uppercase leading-none"
              style={{ letterSpacing: '0.18em' }}
            >
              Ask Toon
            </span>
            <span
              className="rounded-full border border-white/15 px-1.5 py-0.5 text-[8px] font-semibold uppercase leading-none text-white/55"
              style={{ letterSpacing: '0.14em' }}
            >
              AI
            </span>
          </span>
          <span
            className="guide-launcher-compact text-[10px] font-semibold uppercase leading-none"
            style={{ letterSpacing: '0.16em' }}
            aria-hidden="true"
          >
            AI
          </span>
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-x-14 gap-y-8 px-4 pb-6 pt-8 sm:px-8 sm:pt-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:grid-rows-[auto_1fr] lg:pt-7">
        <section className="lg:col-start-1 lg:row-start-1">
          <p
            className="text-[10px] font-semibold uppercase text-white/70 sm:text-[11px]"
            style={{ letterSpacing: '0.22em' }}
          >
            Chess · Endless
          </p>
          <h1
            className="mt-4 text-[clamp(3.75rem,8vw,8.25rem)] uppercase leading-[0.82] text-white"
            style={{ fontFamily: "'Anton', sans-serif", fontWeight: 400 }}
          >
            <span className="block">Chess</span>
            <span className="block">Puzzles</span>
          </h1>
          <p className="mt-5 max-w-[30rem] text-base leading-relaxed text-white/85 sm:text-lg">
            Pick a level, find the winning line, and keep going.
          </p>

          <div className="mt-8 max-w-[34rem]">
            <div className="flex items-center justify-between gap-3">
              <h2
                className="text-[10px] font-semibold uppercase text-white/70 sm:text-[11px]"
                style={{ letterSpacing: '0.2em' }}
              >
                Difficulty
              </h2>
              <span
                className="text-[9px] font-semibold uppercase text-white/50 sm:text-[10px]"
                style={{ letterSpacing: '0.14em' }}
              >
                5 levels
              </span>
            </div>
            <div
              className="mt-3 flex flex-wrap gap-2"
              role="group"
              aria-label="Puzzle difficulty"
            >
              {DIFFICULTIES.map((option) => {
                const selected = difficulty === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    disabled={isLoading}
                    onClick={() => setDifficulty(option.id)}
                    className={
                      selected
                        ? 'cursor-pointer rounded-full border border-[#F6EBDD] bg-[#F6EBDD] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#142118] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none'
                        : 'cursor-pointer rounded-full border border-white/35 bg-white/[0.06] px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/90 transition-colors duration-150 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none'
                    }
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 max-w-[33rem] text-xs leading-relaxed text-white/60">
              Difficulty follows Lichess&apos;s easiest-to-hardest scale. Every
              puzzle shows its actual rating.
            </p>
          </div>
        </section>

        <section
          className="mx-auto w-full max-w-[540px] lg:col-start-2 lg:row-span-2 lg:row-start-1"
          data-puzzle-id={puzzle?.id}
          data-puzzle-phase={phase}
          data-difficulty={difficulty}
        >
          {isLoading ? (
            <div className="rounded-[26px] border border-white/15 bg-[#1A2C21] p-2.5 shadow-[0_30px_90px_rgba(22,36,28,0.35)] sm:p-3">
              <div className="flex aspect-square w-full flex-col items-center justify-center gap-4 rounded-[16px] bg-[#203327]">
                <span
                  className="h-9 w-9 animate-spin rounded-full border-2 border-white/20 border-t-[#F6EBDD] motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <p
                  className="text-[10px] font-semibold uppercase text-white/70"
                  style={{ letterSpacing: '0.2em' }}
                  role="status"
                  aria-live="polite"
                >
                  Finding a puzzle…
                </p>
              </div>
            </div>
          ) : phase === 'error' ? (
            <div
              className="flex aspect-square w-full flex-col items-center justify-center gap-4 rounded-[26px] border border-white/15 bg-[#1A2C21] p-6 text-center shadow-[0_30px_90px_rgba(22,36,28,0.35)]"
              role="alert"
            >
              <p
                className="text-[10px] font-semibold uppercase text-white/60"
                style={{ letterSpacing: '0.2em' }}
              >
                Puzzle unavailable
              </p>
              <p className="max-w-xs text-sm leading-relaxed text-white/85">
                Lichess didn&apos;t return a puzzle. Check your connection and
                try again.
              </p>
              <button
                type="button"
                onClick={() => void loadPuzzle(difficulty)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#F6EBDD] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#142118] transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
              >
                <RefreshCw size={14} strokeWidth={2.2} aria-hidden="true" />
                Try again
              </button>
            </div>
          ) : puzzle && boardOptions ? (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase text-white/90"
                  style={{ letterSpacing: '0.14em' }}
                >
                  Rating {puzzle.rating}
                </span>
                <span
                  className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase text-white/90"
                  style={{ letterSpacing: '0.14em' }}
                >
                  {sideLabel} to move
                </span>
                {puzzle.themes.slice(0, 3).map((theme) => (
                  <span
                    key={theme}
                    className="rounded-full border border-white/15 px-3 py-1.5 text-[10px] font-medium uppercase text-white/65"
                    style={{ letterSpacing: '0.12em' }}
                  >
                    {formatTheme(theme)}
                  </span>
                ))}
              </div>

              <div className="rounded-[26px] border border-white/15 bg-[#1A2C21] p-2.5 shadow-[0_30px_90px_rgba(22,36,28,0.35)] sm:p-3">
                <div className="relative aspect-square w-full overflow-hidden rounded-[16px]">
                  <Chessboard options={boardOptions} />

                  {pendingPromotion ? (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0B130E]/75 p-4 backdrop-blur-[2px]">
                      <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Choose a piece to promote to"
                        className="w-full max-w-[260px] rounded-2xl border border-white/15 bg-[#17271D] p-4 text-white shadow-2xl"
                      >
                        <p
                          className="text-center text-[10px] font-semibold uppercase text-white/65"
                          style={{ letterSpacing: '0.18em' }}
                        >
                          Promote to
                        </p>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          {PROMOTION_PIECES.map((option) => (
                            <button
                              key={option.piece}
                              type="button"
                              onClick={() => choosePromotion(option.piece)}
                              className="cursor-pointer rounded-full border border-white/20 bg-white/[0.06] px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/90 transition-colors duration-150 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={cancelPromotion}
                          className="mt-3 w-full cursor-pointer rounded-full px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50 transition-colors duration-150 hover:text-white/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <p
                    role="status"
                    aria-live="polite"
                    className="min-h-[1.5em] text-sm font-medium leading-relaxed text-white"
                  >
                    {feedback}
                  </p>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-3 py-1 text-[10px] font-semibold uppercase text-white/75"
                    style={{ letterSpacing: '0.14em' }}
                  >
                    <Trophy size={12} strokeWidth={2.2} aria-hidden="true" />
                    {solvedCount} solved
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={requestHint}
                    disabled={hintDisabled}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/35 bg-white/[0.06] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors duration-150 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
                  >
                    <Lightbulb size={14} strokeWidth={2.2} aria-hidden="true" />
                    Hint
                  </button>
                  <button
                    type="button"
                    onClick={startNewPuzzle}
                    disabled={newPuzzleDisabled}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#142118] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F6EBDD] transition-[transform,opacity] duration-150 hover:scale-[1.03] hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transform-none motion-reduce:transition-none"
                  >
                    {isSolved ? (
                      <ArrowRight size={14} strokeWidth={2.2} aria-hidden="true" />
                    ) : (
                      <RefreshCw size={14} strokeWidth={2.2} aria-hidden="true" />
                    )}
                    {isSolved ? 'Next puzzle' : 'New puzzle'}
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </section>

        <section className="max-w-[33rem] border-t border-white/20 pt-5 lg:col-start-1 lg:row-start-2 lg:self-end">
          <h2
            className="text-[10px] font-semibold uppercase text-white/65 sm:text-[11px]"
            style={{ letterSpacing: '0.2em' }}
          >
            How to play
          </h2>
          <ol className="mt-3 space-y-2 text-sm leading-relaxed text-white/85">
            <li>1. Choose a level and study the position.</li>
            <li>
              2. You play the side to move. Make the best move and the opponent
              replies automatically.
            </li>
            <li>
              3. Wrong moves snap back. Use Hint for the next piece, or New
              puzzle to skip ahead.
            </li>
          </ol>
        </section>
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-4 pb-24 pt-2 text-[10px] font-semibold uppercase text-white/60 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:pb-8">
        <a
          href={LICHESS_TRAINING_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-fit items-center gap-1.5 text-white/65 no-underline transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
          style={{ letterSpacing: '0.14em' }}
        >
          Puzzles from Lichess
          <ArrowUpRight size={13} strokeWidth={2.2} aria-hidden="true" />
        </a>
        <span style={{ letterSpacing: '0.14em' }}>Built by Aaron Li</span>
      </footer>

      <GuideWidget isOpen={isGuideOpen} onOpenChange={setIsGuideOpen} />
    </div>
  );
}
