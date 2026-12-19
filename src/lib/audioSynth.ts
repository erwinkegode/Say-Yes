import { MusicSource } from '../types/proposal';

// MIDI note helper -> frequency in Hz
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface ScheduledNote {
  midi: number;
  timeOffset: number;
  duration: number;
  gain: number;
  wave: OscillatorType;
}

interface MelodyPattern {
  loopSeconds: number;
  notes: ScheduledNote[];
}

function buildPatterns(): Record<'piano' | 'musicbox' | 'lofi' | 'harp', MelodyPattern> {
  // 1. Romantic Piano: warm Fmaj7 - Em7 - Dm7 - Cmaj7 gentle arpeggio
  const pianoChords = [
    [53, 60, 64, 69, 72], // Fmaj7
    [52, 59, 62, 67, 71], // Em7
    [50, 57, 60, 65, 69], // Dm7
    [48, 55, 59, 64, 67], // Cmaj7
  ];
  const pianoNotes: ScheduledNote[] = [];
  pianoChords.forEach((chord, ci) => {
    const base = ci * 2.6;
    // Soft sustained bass note
    pianoNotes.push({
      midi: chord[0] - 12,
      timeOffset: base,
      duration: 2.5,
      gain: 0.08,
      wave: 'sine',
    });
    // Arpeggiated gentle voice
    chord.forEach((n, ni) => {
      pianoNotes.push({
        midi: n,
        timeOffset: base + ni * 0.36,
        duration: 1.9,
        gain: ni === chord.length - 1 ? 0.065 : 0.055,
        wave: 'triangle',
      });
    });
  });

  // 2. Cute Music Box: delicate celesta lullaby in C major
  const boxSteps: Array<[number, number]> = [
    [76, 0.0], [79, 0.4], [84, 0.8], [79, 1.2],
    [74, 1.6], [79, 2.0], [83, 2.4], [79, 2.8],
    [72, 3.2], [76, 3.6], [81, 4.0], [76, 4.4],
    [74, 4.8], [77, 5.2], [79, 5.6], [76, 6.0],
  ];
  const musicboxNotes: ScheduledNote[] = [];
  boxSteps.forEach(([midi, t]) => {
    musicboxNotes.push({
      midi,
      timeOffset: t,
      duration: 1.15,
      gain: 0.075,
      wave: 'sine',
    });
    musicboxNotes.push({
      midi: midi + 12,
      timeOffset: t,
      duration: 0.55,
      gain: 0.018,
      wave: 'sine',
    });
  });

  // 3. Upbeat Lo-Fi Chime: cozy playful Rhodes-like chords + sparkle top notes
  const lofiChords = [
    { t: 0.0, notes: [57, 60, 64, 67] }, // Am7
    { t: 1.4, notes: [53, 57, 60, 64] }, // Fmaj7
    { t: 2.8, notes: [48, 52, 55, 59] }, // Cmaj7
    { t: 4.2, notes: [55, 59, 62, 65] }, // G7
  ];
  const lofiTop: Array<[number, number]> = [
    [72, 0.35], [76, 0.7], [74, 1.05],
    [72, 1.75], [69, 2.1], [72, 2.45],
    [76, 3.15], [79, 3.5], [76, 3.85],
    [74, 4.55], [71, 4.9], [72, 5.25],
  ];
  const lofiNotes: ScheduledNote[] = [];
  lofiChords.forEach((c) => {
    c.notes.forEach((m) => {
      lofiNotes.push({
        midi: m,
        timeOffset: c.t,
        duration: 1.25,
        gain: 0.032,
        wave: 'sine',
      });
    });
  });
  lofiTop.forEach(([m, t]) => {
    lofiNotes.push({
      midi: m,
      timeOffset: t,
      duration: 0.65,
      gain: 0.05,
      wave: 'triangle',
    });
  });

  // 4. Dreamy Harp: airy pentatonic glissandos
  const harpSeq = [
    [60, 64, 67, 71, 74, 79],
    [57, 60, 64, 67, 72, 76],
    [53, 57, 60, 64, 69, 72],
    [55, 59, 62, 67, 71, 74],
  ];
  const harpNotes: ScheduledNote[] = [];
  harpSeq.forEach((run, ri) => {
    const start = ri * 2.1;
    run.forEach((m, ni) => {
      harpNotes.push({
        midi: m,
        timeOffset: start + ni * 0.22,
        duration: 1.85,
        gain: 0.052,
        wave: 'sine',
      });
    });
  });

  return {
    piano: { loopSeconds: 10.4, notes: pianoNotes },
    musicbox: { loopSeconds: 6.4, notes: musicboxNotes },
    lofi: { loopSeconds: 5.6, notes: lofiNotes },
    harp: { loopSeconds: 8.4, notes: harpNotes },
  };
}

const PATTERNS = buildPatterns();

export function isSynthTrack(source: MusicSource): source is 'piano' | 'musicbox' | 'lofi' | 'harp' {
  return source === 'piano' || source === 'musicbox' || source === 'lofi' || source === 'harp';
}

export class MelodySynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private loopTimer: number | null = null;
  private currentTrack: 'piano' | 'musicbox' | 'lofi' | 'harp' | null = null;
  private playing = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 2800;
      this.filter.Q.value = 0.7;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.65;

      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  public start(track: 'piano' | 'musicbox' | 'lofi' | 'harp'): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.filter) return false;

    if (this.playing && this.currentTrack === track) {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      return true;
    }

    this.stop();
    this.currentTrack = track;
    this.playing = true;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    // Gentle warmth tuning per instrument
    this.filter.frequency.value =
      track === 'musicbox' ? 4200 : track === 'harp' ? 3200 : track === 'lofi' ? 2100 : 1900;

    const pattern = PATTERNS[track];
    const scheduleBar = () => {
      if (!this.playing || !this.ctx || !this.filter) return;
      const startAt = this.ctx.currentTime + 0.04;
      for (const note of pattern.notes) {
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = note.wave;
        osc.frequency.setValueAtTime(midiToFreq(note.midi), startAt + note.timeOffset);

        const attack = track === 'musicbox' ? 0.012 : track === 'harp' ? 0.018 : 0.035;
        env.gain.setValueAtTime(0.0001, startAt + note.timeOffset);
        env.gain.exponentialRampToValueAtTime(note.gain, startAt + note.timeOffset + attack);
        env.gain.exponentialRampToValueAtTime(
          0.0001,
          startAt + note.timeOffset + note.duration,
        );

        osc.connect(env);
        env.connect(this.filter);
        osc.start(startAt + note.timeOffset);
        osc.stop(startAt + note.timeOffset + note.duration + 0.06);
      }
    };

    scheduleBar();
    this.loopTimer = window.setInterval(scheduleBar, pattern.loopSeconds * 1000);
    return true;
  }

  public stop(): void {
    this.playing = false;
    this.currentTrack = null;
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  public playCelebrationChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.filter) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const notes = [60, 64, 67, 72, 76, 79, 84];
    const now = ctx.currentTime + 0.02;
    notes.forEach((m, i) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(m), now + i * 0.07);
      env.gain.setValueAtTime(0.0001, now + i * 0.07);
      env.gain.exponentialRampToValueAtTime(0.08, now + i * 0.07 + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.85);
      osc.connect(env);
      env.connect(this.filter!);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.9);
    });
  }

  public destroy(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.filter = null;
      this.masterGain = null;
    }
  }
}

export const sharedSynth = new MelodySynth();
