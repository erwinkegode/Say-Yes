import { useEffect, useState } from 'react';
import { Heart, PartyPopper } from 'lucide-react';
import { ThemeSpec } from '../types/proposal';

interface MediaFrameProps {
  src: string;
  alt: string;
  theme: ThemeSpec;
  mood: 'plead' | 'celebrate';
  reactionKey?: number;
  sizeClass?: string;
}

export function MediaFrame({
  src,
  alt,
  theme,
  mood,
  reactionKey = 0,
  sizeClass = 'w-52 h-52 sm:w-60 sm:h-60',
}: MediaFrameProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const animClass =
    mood === 'celebrate'
      ? 'anim-mascot-celebrate'
      : reactionKey > 0
        ? 'anim-mascot-plead'
        : 'anim-mascot-idle';

  return (
    <div
      className={`relative mx-auto overflow-hidden ${sizeClass} ${theme.mediaFrameClass} flex items-center justify-center`}
    >
      {!failed && src ? (
        <img
          key={`${src}-${reactionKey}`}
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover select-none ${animClass}`}
          draggable={false}
        />
      ) : (
        <div
          className={`w-full h-full flex flex-col items-center justify-center gap-3 p-4 text-center ${animClass}`}
        >
          {mood === 'celebrate' ? (
            <PartyPopper className={`w-12 h-12 ${theme.accentTextClass}`} aria-hidden="true" />
          ) : (
            <Heart
              className={`w-12 h-12 ${theme.accentTextClass}`}
              fill="currentColor"
              aria-hidden="true"
            />
          )}
          <span className={`text-xs font-medium leading-snug ${theme.mutedTextClass}`}>
            {mood === 'celebrate' ? 'Celebration ready' : 'Cute image preview'}
          </span>
        </div>
      )}
    </div>
  );
}
