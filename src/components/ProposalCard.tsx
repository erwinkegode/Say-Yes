import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Heart, RotateCcw, Sparkles } from 'lucide-react';
import { THEMES } from '../data/presets';
import { submitProposalReply } from '../lib/proposalStore';
import { ProposalConfig } from '../types/proposal';
import { AmbientBackdrop } from './AmbientBackdrop';
import { MediaFrame } from './MediaFrame';
import { MusicButton } from './MusicButton';

const DODGE_UNLOCK_THRESHOLD = 30;

interface ConfirmationStep {
  kicker: string;
  title: string;
  body: (question: string) => string;
  yesChoice: string;
  continueChoice: string;
  bothAccept?: boolean;
}

const CONFIRMATION_STEPS: ConfirmationStep[] = [
  {
    kicker: 'Whoa, you caught it!',
    title: 'Are you sure?',
    body: () =>
      'Thirty heroic dodges later, you finally pinned down the button. Really, truly sure about saying no?',
    yesChoice: 'Actually, Yes!',
    continueChoice: 'Yes, I am sure',
  },
  {
    kicker: 'Double-check',
    title: 'Confirm your pick',
    body: () =>
      'Just verifying before we break the news to the mascot holding the rose. Want to lock that in?',
    yesChoice: 'Switch to Yes',
    continueChoice: 'Confirm "No"',
  },
  {
    kicker: 'Hold on a second',
    title: 'Think of the perks',
    body: () =>
      'Side effects of saying no may include missing great laughs, questionable jokes, and top-tier snacks.',
    yesChoice: 'Save the perks (Yes)',
    continueChoice: 'Still want "No"',
  },
  {
    kicker: 'Quick honesty check',
    title: 'Final gut feeling?',
    body: () =>
      'Deep down, zero overthinking, just vibes — are you genuinely trying to reject this masterpiece?',
    yesChoice: 'Caught me — Yes!',
    continueChoice: 'Triple-confirm "No"',
  },
  {
    kicker: 'Wait a minute...',
    title: 'Read the fine print',
    body: (q) =>
      `By clicking below, you are officially saying "No" to ever saying no to: "${q}"`,
    yesChoice: 'Okay fine, Yes!',
    continueChoice: 'Agree to the fine print',
  },
  {
    kicker: 'Plot twist complete',
    title: 'Wait — that means Yes!',
    body: (q) =>
      `Double negative accepted! So back to the real question: "${q}"`,
    yesChoice: 'Yes!!',
    continueChoice: 'No... wait, Yes!',
    bothAccept: true,
  },
];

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
  const isRecipient = mode === 'recipient';

  const [noAttempts, setNoAttempts] = useState(0);
  const [noPos, setNoPos] = useState<FloatingPos | null>(null);
  const [confirmStepIndex, setConfirmStepIndex] = useState<number | null>(null);
  const [confirmationRounds, setConfirmationRounds] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [celebrationSignal, setCelebrationSignal] = useState(0);
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const yesBtnRef = useRef<HTMLButtonElement | null>(null);
  const noBtnRef = useRef<HTMLButtonElement | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const replySentRef = useRef(false);

  const unlockedNo = noAttempts >= DODGE_UNLOCK_THRESHOLD;

  // Reset interactive state only when preview mode changes or theme resets
  useEffect(() => {
    setNoAttempts(0);
    setNoPos(null);
    setConfirmStepIndex(null);
    setConfirmationRounds(0);
    setAccepted(false);
    replySentRef.current = false;
  }, [config.theme, mode]);

  // Subtle 3D tilt following cursor on 3D themes
  useEffect(() => {
    if (!theme.is3D) {
      setCardTilt({ rx: 0, ry: 0 });
      return;
    }
    const handleMove = (e: PointerEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      const r = stage.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      setCardTilt({
        rx: Math.max(-5, Math.min(5, -ny * 4.5)),
        ry: Math.max(-6, Math.min(6, nx * 5.2)),
      });
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [theme.is3D]);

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
    if (noAttempts >= DODGE_UNLOCK_THRESHOLD) return;

    const nextCount = noAttempts + 1;

    // On dodge #30, stop running away and settle cleanly inside the card!
    if (nextCount >= DODGE_UNLOCK_THRESHOLD) {
      setNoAttempts(nextCount);
      setNoPos(null);
      return;
    }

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
    const padBottom = isScoped ? 58 : 78;

    const maxLeft = Math.max(padX, bounds.width - btnW - padX);
    const maxTop = Math.max(padTop, bounds.height - btnH - padBottom);

    const yesRect = yesEl
      ? yesEl.getBoundingClientRect()
      : {
          left: bounds.left + bounds.width / 2 - 60,
          right: bounds.left + bounds.width / 2 + 60,
          top: bounds.top + bounds.height / 2,
          bottom: bounds.top + bounds.height / 2 + 50,
        };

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

    setNoAttempts(nextCount);
    setNoPos({ left: Math.round(chosenLeft), top: Math.round(chosenTop) });
  }, [isScoped, noAttempts, noPos]);

  const recordAndAccept = useCallback(
    (roundsUsed: number) => {
      setConfirmStepIndex(null);
      setConfirmationRounds(roundsUsed);
      setAccepted(true);
      setNoPos(null);
      setCelebrationSignal((n) => n + 1);
      fireConfetti();

      // Send hidden dodge stats + confirmation rounds to creator's tracked Firestore card
      if (isRecipient && config.cardId && !replySentRef.current) {
        replySentRef.current = true;
        void submitProposalReply(config.cardId, noAttempts, roundsUsed);
      }
    },
    [config.cardId, fireConfetti, isRecipient, noAttempts],
  );

  const handleNoAction = () => {
    if (unlockedNo) {
      setConfirmationRounds(1);
      setConfirmStepIndex(0);
      return;
    }
    moveNoButton();
  };

  const handleContinueConfirmation = () => {
    if (confirmStepIndex === null) return;
    const current = CONFIRMATION_STEPS[confirmStepIndex];
    if (current.bothAccept || confirmStepIndex >= CONFIRMATION_STEPS.length - 1) {
      recordAndAccept(confirmationRounds);
      return;
    }
    const nextIdx = confirmStepIndex + 1;
    setConfirmationRounds(nextIdx + 1);
    setConfirmStepIndex(nextIdx);
  };

  const handleReset = () => {
    setAccepted(false);
    setNoAttempts(0);
    setNoPos(null);
    setConfirmStepIndex(null);
    setConfirmationRounds(0);
    replySentRef.current = false;
  };

  const cleanedPhrases = config.noPhrases.map((p) => p.trim()).filter(Boolean);
  const phrases = cleanedPhrases.length > 0 ? cleanedPhrases : ['No', 'Are you sure?'];
  const currentNoText = unlockedNo
    ? 'Fine... No'
    : noAttempts === 0
      ? phrases[0]
      : phrases[noAttempts % phrases.length];

  // Smooth bounded growth of the Yes button per dodge attempt
  const yesScale = Math.min(1 + Math.min(noAttempts, 12) * 0.065, isScoped ? 1.45 : 1.78);

  const previewAttemptSummary =
    noAttempts === 0
      ? 'Preview: 0 dodge attempts — instant yes!'
      : confirmationRounds > 0
        ? `Preview: ${noAttempts} dodges + ${confirmationRounds} confirmation step${confirmationRounds === 1 ? '' : 's'} (hidden from recipient)`
        : `Preview: ${noAttempts} dodge attempt${noAttempts === 1 ? '' : 's'} (hidden from recipient)`;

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

  const cardTransformStyle = theme.is3D
    ? {
        transform: `perspective(1100px) rotateX(${cardTilt.rx.toFixed(2)}deg) rotateY(${cardTilt.ry.toFixed(2)}deg)`,
        transition: 'transform 180ms ease-out',
      }
    : undefined;

  const activeConfirmStep =
    confirmStepIndex !== null ? CONFIRMATION_STEPS[confirmStepIndex] : null;

  const cardKey = accepted
    ? 'celebrate'
    : activeConfirmStep
      ? `confirm-${confirmStepIndex}`
      : 'ask';

  return (
    <div ref={stageRef} className={stageContainerClass}>
      <AmbientBackdrop
        themeId={config.theme}
        scoped={isScoped}
        celebrating={accepted}
      />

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
        key={cardKey}
        style={cardTransformStyle}
        className={`relative z-10 w-full ${
          isScoped ? 'max-w-[390px] p-6' : 'max-w-[460px] p-7 sm:p-9'
        } text-center anim-card-reveal ${theme.cardClass}`}
      >
        {!accepted && activeConfirmStep ? (
          <>
            <MediaFrame
              src={config.questionGif}
              alt="Playful confirmation illustration"
              theme={theme}
              mood="plead"
              reactionKey={confirmStepIndex ?? 0}
              sizeClass={isScoped ? 'w-36 h-36 sm:w-40 sm:h-40' : 'w-44 h-44 sm:w-48 sm:h-48'}
            />

            <div className="mt-5 space-y-2.5">
              <p className={theme.kickerClass}>{activeConfirmStep.kicker}</p>
              <h1
                className={`${theme.displayFontClass} ${
                  config.theme === 'retro' || config.theme === 'arcade3d'
                    ? 'text-lg sm:text-xl'
                    : 'text-2xl sm:text-3xl'
                } leading-tight text-balance ${theme.headingClass}`}
              >
                {activeConfirmStep.title}
              </h1>
              <p className={`text-sm sm:text-[15px] leading-relaxed ${theme.bodyTextClass}`}>
                {activeConfirmStep.body(config.question || 'Will you be my Valentine?')}
              </p>
            </div>

            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => recordAndAccept(confirmationRounds)}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] text-sm sm:text-base whitespace-nowrap transition-transform active:scale-95 cursor-pointer ${theme.yesBtnClass}`}
              >
                <Heart className="w-4 h-4 shrink-0" fill="currentColor" aria-hidden="true" />
                {activeConfirmStep.bothAccept
                  ? config.yesLabel || activeConfirmStep.yesChoice
                  : activeConfirmStep.yesChoice}
              </button>

              <button
                type="button"
                onClick={handleContinueConfirmation}
                className={`w-full sm:w-auto inline-flex items-center justify-center px-5 py-3 min-h-[46px] text-sm whitespace-nowrap transition-transform active:scale-95 cursor-pointer ${
                  activeConfirmStep.bothAccept ? theme.yesBtnClass : theme.noBtnClass
                }`}
              >
                {activeConfirmStep.continueChoice}
              </button>
            </div>
          </>
        ) : !accepted ? (
          <>
            <MediaFrame
              src={config.questionGif}
              alt={
                config.recipientName
                  ? `Cute illustration for ${config.recipientName}`
                  : 'Cute proposal illustration'
              }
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
                  config.theme === 'retro' || config.theme === 'arcade3d'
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
              {unlockedNo && (
                <p className={`text-xs pt-0.5 ${theme.mutedTextClass}`}>
                  Okay, you earned it. The button stopped moving.
                </p>
              )}
            </div>

            {/* Interactive Yes / No controls */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 min-h-[56px]">
              <button
                ref={yesBtnRef}
                type="button"
                onClick={() => recordAndAccept(confirmationRounds)}
                style={{ transform: `scale(${yesScale.toFixed(3)})` }}
                className={`inline-flex items-center justify-center gap-2 px-7 py-3 min-h-[46px] text-base whitespace-nowrap transition-transform duration-200 ease-out cursor-pointer ${theme.yesBtnClass}`}
              >
                <Heart className="w-4 h-4 shrink-0" fill="currentColor" aria-hidden="true" />
                {config.yesLabel || 'Yes!'}
              </button>

              {(!noPos || unlockedNo) && (
                <button
                  ref={noBtnRef}
                  type="button"
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse' && !unlockedNo) moveNoButton();
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNoAction();
                  }}
                  className={`inline-flex items-center justify-center px-6 py-3 min-h-[46px] text-base whitespace-nowrap transition-transform duration-150 cursor-pointer ${theme.noBtnClass}`}
                >
                  {currentNoText}
                </button>
              )}
            </div>

            {/* Creator preview helper ONLY — hidden from recipients */}
            {!isRecipient && (
              <div className="mt-5 flex items-center justify-center gap-3 text-xs">
                {noAttempts > 0 && (
                  <span className={`tabular-nums ${theme.mutedTextClass}`}>
                    Preview dodges: {noAttempts}/{DODGE_UNLOCK_THRESHOLD}
                  </span>
                )}
                {!unlockedNo && (
                  <button
                    type="button"
                    onClick={() => {
                      setNoAttempts(DODGE_UNLOCK_THRESHOLD);
                      setNoPos(null);
                    }}
                    className={`underline underline-offset-4 cursor-pointer transition-colors ${theme.cornerNoteClass}`}
                  >
                    Test 30-dodge twist
                  </button>
                )}
              </div>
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
                  config.theme === 'retro' || config.theme === 'arcade3d'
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

              <p
                className={`text-[15px] sm:text-base leading-relaxed max-w-prose mx-auto ${theme.bodyTextClass}`}
              >
                {config.celebrationNote}
              </p>

              {config.senderName.trim() && (
                <p className={`pt-1 text-sm font-semibold ${theme.accentTextClass}`}>
                  — {config.senderName.trim()}
                </p>
              )}
            </div>

            {/* Hide dodge attempts from recipients; show private summary only in Creator preview */}
            {!isRecipient ? (
              <div className={`mt-6 pt-4 border-t ${theme.dividerClass}`}>
                <p className={`text-xs font-medium tabular-nums ${theme.mutedTextClass}`}>
                  {previewAttemptSummary}
                </p>
              </div>
            ) : (
              config.cardId && (
                <div className={`mt-6 pt-4 border-t ${theme.dividerClass}`}>
                  <p className={`text-xs font-medium ${theme.mutedTextClass}`}>
                    Your &ldquo;Yes&rdquo; has been delivered to{' '}
                    {config.senderName.trim() || 'the sender'}.
                  </p>
                </div>
              )
            )}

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

      {/* Dodging "No" button rendered in floating viewport layer before dodge #30 */}
      {!accepted && !unlockedNo && activeConfirmStep === null && noPos && (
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
      {isRecipient && onCreateOwn && (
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
