import type { CSSProperties } from 'react';
import { ThemeId } from '../types/proposal';
import { ThreeBackdrop } from './ThreeBackdrop';

interface AmbientBackdropProps {
  themeId: ThemeId;
  scoped?: boolean;
  celebrating?: boolean;
}

const HEART_ITEMS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 7.4 + 2) % 96}%`,
  size: 16 + (i % 4) * 7,
  dur: `${10 + (i % 5) * 2.4}s`,
  delay: `${i * -1.3}s`,
  drift: `${i % 2 === 0 ? 22 : -22}px`,
  glyph: i % 3 === 0 ? '♡' : '♥',
  opacity: i % 2 === 0 ? 0.36 : 0.24,
}));

const STAR_ITEMS = Array.from({ length: 30 }, (_, i) => ({
  left: `${(i * 31 + 5) % 98}%`,
  top: `${(i * 19 + 4) % 96}%`,
  size: 2 + (i % 3) * 1.5,
  dur: `${2.6 + (i % 4) * 0.9}s`,
  delay: `${i * -0.45}s`,
  color: i % 5 === 0 ? '#F787AA' : i % 7 === 0 ? '#F9DF9F' : '#FCE7F3',
}));

const PETAL_ITEMS = Array.from({ length: 12 }, (_, i) => ({
  left: `${(i * 8.6 + 3) % 96}%`,
  w: 9 + (i % 3) * 3,
  h: 14 + (i % 3) * 4,
  dur: `${13 + (i % 4) * 2.8}s`,
  delay: `${i * -1.8}s`,
  drift: `${i % 2 === 0 ? 44 : -38}px`,
  color: i % 2 === 0 ? 'rgba(201, 169, 106, 0.36)' : 'rgba(232, 212, 180, 0.5)',
}));

const PARTY_ITEMS = [
  { left: '7%', top: '12%', emoji: '🎉', size: 26, dur: '4.1s', delay: '0s' },
  { left: '88%', top: '14%', emoji: '🎈', size: 28, dur: '4.8s', delay: '-1.2s' },
  { left: '12%', top: '76%', emoji: '🎊', size: 24, dur: '3.9s', delay: '-0.8s' },
  { left: '86%', top: '72%', emoji: '⭐', size: 22, dur: '4.4s', delay: '-2.1s' },
  { left: '22%', top: '26%', emoji: '✨', size: 20, dur: '3.5s', delay: '-1.6s' },
  { left: '77%', top: '31%', emoji: '💛', size: 20, dur: '4.6s', delay: '-0.4s' },
  { left: '5%', top: '46%', emoji: '🌟', size: 18, dur: '4.2s', delay: '-2.4s' },
  { left: '92%', top: '48%', emoji: '🥳', size: 24, dur: '4.9s', delay: '-1.5s' },
  { left: '34%', top: '86%', emoji: '✨', size: 18, dur: '3.7s', delay: '-0.9s' },
  { left: '66%', top: '84%', emoji: '🎈', size: 22, dur: '4.5s', delay: '-1.9s' },
];

const RETRO_BLOCKS = [
  { left: '8%', top: '14%', color: '#FF3B9A', size: 14 },
  { left: '89%', top: '18%', color: '#C8FF4D', size: 16 },
  { left: '12%', top: '80%', color: '#1D4ED8', size: 12 },
  { left: '84%', top: '78%', color: '#FFEB3B', size: 16 },
  { left: '6%', top: '48%', color: '#111827', size: 10 },
  { left: '92%', top: '52%', color: '#FF3B9A', size: 12 },
  { left: '25%', top: '10%', color: '#1D4ED8', size: 10 },
  { left: '72%', top: '88%', color: '#C8FF4D', size: 14 },
];

export function AmbientBackdrop({
  themeId,
  scoped = false,
  celebrating = false,
}: AmbientBackdropProps) {
  if (themeId === 'crystal3d' || themeId === 'sunset3d' || themeId === 'arcade3d') {
    return (
      <ThreeBackdrop themeId={themeId} scoped={scoped} celebrating={celebrating} />
    );
  }

  const positionClass = scoped ? 'absolute inset-0' : 'fixed inset-0';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none ${positionClass} overflow-hidden select-none z-0`}
    >
      {themeId === 'kawaii' &&
        HEART_ITEMS.map((item, idx) => {
          const style: CSSProperties = {
            left: item.left,
            fontSize: `${item.size}px`,
            ['--dur' as string]: item.dur,
            ['--delay' as string]: item.delay,
            ['--drift-x' as string]: item.drift,
            ['--item-opacity' as string]: item.opacity,
          };
          return (
            <span
              key={idx}
              className="absolute -bottom-10 text-[#E14D79] anim-float-up"
              style={style}
            >
              {item.glyph}
            </span>
          );
        })}

      {themeId === 'midnight' && (
        <>
          <div className="absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-[#F25F8B]/14 blur-3xl" />
          <div className="absolute -bottom-24 right-1/4 w-96 h-96 rounded-full bg-[#7C3AED]/16 blur-3xl" />
          {STAR_ITEMS.map((item, idx) => {
            const style: CSSProperties = {
              left: item.left,
              top: item.top,
              width: `${item.size}px`,
              height: `${item.size}px`,
              backgroundColor: item.color,
              ['--dur' as string]: item.dur,
              ['--delay' as string]: item.delay,
            };
            return (
              <span
                key={idx}
                className="absolute rounded-full anim-twinkle"
                style={style}
              />
            );
          })}
        </>
      )}

      {themeId === 'retro' &&
        RETRO_BLOCKS.map((blk, idx) => (
          <span
            key={idx}
            className="absolute border-2 border-[#111827] anim-party-bob"
            style={{
              left: blk.left,
              top: blk.top,
              width: `${blk.size}px`,
              height: `${blk.size}px`,
              backgroundColor: blk.color,
              ['--dur' as string]: `${3.6 + (idx % 3) * 0.7}s`,
              ['--delay' as string]: `${idx * -0.5}s`,
            }}
          />
        ))}

      {themeId === 'minimal' &&
        PETAL_ITEMS.map((petal, idx) => {
          const style: CSSProperties = {
            left: petal.left,
            width: `${petal.w}px`,
            height: `${petal.h}px`,
            backgroundColor: petal.color,
            borderRadius: '60% 40% 60% 40%',
            ['--dur' as string]: petal.dur,
            ['--delay' as string]: petal.delay,
            ['--drift-x' as string]: petal.drift,
            ['--item-opacity' as string]: 0.55,
          };
          return (
            <span
              key={idx}
              className="absolute -top-8 anim-drift-petal"
              style={style}
            />
          );
        })}

      {themeId === 'bestie' &&
        PARTY_ITEMS.map((item, idx) => (
          <span
            key={idx}
            className="absolute opacity-75 anim-party-bob"
            style={{
              left: item.left,
              top: item.top,
              fontSize: `${scoped ? Math.round(item.size * 0.78) : item.size}px`,
              ['--dur' as string]: item.dur,
              ['--delay' as string]: item.delay,
            }}
          >
            {item.emoji}
          </span>
        ))}
    </div>
  );
}
