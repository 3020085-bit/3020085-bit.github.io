import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { ArrowUp, ArrowUpRight, Sparkles, X } from 'lucide-react';
import {
  getGreeting,
  getGuideReply,
  type GuideAction,
  type GuideContext,
  type GuideHighlight,
  type GuideLink,
  type GuideLook,
} from '../guide/guideEngine';

interface GuideWidgetProps {
  activeIndex: number;
  busy: boolean;
  looks: readonly GuideLook[];
  onNextLook: () => void;
  onPreviousLook: () => void;
  onSelectLook: (index: number) => void;
}

interface GuideMessage {
  id: number;
  role: 'assistant' | 'user';
  text: string;
  chips?: string[];
  links?: GuideLink[];
}

const HIGHLIGHT_TARGETS: Record<GuideHighlight, string> = {
  controls: 'guide-controls',
  discover: 'guide-discover',
  edition: 'guide-edition',
};

const HIGHLIGHT_MS = 2200;
const THINKING_MS = 430;

export default function GuideWidget({
  activeIndex,
  busy,
  looks,
  onNextLook,
  onPreviousLook,
  onSelectLook,
}: GuideWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [messages, setMessages] = useState<GuideMessage[]>(() => {
    const greeting = getGreeting();
    return [
      {
        id: 0,
        role: 'assistant',
        text: greeting.text,
        chips: greeting.chips,
        links: greeting.links,
      },
    ];
  });

  const panelId = useId();
  const inputId = useId();
  const nextMessageId = useRef(1);
  const panelRef = useRef<HTMLElement | null>(null);
  const messagesRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const thinkingTimer = useRef<number | null>(null);
  const highlightTimers = useRef<Partial<Record<GuideHighlight, number>>>({});
  const contextRef = useRef<GuideContext>({ activeIndex, busy, looks });
  const actionsRef = useRef({ onNextLook, onPreviousLook, onSelectLook });

  contextRef.current = { activeIndex, busy, looks };
  actionsRef.current = { onNextLook, onPreviousLook, onSelectLook };

  const accent = looks[activeIndex]?.bg ?? '#F4845F';

  let lastAssistantIndex = -1;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === 'assistant') {
      lastAssistantIndex = index;
      break;
    }
  }

  const openGuide = () => {
    setIsOpen(true);
    window.requestAnimationFrame(() => {
      panelRef.current?.focus({ preventScroll: true });
    });
  };

  const closeGuide = (restoreFocus = true) => {
    setIsOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => launcherRef.current?.focus());
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        launcherRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const list = messagesRef.current;
    if (!list) return;
    list.scrollTop = list.scrollHeight;
  }, [messages, isThinking, isOpen]);

  useEffect(
    () => () => {
      if (thinkingTimer.current !== null) {
        window.clearTimeout(thinkingTimer.current);
      }
      for (const timer of Object.values(highlightTimers.current)) {
        if (timer !== undefined) window.clearTimeout(timer);
      }
    },
    [],
  );

  const pulseHighlight = (highlight: GuideHighlight) => {
    const element = document.getElementById(HIGHLIGHT_TARGETS[highlight]);
    if (!element) return;

    const previousTimer = highlightTimers.current[highlight];
    if (previousTimer !== undefined) window.clearTimeout(previousTimer);

    element.classList.remove('guide-highlight');
    // Restart the CSS animation if the same target was just highlighted.
    void element.offsetWidth;
    element.classList.add('guide-highlight');

    highlightTimers.current[highlight] = window.setTimeout(() => {
      element.classList.remove('guide-highlight');
      delete highlightTimers.current[highlight];
    }, HIGHLIGHT_MS);
  };

  const runAction = (action: GuideAction) => {
    if (action.type === 'step') {
      if (action.direction === 'next') {
        actionsRef.current.onNextLook();
      } else {
        actionsRef.current.onPreviousLook();
      }
      return;
    }
    actionsRef.current.onSelectLook(action.index);
  };

  const sendMessage = (rawInput: string) => {
    const text = rawInput.trim();
    if (!text || isThinking) return;

    setInput('');
    setMessages((previous) => [
      ...previous,
      { id: nextMessageId.current++, role: 'user', text },
    ]);
    setIsThinking(true);

    if (thinkingTimer.current !== null) {
      window.clearTimeout(thinkingTimer.current);
    }

    thinkingTimer.current = window.setTimeout(() => {
      const context = contextRef.current;
      const reply = getGuideReply(text, context);

      if (reply.action) runAction(reply.action);
      if (reply.highlight) pulseHighlight(reply.highlight);

      setMessages((previous) => [
        ...previous,
        {
          id: nextMessageId.current++,
          role: 'assistant',
          text: reply.text,
          chips: reply.chips,
          links: reply.links,
        },
      ]);
      setIsThinking(false);
      thinkingTimer.current = null;
    }, THINKING_MS);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="pointer-events-none absolute bottom-[54px] right-4 z-[70] flex flex-col items-end gap-3 sm:bottom-[148px] sm:right-10 sm:gap-4">
      {isOpen ? (
        <section
          id={panelId}
          ref={panelRef}
          role="dialog"
          aria-label="TOON, the AI site guide"
          tabIndex={-1}
          className="guide-panel pointer-events-auto relative flex flex-col overflow-hidden rounded-[26px] border border-white/15 text-white shadow-[0_28px_90px_rgba(0,0,0,0.38)] outline-none backdrop-blur-xl"
          style={{
            backgroundColor: '#111512',
            background:
              'linear-gradient(155deg, rgba(25, 30, 25, 0.97) 0%, rgba(13, 16, 13, 0.97) 55%, rgba(10, 12, 10, 0.98) 100%)',
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px"
            style={{
              background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
            }}
          />

          <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#111511] shadow-[0_0_24px_rgba(255,255,255,0.14)]"
              style={{
                backgroundColor: accent,
                transition: 'background-color 650ms cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            >
              <Sparkles size={16} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className="text-[20px] uppercase leading-none"
                  style={{ fontFamily: "'Anton', sans-serif", letterSpacing: '0.02em' }}
                >
                  Toon
                </span>
                <span
                  className="rounded-full border border-white/15 px-1.5 py-0.5 text-[8px] font-semibold uppercase leading-none text-white/55"
                  style={{ letterSpacing: '0.16em' }}
                >
                  AI guide
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-none text-white/45">
                On-device · knows this site
              </p>
            </div>
            <button
              type="button"
              onClick={() => closeGuide()}
              aria-label="Close TOON site guide"
              className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full border border-white/10 bg-white/[0.05] text-white/65 transition-colors duration-150 hover:bg-white/[0.12] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
            >
              <X size={15} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </header>

          <div
            ref={messagesRef}
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            aria-label="Conversation with TOON"
            className="guide-scroll min-h-0 flex-auto space-y-3 overflow-y-auto px-4 py-4"
          >
            {messages.map((message, index) => {
              const isAssistant = message.role === 'assistant';
              const isLatestAssistant = isAssistant && index === lastAssistantIndex;

              return (
                <div
                  key={message.id}
                  className={isAssistant ? 'flex flex-col items-start' : 'flex flex-col items-end'}
                >
                  <div
                    className={
                      isAssistant
                        ? 'max-w-[92%] whitespace-pre-line rounded-[18px] rounded-bl-[6px] border border-white/10 bg-white/[0.065] px-3.5 py-2.5 text-[13px] leading-[1.55] text-white/90'
                        : 'max-w-[86%] whitespace-pre-line rounded-[18px] rounded-br-[6px] bg-white px-3.5 py-2.5 text-[13px] leading-[1.5] text-[#151515]'
                    }
                  >
                    {message.text}
                  </div>

                  {isAssistant && message.links?.length ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {message.links.map((link) => (
                        <a
                          key={link.href}
                          href={link.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[11px] font-medium text-white/90 no-underline transition-colors duration-150 hover:bg-white/[0.11] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
                        >
                          {link.label}
                          <ArrowUpRight size={12} strokeWidth={2.2} aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  ) : null}

                  {isLatestAssistant && !isThinking && message.chips?.length ? (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {message.chips.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => sendMessage(chip)}
                          className="cursor-pointer rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-left text-[11px] font-medium leading-tight text-white/80 transition-colors duration-150 hover:border-white/30 hover:bg-white/[0.1] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}

            {isThinking ? (
              <div className="flex items-center gap-2.5" role="status" aria-label="TOON is responding">
                <span
                  className="grid h-7 w-7 place-items-center rounded-full text-[#111511]"
                  style={{ backgroundColor: accent }}
                >
                  <Sparkles size={12} strokeWidth={2.2} aria-hidden="true" />
                </span>
                <span className="flex items-center gap-1 rounded-[16px] rounded-bl-[6px] border border-white/10 bg-white/[0.065] px-3 py-3">
                  <span className="guide-typing-dot" />
                  <span className="guide-typing-dot" style={{ animationDelay: '140ms' }} />
                  <span className="guide-typing-dot" style={{ animationDelay: '280ms' }} />
                </span>
              </div>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} className="border-t border-white/10 p-3">
            <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.055] py-1.5 pl-3.5 pr-1.5 transition-colors duration-150 focus-within:border-white/35 motion-reduce:transition-none">
              <label htmlFor={inputId} className="sr-only">
                Ask TOON about this site
              </label>
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                disabled={isThinking}
                maxLength={240}
                autoComplete="off"
                spellCheck={false}
                placeholder="Ask about the 3D me…"
                className="min-w-0 flex-1 bg-transparent py-1.5 text-[13px] text-white placeholder:text-white/35 focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={!input.trim() || isThinking}
                className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-xl text-[#111511] transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-25 motion-reduce:transition-none"
                style={{
                  backgroundColor: accent,
                  transition: 'background-color 650ms cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              >
                <ArrowUp size={15} strokeWidth={2.4} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 px-1 text-[10px] leading-none text-white/35">
              TOON runs on this device and only knows this site.
            </p>
          </form>
        </section>
      ) : null}

      <button
        ref={launcherRef}
        type="button"
        onClick={() => (isOpen ? closeGuide(false) : openGuide())}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        aria-haspopup="dialog"
        aria-label={isOpen ? 'Close TOON, the AI site guide' : 'Open TOON, the AI site guide'}
        className="guide-launcher pointer-events-auto flex h-11 cursor-pointer items-center gap-2.5 rounded-full border border-white/30 bg-[#111512]/90 py-1.5 pl-1.5 pr-4 text-white shadow-[0_14px_40px_rgba(0,0,0,0.22)] backdrop-blur-md transition-[transform,background-color] duration-200 ease-out hover:scale-[1.04] hover:bg-[#111512] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transform-none motion-reduce:transition-none"
      >
        <span className="relative">
          <span
            className="grid h-8 w-8 place-items-center rounded-full text-[#111511]"
            style={{
              backgroundColor: accent,
              transition: 'background-color 650ms cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            <Sparkles size={15} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span
            aria-hidden="true"
            className="guide-beacon absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full"
            style={{ backgroundColor: accent }}
          />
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
  );
}
