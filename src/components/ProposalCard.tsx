import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Heart, RotateCcw, Sparkles } from 'lucide-react';
import { THEMES } from '../data/presets';
import { ProposalConfig } from '../types/proposal';
import { AmbientBackdrop } from './AmbientBackdrop';
import { MediaFrame } from './MediaFrame';
import { MusicButton } from './MusicButton';

interface ProposalCardProps {
  config: ProposalConfig;
  mode: 'recipient' | 'fullscreen-preview' | 'embedded-preview';
  onExitPreview?: () => void;
  onCreateOwn?: () => void;
}

interface FloatingPos {
  left: number;
  top: number;
}

export function ProposalCard({
  config,
  mode,
  onExitPreview,
  onCreateOwn,
}: ProposalCardProps) {
  const theme = THEMES[config.theme];
  const isScoped = mode === 'embedded-preview';

  const [noAttempts, setNoAttempts] = useState(0);
  const [noPos, setNoPos] = useState<FloatingPos | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [celebrationSignal, setCelebrationSignal] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const yesBtnRef = useRef<HTMLButtonElement | null>(null);
  const noBtnRef = useRef<HTMLButtonElement | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Reset interactive state gently whenever question/theme resets in preview
  useEffect(() => {
    setNoAttempts(0);
    setNoPos(null);
    setAccepted(false);
  }, [config.theme, config.relationship, mode]);

  const fireConfetti = useCallback(() => {
    const colors = theme.confettiColors;

    if (isScoped && confettiCanvasRef.current) {
      const scopedConfetti = confetti.create(confettiCanvasRef.current, {
        resize: true,
        useWorker: true,
      });
      void scopedConfetti({
        particleCount: 80,
        spread: 72,
        origin: { y: 0.6 },
        colors,
      });
      window.setTimeout(() => {
        void scopedConfetti({
          particleCount: 45,
          spread: 90,
          origin: { x: 0.2, y: 0.65 },
          colors,
        });
      }, 200);
      return;
    }

    // Full-screen multi-burst confetti celebration
    void confetti({
      particleCount: 120,
      spread: 82,
      startVelocity: 42,
      origin: { y: 0.62 },
      colors,
    });
    window.setTimeout(() => {
      void confetti({
        particleCount: 70,
        angle: 60,
        spread: 68,
        origin: { x: 0, y: 0.68 },
        colors,
      });
    }, 220);
    window.setTimeout(() => {
      void confetti({
        particleCount: 70,
        angle: 120,
        spread: 68,
        origin: { x: 1, y: 0.68 },
        colors,
      });
    }, 380);
  }, [isScoped, theme.confettiColors]);

  const moveNoButton = useCallback(() => {
    const noEl = noBtnRef.current;
    const yesEl = yesBtnRef.current;
    if (!noEl) return;

    const btnRect = noEl.getBoundingClientRect();
    const btnW = Math.max(btnRect.width, 112);
    const btnH = Math.max(btnRect.height, 46);

    const bounds =
      isScoped && stageRef.current
        ? stageRef.current.getBoundingClientRect()
        : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };

    const padX = isScoped ? 16 : 20;
    const padTop = isScoped ? 16 : 24;
    const padBottom = isScoped ? 58 : 78; // keep clear of floating music button

    const maxLeft = Math.max(padX, bounds.width - btnW - padX);
    const maxTop = Math.max(padTop, bounds.height - btnH - padBottom);

    // Compute Yes button rect in the same coordinate space
    const yesRect = yesEl
      ? yesEl.getBoundingClientRect()
      : { left: bounds.left + bounds.width / 2 - 60, right: bounds.left + bounds.width / 2 + 60, top: bounds.top + bounds.height / 2, bottom: bounds.top + bounds.height / 2 + 50 };

    const yLeft = yesRect.left - bounds.left - 20;
    const yRight = yesRect.right - bounds.left + 20;
    const yTop = yesRect.top - bounds.top - 20;
    const yBottom = yesRect.bottom - bounds.top + 20;

    let chosenLeft = padX;
    let chosenTop = padTop;

    for (let i = 0; i < 40; i++) {
      const candLeft = padX + Math.random() * Math.max(10, maxLeft - padX);
      const candTop = padTop + Math.random() * Math.max(10, maxTop - padTop);

      const overlapsYes = !(
        candLeft + btnW < yLeft ||
        candLeft > yRight ||
        candTop + btnH < yTop ||
        candTop > yBottom
      );

      // Also avoid jumping to practically the same spot twice
      const tooCloseToPrev =
        noPos !== null && Math.hypot(candLeft - noPos.left, candTop - noPos.top) < 64;

      if (!overlapsYes && !tooCloseToPrev) {
        chosenLeft = candLeft;
        chosenTop = candTop;
        break;
      }
      if (!overlapsYes) {
        chosenLeft = candLeft;
        chosenTop = candTop;
      }
    }

    setNoAttempts((prev) => prev + 1);
    setNoPos({ left: Math.round(chosenLeft), top: Math.round(chosenTop) });
  }, [isScoped, noPos]);

  const handleYes = () => {
    setAccepted(true);
    setNoPos(null);
    setCelebrationSignal((n) => n + 1);
    fireConfetti();
  };

  const handleReset = () => {
    setAccepted(false);
    setNoAttempts(0);
    setNoPos(null);
  };

  const cleanedPhrases = config.noPhrases.map((p) => p.trim()).filter(Boolean);
  const phrases = cleanedPhrases.length > 0 ? cleanedPhrases : ['No', 'Are you sure?'];
  const currentNoText =
    noAttempts === 0 ? phrases[0] : phrases[noAttempts % phrases.length];

  // Smooth bounded growth of the Yes button per dodge attempt
  const yesScale = Math.min(1 + noAttempts * 0.095, isScoped ? 1.48 : 1.85);

  const attemptMessage =
    noAttempts === 0
      ? '0 tries to say no — an instant yes!'
      : noAttempts === 1
        ? 'It only took 1 playful dodge before saying yes.'
        : `After ${noAttempts} playful tries to click "No", love still won.`;

  const stageContainerClass = isScoped
    ? `relative w-full min-h-[540px] lg:min-h-[600px] rounded-[24px] overflow-hidden flex items-center justify-center p-6 ${theme.pageBgClass} ${theme.bodyFontClass}`
    : `relative min-h-screen w-full overflow-hidden flex items-center justify-center p-5 sm:p-8 ${theme.pageBgClass} ${theme.bodyFontClass}`;

  const noButtonInlineStyle = noPos
    ? ({
        position: isScoped ? 'absolute' : 'fixed',
        left: `${noPos.left}px`,
        top: `${noPos.top}px`,
        zIndex: 40,
      } as const)
    : undefined;

  return (
    <div ref={stageRef} className={stageContainerClass}>
      <AmbientBackdrop themeId={config.theme} scoped={isScoped} />

      {isScoped && (
        <canvas
          ref={confettiCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full z-30"
        />
      )}

      {/* Optional top-left exit button for fullscreen preview */}
      {mode === 'fullscreen-preview' && onExitPreview && (
        <button
          type="button"
          onClick={onExitPreview}
          className={`fixed top-5 left-5 z-50 inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-sm font-medium whitespace-nowrap transition-transform active:scale-95 ${theme.floatingBtnClass}`}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Editor
        </button>
      )}

      {/* Main Proposal Card */}
      <main
        key={accepted ? 'celebrate' : 'ask'}
        className={`relative z-10 w-full ${
          isScoped ? 'max-w-[390px] p-6' : 'max-w-[460px] p-7 sm:p-9'
        } text-center anim-card-reveal ${theme.cardClass}`}
      >
        {!accepted ? (
          <>
            <MediaFrame
              src={config.questionGif}
              alt={config.recipientName ? `Cute illustration for ${config.recipientName}` : 'Cute proposal illustration'}
              theme={theme}
              mood="plead"
              reactionKey={noAttempts}
              sizeClass={isScoped ? 'w-44 h-44 sm:w-48 sm:h-48' : 'w-52 h-52 sm:w-60 sm:h-60'}
            />

            <div className="mt-5 space-y-2">
              {config.recipientName.trim() && (
                <p className={theme.kickerClass}>For {config.recipientName.trim()}</p>
              )}
              <h1
                className={`${theme.displayFontClass} ${
                  config.theme === 'retro'
                    ? isScoped
                      ? 'text-lg sm:text-xl'
                      : 'text-xl sm:text-2xl'
                    : isScoped
                      ? 'text-2xl sm:text-[28px]'
                      : 'text-[28px] sm:text-[34px]'
                } leading-tight text-balance ${theme.headingClass}`}
              >
                {config.question || 'Will you be my Valentine?'}
              </h1>
            </div>

            {/* Interactive Yes / No controls */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 min-h-[56px]">
              <button
                ref={yesBtnRef}
                type="button"
                onClick={handleYes}
                style={{ transform: `scale(${yesScale.toFixed(3)})` }}
                className={`inline-flex items-center justify-center gap-2 px-7 py-3 min-h-[46px] text-base whitespace-nowrap transition-transform duration-200 ease-out cursor-pointer ${theme.yesBtnClass}`}
              >
                <Heart className="w-4 h-4 shrink-0" fill="currentColor" aria-hidden="true" />
                {config.yesLabel || 'Yes!'}
              </button>

              {!noPos && (
                <button
                  ref={noBtnRef}
                  type="button"
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') moveNoButton();
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    moveNoButton();
                  }}
                  className={`inline-flex items-center justify-center px-6 py-3 min-h-[46px] text-base whitespace-nowrap transition-transform duration-150 cursor-pointer ${theme.noBtnClass}`}
                >
                  {currentNoText}
                </button>
              )}
            </div>

            {noAttempts > 0 && (
              <p className={`mt-5 text-xs tabular-nums ${theme.mutedTextClass}`}>
                Dodge attempts: {noAttempts}
              </p>
            )}
          </>
        ) : (
          <>
            <MediaFrame
              src={config.celebrationGif}
              alt="Joyful celebration illustration"
              theme={theme}
              mood="celebrate"
              sizeClass={isScoped ? 'w-44 h-44 sm:w-48 sm:h-48' : 'w-52 h-52 sm:w-60 sm:h-60'}
            />

            <div className="mt-5 space-y-2.5">
              <h1
                className={`${theme.displayFontClass} ${
                  config.theme === 'retro'
                    ? isScoped
                      ? 'text-lg sm:text-xl'
                      : 'text-xl sm:text-2xl'
                    : isScoped
                      ? 'text-2xl sm:text-[28px]'
                      : 'text-[28px] sm:text-[34px]'
                } leading-tight text-balance ${theme.headingClass}`}
              >
                {config.celebrationTitle || 'Yay! You said yes!'}
              </h1>

              <p className={`text-[15px] sm:text-base leading-relaxed max-w-prose mx-auto ${theme.bodyTextClass}`}>
                {config.celebrationNote}
              </p>

              {config.senderName.trim() && (
                <p className={`pt-1 text-sm font-semibold ${theme.accentTextClass}`}>
                  — {config.senderName.trim()}
                </p>
              )}
            </div>

            <div className={`mt-6 pt-4 border-t ${theme.dividerClass}`}>
              <p className={`text-xs font-medium tabular-nums ${theme.mutedTextClass}`}>
                {attemptMessage}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={fireConfetti}
                className={`inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] text-sm whitespace-nowrap transition-transform active:scale-95 cursor-pointer ${theme.yesBtnClass}`}
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                Replay Confetti
              </button>
              <button
                type="button"
                onClick={handleReset}
                className={`inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] text-sm whitespace-nowrap transition-transform active:scale-95 cursor-pointer ${theme.noBtnClass}`}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Ask Again
              </button>
            </div>
          </>
        )}
      </main>

      {/* Dodging "No" button rendered in floating viewport layer after first dodge */}
      {!accepted && noPos && (
        <button
          ref={noBtnRef}
          type="button"
          style={noButtonInlineStyle}
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') moveNoButton();
          }}
          onClick={(e) => {
            e.preventDefault();
            moveNoButton();
          }}
          className={`inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] text-sm sm:text-base whitespace-nowrap transition-[left,top,transform] duration-150 ease-out cursor-pointer max-w-[85vw] truncate ${theme.noBtnClass}`}
        >
          {currentNoText}
        </button>
      )}

      {/* Unobtrusive "Create your own" link in Recipient Mode */}
      {mode === 'recipient' && onCreateOwn && (
        <button
          type="button"
          onClick={onCreateOwn}
          className={`fixed bottom-5 left-5 z-40 text-xs font-medium underline underline-offset-4 transition-colors py-2 cursor-pointer ${theme.cornerNoteClass}`}
        >
          Make your own card
        </button>
      )}

      {/* Floating mute/unmute music toggle */}
      <MusicButton
        musicType={config.musicType}
        customAudioUrl={config.customAudioUrl}
        theme={theme}
        celebrationSignal={celebrationSignal}
        scoped={isScoped}
      />
    </div>
  );
}
