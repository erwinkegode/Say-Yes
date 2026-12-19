import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, X, Music2 } from 'lucide-react';
import { isSynthTrack, sharedSynth } from '../lib/audioSynth';
import { isSafeHttpUrl, parseMusicEmbedUrl } from '../lib/urlCodec';
import { MusicSource, ThemeSpec } from '../types/proposal';

interface MusicButtonProps {
  musicType: MusicSource;
  customAudioUrl: string;
  theme: ThemeSpec;
  celebrationSignal?: number;
  scoped?: boolean;
}

export function MusicButton({
  musicType,
  customAudioUrl,
  theme,
  celebrationSignal = 0,
  scoped = false,
}: MusicButtonProps) {
  const [muted, setMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [embedOpen, setEmbedOpen] = useState(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const interactedRef = useRef(false);

  const parsedEmbed = musicType === 'embed' ? parseMusicEmbedUrl(customAudioUrl) : null;
  const hasMp3 = musicType === 'mp3' && isSafeHttpUrl(customAudioUrl);

  const stopAll = () => {
    sharedSynth.stop();
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    setIsPlaying(false);
  };

  const startActive = () => {
    if (musicType === 'none' || muted) return;
    if (isSynthTrack(musicType)) {
      if (audioElRef.current) audioElRef.current.pause();
      const ok = sharedSynth.start(musicType);
      setIsPlaying(ok);
    } else if (hasMp3) {
      sharedSynth.stop();
      if (!audioElRef.current) {
        const el = new Audio(customAudioUrl);
        el.loop = true;
        el.volume = 0.45;
        audioElRef.current = el;
      } else if (audioElRef.current.src !== customAudioUrl) {
        audioElRef.current.src = customAudioUrl;
      }
      audioElRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else if (parsedEmbed) {
      sharedSynth.stop();
      setEmbedOpen(true);
      setIsPlaying(true);
    }
  };

  // Stop or switch tracks cleanly when creator modifies music choice
  useEffect(() => {
    stopAll();
    if (musicType === 'none') {
      setEmbedOpen(false);
      return;
    }
    if (interactedRef.current && !muted && !scoped) {
      startActive();
    }
    return () => {
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [musicType, customAudioUrl]);

  // Handle browser autoplay restriction gracefully on first interaction (non-scoped mode)
  useEffect(() => {
    if (scoped || musicType === 'none') return;
    const handleFirstInteraction = () => {
      if (interactedRef.current) return;
      interactedRef.current = true;
      if (!muted && musicType !== 'embed') {
        startActive();
      }
    };
    window.addEventListener('pointerdown', handleFirstInteraction, { once: true, passive: true });
    window.addEventListener('keydown', handleFirstInteraction, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [musicType, customAudioUrl, muted, scoped]);

  // Play delicate celebration chime on Yes click
  useEffect(() => {
    if (celebrationSignal > 0 && !muted && musicType !== 'none') {
      sharedSynth.playCelebrationChime();
    }
  }, [celebrationSignal, muted, musicType]);

  // Cleanup audio element on unmount
  useEffect(() => {
    return () => {
      sharedSynth.stop();
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
    };
  }, []);

  if (musicType === 'none') return null;

  const toggleMusic = () => {
    interactedRef.current = true;
    if (musicType === 'embed') {
      setEmbedOpen((prev) => {
        const next = !prev;
        setIsPlaying(next);
        setMuted(!next);
        return next;
      });
      return;
    }

    if (isPlaying && !muted) {
      setMuted(true);
      stopAll();
    } else {
      setMuted(false);
      // Call directly inside click handler to satisfy autoplay policies
      if (isSynthTrack(musicType)) {
        const ok = sharedSynth.start(musicType);
        setIsPlaying(ok);
      } else if (hasMp3) {
        if (!audioElRef.current) {
          const el = new Audio(customAudioUrl);
          el.loop = true;
          el.volume = 0.45;
          audioElRef.current = el;
        }
        audioElRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    }
  };

  const posClass = scoped ? 'absolute bottom-3.5 right-3.5 z-30' : 'fixed bottom-5 right-5 z-50';
  const showMutedIcon = musicType === 'embed' ? !embedOpen : muted || !isPlaying;

  return (
    <>
      {parsedEmbed && embedOpen && !scoped && (
        <div
          className={`fixed bottom-20 right-5 z-50 w-[300px] max-w-[calc(100vw-2.5rem)] rounded-2xl overflow-hidden shadow-2xl border ${
            theme.isDark
              ? 'bg-[#1F132E] border-[#F25F8B]/30 text-[#FFF4F8]'
              : 'bg-white border-black/10 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between px-3 py-2 text-xs font-medium border-b border-black/10">
            <span className="flex items-center gap-1.5">
              <Music2 className="w-3.5 h-3.5" aria-hidden="true" />
              {parsedEmbed.provider === 'youtube' ? 'YouTube Audio' : 'Spotify Track'}
            </span>
            <button
              type="button"
              onClick={() => {
                setEmbedOpen(false);
                setIsPlaying(false);
                setMuted(true);
              }}
              aria-label="Close music player"
              className="p-1 rounded hover:bg-black/10 transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <iframe
            src={parsedEmbed.embedUrl}
            title="Proposal background music"
            width="100%"
            height={parsedEmbed.height}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="block border-0"
          />
        </div>
      )}

      <button
        type="button"
        onClick={toggleMusic}
        aria-label={showMutedIcon ? 'Play background music' : 'Mute background music'}
        title={showMutedIcon ? 'Play music' : 'Mute music'}
        className={`${posClass} min-w-[44px] min-h-[44px] w-11 h-11 rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${theme.floatingBtnClass}`}
      >
        {showMutedIcon ? (
          <VolumeX className="w-5 h-5" aria-hidden="true" />
        ) : (
          <Volume2 className="w-5 h-5" aria-hidden="true" />
        )}
      </button>
    </>
  );
}
