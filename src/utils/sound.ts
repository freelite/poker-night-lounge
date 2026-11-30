type Bus = 'fx' | 'music';

type BurstOptions = {
  duration: number;
  gain: number;
  band: number;
  bandTo?: number;
  q?: number;
  lowpass?: number;
  highpass?: number;
  delay?: number;
  pan?: number;
  attack?: number;
  /** One channel per kind of short effect: voices never cut a different kind. */
  group?: string;
  bus?: Bus;
  /** Optional node the voice feeds instead of the bus (used for whole batches). */
  target?: AudioNode;
};

type WarmOptions = {
  frequency: number;
  duration: number;
  gain: number;
  delay?: number;
  to?: number;
  type?: OscillatorType;
  attack?: number;
  /** Fast exponential tail after the attack, in seconds (0.02 for a dry tap). */
  decay?: number;
  lowpass?: number;
  pan?: number;
  detune?: number;
  group?: string;
  bus?: Bus;
  /** Optional node the voice feeds instead of the bus (used for whole batches). */
  target?: AudioNode;
};

type Voice = {
  gain: GainNode;
  endAt: number;
};

/** Two fully independent buses: effects can never duck the lounge. */
const FX_LEVEL = 0.7;
const MUSIC_LEVEL = 0.9;

/**
 * One short early reflection for the effects: 22 ms of the club room around
 * every click, chip and chord, only 13% wet and low-passed, so nothing echoes.
 * The lounge keeps its own dry, wide mix — this send never touches the music.
 */
const FX_ROOM_DELAY = 0.022;
const FX_ROOM_MIX = 0.13;
const FX_ROOM_TONE = 2800;

/** The deal: one flat level for every card, one soft head for the batch. */
const DEAL_LEVEL = 0.92;
const DEAL_HEAD = 0.85;
const DEAL_ONSET = 0.02;

/**
 * Per-channel polyphony: the previous tail of the same sound fades out first.
 * Every impulse is built from 2-3 voices, so the cap sits above one impulse
 * and only catches a real pile-up.
 */
const VOICE_LIMITS: Readonly<Record<string, number>> = {
  card: 14,
  chip: 24,
  knock: 10,
  ui: 12,
  win: 12,
};
const DEFAULT_VOICE_LIMIT = 10;

/** One slow night-club bar: 8.4 seconds per chord, never hurried. */
const BAR_SECONDS = 8.4;

/** One card = one rustle: 100 ms apart, exactly like the deal animation. */
const CARD_STEP_SECONDS = 0.1;

/** One chip = one soft ceramic touch: 78 ms apart. */
const CHIP_STEP_SECONDS = 0.078;

/** The whole lounge sits behind this: warm, muted, 450–600 Hz. */
const LOUNGE_LOWPASS = 520;

/** Low / mid register voicings only — Dm9 → Bbmaj7 → Gm9 → A7(b9). */
const CHORDS: readonly (readonly number[])[] = [
  [110.0, 146.83, 174.61, 261.63],
  [116.54, 146.83, 174.61, 233.08],
  [98.0, 146.83, 196.0, 246.94],
  [110.0, 138.59, 164.81, 207.65],
] as const;

/** Sparse late-night single notes, all below 350 Hz. */
const MELODY: readonly number[] = [220.0, 246.94, 261.63, 293.66, 329.63] as const;

/**
 * The whole effect palette lives above 300 Hz on purpose: nothing below that
 * line may fire a sign, a beep or a drum. Deal, fold and chips are pure
 * filtered noise, everything else is a soft sine / triangle far above the bass.
 */
export const EFFECT_FLOOR_HZ = 300;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

class SoundEngine {
  private context: AudioContext | null = null;
  private fxBus: GainNode | null = null;
  private fxRoom: GainNode | null = null;
  private musicOut: GainNode | null = null;
  private enabled = true;
  private musicOn = false;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private seed = 0x1f3a7c;
  private noiseCache: AudioBuffer | null = null;
  private voices = new Map<string, Voice[]>();
  /** A browser without Web Audio must stay silent, never crash the table. */
  private broken = false;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.context) {
      try {
        const now = this.context.currentTime;
        this.fxBus?.gain.setTargetAtTime(enabled ? FX_LEVEL : 0, now, 0.04);
        this.musicOut?.gain.setTargetAtTime(enabled ? MUSIC_LEVEL : 0, now, 0.08);
      } catch {
        /* context already closed */
      }
    }
    if (!enabled) this.stopMusic();
    else if (this.musicOn) this.startMusic();
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setMusicEnabled(on: boolean): void {
    this.musicOn = on;
    if (on) this.startMusic();
    else this.stopMusic();
  }

  isMusicEnabled(): boolean {
    return this.musicOn;
  }

  startMusic(): void {
    if (!this.musicOn || !this.enabled) return;
    const context = this.ensureContext();
    if (!context || !this.musicOut) return;
    if (!this.musicBus) {
      this.musicBus = context.createGain();
      this.musicBus.gain.value = 0.0001;
      this.musicFilter = context.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = LOUNGE_LOWPASS;
      this.musicFilter.Q.value = 0.55;
      this.musicBus.connect(this.musicFilter);
      this.musicFilter.connect(this.musicOut);
    }
    try {
      this.musicBus.gain.setTargetAtTime(0.5, context.currentTime, 2.4);
    } catch {
      return;
    }
    if (this.musicTimer !== null) return;
    this.playBar();
    this.musicTimer = window.setInterval(() => this.playBar(), BAR_SECONDS * 1000);
  }

  stopMusic(immediate = false): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.context && this.musicBus) {
      try {
        this.musicBus.gain.cancelScheduledValues(this.context.currentTime);
        this.musicBus.gain.setTargetAtTime(
          0.0001,
          this.context.currentTime,
          immediate ? 0.04 : 0.5,
        );
      } catch {
        /* nothing to fade */
      }
    }
  }

  unlock(): void {
    if (!this.enabled) return;
    const context = this.ensureContext();
    if (context && context.state === 'suspended') {
      void context.resume().catch(() => undefined);
    }
    if (this.musicOn && this.musicTimer === null) this.startMusic();
  }

  private random(): number {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 0x100000000;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || this.broken) return null;
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) {
      this.broken = true;
      return null;
    }
    if (!this.context) {
      try {
        this.context = new Ctor();
        /**
         * No DynamicsCompressorNode anywhere: a limiter on the master bus pumps
         * the lounge down under every chip click. Two plain gain buses go
         * straight to the speakers instead, so effects and music never touch.
         */
        const fx = this.context.createGain();
        fx.gain.value = this.enabled ? FX_LEVEL : 0;
        fx.connect(this.context.destination);

        const musicOut = this.context.createGain();
        musicOut.gain.value = this.enabled ? MUSIC_LEVEL : 0;
        musicOut.connect(this.context.destination);

        /**
         * One early reflection tap for the effects: a single 22 ms bounce with a
         * low-passed return at 13%. Every effect sends here; the lounge does not.
         */
        const roomIn = this.context.createGain();
        roomIn.gain.value = 1;
        const roomDelay = this.context.createDelay(0.12);
        roomDelay.delayTime.value = FX_ROOM_DELAY;
        const roomTone = this.context.createBiquadFilter();
        roomTone.type = 'lowpass';
        roomTone.frequency.value = FX_ROOM_TONE;
        roomTone.Q.value = 0.4;
        const roomWet = this.context.createGain();
        roomWet.gain.value = FX_ROOM_MIX;
        roomIn.connect(roomDelay);
        roomDelay.connect(roomTone);
        roomTone.connect(roomWet);
        roomWet.connect(fx);

        this.fxBus = fx;
        this.fxRoom = roomIn;
        this.musicOut = musicOut;
        this.voices.clear();
      } catch {
        this.context = null;
        this.fxBus = null;
        this.fxRoom = null;
        this.musicOut = null;
        this.broken = true;
        return null;
      }
    }
    if (this.context.state === 'suspended') {
      void this.context.resume().catch(() => undefined);
    }
    if (this.musicOn && this.enabled && this.musicTimer === null) {
      this.musicTimer = window.setInterval(() => this.playBar(), BAR_SECONDS * 1000);
      window.setTimeout(() => this.playBar(), 80);
    }
    return this.context;
  }

  private noiseBuffer(context: AudioContext): AudioBuffer {
    if (this.noiseCache && this.noiseCache.sampleRate === context.sampleRate) {
      return this.noiseCache;
    }
    const length = Math.floor(context.sampleRate * 2);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseCache = buffer;
    return buffer;
  }

  /** Effects and music have their own final gain, both wired to the speakers. */
  private outputFor(bus: Bus): AudioNode | null {
    return bus === 'music' ? this.musicOut : this.fxBus;
  }

  /**
   * Keep the same short sound from piling up on itself: when a channel is full,
   * the oldest tail is faded out in ~12 ms before the new impulse starts.
   */
  private fadeVoice(context: AudioContext, gain: GainNode): void {
    const now = context.currentTime;
    try {
      const param = gain.gain as AudioParam & {
        cancelAndHoldAtTime?: (time: number) => AudioParam;
      };
      if (typeof param.cancelAndHoldAtTime === 'function') {
        param.cancelAndHoldAtTime(now);
      } else {
        param.cancelScheduledValues(now);
        param.setValueAtTime(Math.max(0.0001, param.value), now);
      }
      param.setTargetAtTime(0.0001, now, 0.012);
    } catch {
      /* the node already finished */
    }
  }

  private track(
    context: AudioContext,
    group: string,
    gain: GainNode,
    endAt: number,
  ): void {
    const now = context.currentTime;
    let list = this.voices.get(group);
    if (!list) {
      list = [];
      this.voices.set(group, list);
    }
    for (let index = list.length - 1; index >= 0; index -= 1) {
      const voice = list[index];
      if (!voice) continue;
      if (voice.endAt < now - 0.04) list.splice(index, 1);
    }
    const limit = VOICE_LIMITS[group] ?? DEFAULT_VOICE_LIMIT;
    while (list.length >= limit) {
      const oldest = list.shift();
      if (oldest) this.fadeVoice(context, oldest.gain);
    }
    list.push({ gain, endAt });
  }

  /** Dry filtered noise: a hard, short grain with no tail and no echo. */
  private burst(options: BurstOptions): void {
    const context = this.ensureContext();
    const out = this.outputFor(options.bus ?? 'fx');
    if (!context || !out) return;
    const start = context.currentTime + (options.delay ?? 0);
    const duration = Math.max(0.008, options.duration);

    try {
      const source = context.createBufferSource();
      source.buffer = this.noiseBuffer(context);

      const band = context.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.setValueAtTime(Math.max(320, options.band), start);
      if (options.bandTo !== undefined) {
        band.frequency.exponentialRampToValueAtTime(
          Math.max(320, options.bandTo),
          start + duration * 0.9,
        );
      }
      band.Q.value = options.q ?? 0.9;

      const highpass = context.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = Math.max(EFFECT_FLOOR_HZ, options.highpass ?? EFFECT_FLOOR_HZ);
      highpass.Q.value = 0.5;

      const lowpass = context.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = options.lowpass ?? 5200;
      lowpass.Q.value = 0.4;

      const gain = context.createGain();
      const attack = Math.min(duration * 0.6, options.attack ?? 0.004);
      const peak = Math.max(0.0004, options.gain);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      let tail: AudioNode = gain;
      if (options.pan !== undefined && typeof context.createStereoPanner === 'function') {
        const panner = context.createStereoPanner();
        panner.pan.value = clamp(options.pan, -0.9, 0.9);
        gain.connect(panner);
        tail = panner;
      }

      source.connect(band);
      band.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(gain);
      tail.connect(options.target ?? out);
      /** A touch of the same room on every effect; the lounge stays dry. */
      if ((options.bus ?? 'fx') === 'fx' && this.fxRoom) gain.connect(this.fxRoom);

      const offset = this.random() * Math.max(0.01, 1.6 - duration);
      source.start(start, offset, duration + 0.02);
      source.stop(start + duration + 0.03);
      if ((options.bus ?? 'fx') === 'fx') {
        this.track(context, options.group ?? 'card', gain, start + duration + 0.05);
      }
    } catch {
      /* a dead node must not break the hand */
    }
  }

  /** Short pure tone: a soft tick, a wooden body, a velvet note. */
  private warm(options: WarmOptions): void {
    const context = this.ensureContext();
    const bus = options.bus ?? 'fx';
    const out = this.outputFor(bus);
    if (!context || !out) return;
    const start = context.currentTime + (options.delay ?? 0);
    const duration = Math.max(0.02, options.duration);
    /** The 300 Hz floor guards the effects only: the lounge keeps its 55 Hz bass. */
    const floor = bus === 'music' ? 20 : EFFECT_FLOOR_HZ;
    const frequency = Math.max(floor, options.frequency);

    try {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const lowpass = context.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(options.lowpass ?? 1800, start);
      lowpass.frequency.exponentialRampToValueAtTime(
        Math.max(floor, (options.lowpass ?? 1800) * 0.7),
        start + duration,
      );
      lowpass.Q.value = 0.5;

      oscillator.type = options.type ?? 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      if (options.to !== undefined) {
        oscillator.frequency.exponentialRampToValueAtTime(
          Math.max(floor, options.to),
          start + duration * 0.9,
        );
      }
      oscillator.detune.value = (options.detune ?? 0) + (this.random() - 0.5) * 4;

      const attack = Math.min(duration * 0.5, options.attack ?? 0.008);
      const peak = Math.max(0.0004, options.gain);
      const tailEnd =
        options.decay !== undefined
          ? start + attack + Math.max(0.012, options.decay)
          : start + duration;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, tailEnd);

      let tail: AudioNode = gain;
      if (options.pan !== undefined && typeof context.createStereoPanner === 'function') {
        const panner = context.createStereoPanner();
        panner.pan.value = clamp(options.pan, -0.9, 0.9);
        gain.connect(panner);
        tail = panner;
      }

      oscillator.connect(lowpass);
      lowpass.connect(gain);
      tail.connect(options.target ?? out);
      /** The same 22 ms room on the voices: the fanfare gains air, not echo. */
      if (bus === 'fx' && this.fxRoom) gain.connect(this.fxRoom);

      oscillator.start(start);
      oscillator.stop(Math.max(start + duration, tailEnd) + 0.02);
      if ((options.bus ?? 'fx') === 'fx') {
        this.track(
          context,
          options.group ?? 'ui',
          gain,
          Math.max(start + duration, tailEnd) + 0.06,
        );
      }
    } catch {
      /* a dead node must not break the hand */
    }
  }

  /** Upright electric piano, muted under the lounge filter: soft hammer, no sparkle. */
  private piano(frequency: number, when: number, duration: number, peak: number): void {
    const context = this.context;
    if (!context || !this.musicBus) return;
    try {
      const body = context.createOscillator();
      const harmonic = context.createOscillator();
      const harmonicGain = context.createGain();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(780, when);
      filter.frequency.exponentialRampToValueAtTime(420, when + duration);
      filter.Q.value = 0.4;

      body.type = 'sine';
      body.frequency.value = frequency;
      body.detune.value = (this.random() - 0.5) * 6;

      harmonic.type = 'triangle';
      harmonic.frequency.value = frequency * 2;
      harmonic.detune.value = -5 + (this.random() - 0.5) * 5;
      harmonicGain.gain.value = 0.1;

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(peak, when + 0.07);
      gain.gain.exponentialRampToValueAtTime(peak * 0.46, when + duration * 0.3);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);

      body.connect(filter);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);

      body.start(when);
      harmonic.start(when);
      body.stop(when + duration + 0.04);
      harmonic.stop(when + duration + 0.04);
    } catch {
      /* silent bar */
    }
  }

  /** The velvet pad under the chords: slow, warm, completely dry. */
  private pad(frequency: number, when: number, duration: number, peak: number): void {
    const context = this.context;
    if (!context || !this.musicBus) return;
    try {
      const oscillator = context.createOscillator();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();

      filter.type = 'lowpass';
      filter.frequency.value = 620;
      filter.Q.value = 0.4;

      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      oscillator.detune.value = (this.random() - 0.5) * 3;

      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(peak, when + 1.15);
      gain.gain.linearRampToValueAtTime(0.0001, when + duration);

      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);

      oscillator.start(when);
      oscillator.stop(when + duration + 0.04);
    } catch {
      /* silent bar */
    }
  }

  private playBar(): void {
    const context = this.ensureContext();
    if (!context || !this.musicBus) return;
    /** Never stack chords on a suspended context — they would fire all at once. */
    if (context.state !== 'running') return;
    const start = context.currentTime + 0.1;
    const chord = CHORDS[this.musicStep % CHORDS.length] ?? CHORDS[0];
    this.musicStep += 1;
    if (!chord) return;

    chord.forEach((frequency, index) => {
      this.piano(frequency, start + index * 0.19, BAR_SECONDS * 0.62, 0.062);
      this.pad(frequency, start + index * 0.19, BAR_SECONDS * 0.94, 0.016);
    });

    const bass = chord[0] ?? 110;
    this.warm({
      frequency: bass / 2,
      duration: BAR_SECONDS * 0.92,
      gain: 0.045,
      lowpass: 330,
      attack: 0.14,
      bus: 'music',
      group: 'music',
    });

    if (this.random() > 0.35) {
      const note = MELODY[Math.floor(this.random() * MELODY.length)] ?? MELODY[0];
      if (note) this.piano(note, start + 2.6 + this.random() * 2.2, 2.9, 0.026);
    }
  }

  /* ------------------------------------------------------------------ */
  /* The white list: exactly eight clean effects, no signals, no drums.  */
  /* ------------------------------------------------------------------ */

  /**
   * 1. A card laid on velvet: dense cardboard gliding over silk, never a snap.
   * One warm 900–1800 Hz band, a 13–15 ms fade-in and a long soft tail, so the
   * card slides instead of clicking.
   */
  private cardFlick(delay: number, pan: number, level = 1, target?: AudioNode): void {
    this.burst({
      duration: 0.175 + this.random() * 0.03,
      gain: 0.042 * level,
      band: 1240 + this.random() * 240,
      bandTo: 980,
      q: 0.62,
      highpass: 900,
      lowpass: 1800,
      delay,
      attack: 0.013,
      pan,
      target,
      group: 'card',
    });
    this.burst({
      duration: 0.115,
      gain: 0.018 * level,
      band: 1560 + this.random() * 180,
      bandTo: 1180,
      q: 0.78,
      highpass: 1050,
      lowpass: 1800,
      delay: delay + 0.014,
      attack: 0.015,
      pan: clamp(pan * 0.7 + 0.03, -0.9, 0.9),
      target,
      group: 'card',
    });
  }

  /**
   * 2. One casino chip: a soft ceramic touch at 3200–4800 Hz with a light
   * double resonance (the disc, then its rim) and a 6 ms fade-in.
   */
  private chipHit(delay: number, pan: number, weight = 1): void {
    const at = delay + (this.random() - 0.5) * 0.002;
    const disc = 3380 + this.random() * 340;
    this.burst({
      duration: 0.092,
      gain: 0.05 * weight,
      band: disc,
      bandTo: disc * 0.94,
      q: 2.4,
      highpass: 3200,
      lowpass: 4800,
      delay: at,
      attack: 0.006,
      pan,
      group: 'chip',
    });
    this.burst({
      duration: 0.058,
      gain: 0.021 * weight,
      band: disc * 1.27,
      bandTo: disc * 1.2,
      q: 3.1,
      highpass: 3800,
      lowpass: 5200,
      delay: at + 0.008,
      attack: 0.006,
      pan: clamp(pan * 0.7 + 0.05, -0.9, 0.9),
      group: 'chip',
    });
  }

  /** 6. Buttons and checkboxes: one soft, short tactile micro-click. */
  click(): void {
    this.burst({
      duration: 0.018,
      gain: 0.042,
      band: 1850,
      bandTo: 1450,
      q: 1.1,
      highpass: 900,
      lowpass: 3400,
      attack: 0.002,
      group: 'ui',
    });
    this.warm({
      frequency: 524,
      to: 466,
      duration: 0.05,
      gain: 0.016,
      lowpass: 1500,
      attack: 0.003,
      decay: 0.032,
      group: 'ui',
    });
  }

  toggle(): void {
    this.burst({
      duration: 0.02,
      gain: 0.038,
      band: 1650,
      bandTo: 1320,
      q: 1.05,
      highpass: 860,
      lowpass: 3200,
      attack: 0.002,
      group: 'ui',
    });
    this.warm({
      frequency: 392,
      to: 349.23,
      duration: 0.055,
      gain: 0.015,
      type: 'triangle',
      lowpass: 1400,
      attack: 0.003,
      decay: 0.036,
      group: 'ui',
    });
  }

  /**
   * 1. Deal: exactly one dry card rustle per card drawn on the cloth.
   * The whole deal is one batch under one flat level — the first card of a hand
   * lands exactly as softly as the tenth, with no starting spike.
   */
  deal(count = 1): void {
    if (!this.enabled) return;
    const context = this.ensureContext();
    const out = this.fxBus;
    if (!context || !out) return;
    const total = Math.max(1, Math.min(14, Math.round(count)));

    const batch = context.createGain();
    const at = context.currentTime;
    /** The gain must start low at once: the first card begins on this very tick. */
    batch.gain.value = DEAL_HEAD;
    batch.gain.setValueAtTime(DEAL_HEAD, at);
    /** 20 ms of a lifted edge only: the first card lands as softly as the last. */
    batch.gain.linearRampToValueAtTime(1, at + DEAL_ONSET);
    batch.connect(out);

    /** Ten cards at once would sum into a burst: the level is spread over the batch. */
    const level = clamp(DEAL_LEVEL - (total - 1) * 0.006, 0.78, DEAL_LEVEL);
    for (let i = 0; i < total; i += 1) {
      const pan = ((i % 5) - 2) * 0.16 + (this.random() * 2 - 1) * 0.06;
      this.cardFlick(i * CARD_STEP_SECONDS, clamp(pan, -0.72, 0.72), level, batch);
    }

    const life = (total * CARD_STEP_SECONDS + 0.4) * 1000;
    window.setTimeout(() => {
      try {
        batch.disconnect();
      } catch {
        /* the node already left the graph */
      }
    }, life);
  }

  /** 3. Chips: exactly one dry ceramic click per chip that is drawn. */
  chips(count = 3, pan = 0, startDelay = 0): void {
    if (!this.enabled) return;
    const total = Math.max(1, Math.min(20, Math.round(count)));
    let when = Math.max(0, startDelay);
    for (let i = 0; i < total; i += 1) {
      const drift = clamp(pan + (this.random() * 2 - 1) * 0.12, -0.85, 0.85);
      this.chipHit(when, drift, 1 - i * 0.02);
      when += CHIP_STEP_SECONDS + this.random() * 0.006;
    }
  }

  /** 3. Chips sliding across the cloth: a loose run of grains, never a beat. */
  chipsCascade(count = 6, power = 1): void {
    if (!this.enabled) return;
    const weight = clamp(power, 0.4, 1.6);
    const total = Math.max(1, Math.min(18, Math.round(count)));
    let when = 0.008;
    let pan = (this.random() * 2 - 1) * 0.22;

    for (let i = 0; i < total; i += 1) {
      this.chipHit(when, pan, (1 - i * 0.024) * weight);
      when += 0.026 + this.random() * 0.042;
      pan = clamp(pan + (this.random() * 2 - 1) * 0.26, -0.86, 0.86);
    }
  }

  /**
   * 3. Pot collection: the bets are swept into one pile — four or five soft
   * ceramic touches that swell to a small crest and settle, sliding inwards.
   * No abrupt click, no single dry snap: one continuous, gentle gather.
   */
  potCollect(count = 10, pan = 0): void {
    if (!this.enabled) return;
    const touches = count >= 9 ? 5 : 4;
    const offsets = [0, 0.082, 0.171, 0.268, 0.392];
    const weights = [0.6, 0.82, 1, 0.84, 0.56];
    const side = clamp(pan, -0.4, 0.4);

    /** The felt under the sliding chips: one soft sweep instead of a hard edge. */
    this.burst({
      duration: 0.34,
      gain: 0.026,
      band: 1150,
      bandTo: 700,
      q: 0.6,
      highpass: 320,
      lowpass: 2600,
      delay: 0,
      attack: 0.07,
      pan: side * 0.5,
      group: 'chip',
    });

    for (let i = 0; i < touches; i += 1) {
      /** The touches start spread around the bet spot and converge on the middle. */
      const spread = 0.4 * (1 - i / touches);
      const drift = clamp(side + (this.random() * 2 - 1) * spread, -0.85, 0.85) * (1 - i * 0.14);
      this.chipHit(offsets[i] ?? 0, drift, weights[i] ?? 0.7);
    }

    /** The last chip tapped onto the pile, then the whole stack relaxes. */
    this.chipHit((offsets[Math.max(0, touches - 1)] ?? 0.39) + 0.072, clamp(side * 0.2, -0.4, 0.4), 0.42);
  }

  /** 7. Turn timer warning: one delicate, quiet tick. */
  tick(): void {
    this.warm({
      frequency: 466,
      to: 415,
      duration: 0.06,
      gain: 0.014,
      lowpass: 1900,
      attack: 0.004,
      decay: 0.04,
      group: 'ui',
    });
    this.burst({
      duration: 0.012,
      gain: 0.008,
      band: 2400,
      q: 1.4,
      highpass: 1600,
      lowpass: 3400,
      attack: 0.002,
      group: 'ui',
    });
  }

  /** 8. Chat: a soft two-note accent when a new message arrives. */
  chat(): void {
    if (!this.enabled) return;
    this.warm({
      frequency: 587.33,
      duration: 0.16,
      gain: 0.019,
      type: 'sine',
      lowpass: 2200,
      attack: 0.012,
      decay: 0.1,
      group: 'ui',
    });
    this.warm({
      frequency: 783.99,
      duration: 0.22,
      gain: 0.013,
      delay: 0.085,
      type: 'sine',
      lowpass: 2400,
      attack: 0.014,
      decay: 0.13,
      group: 'ui',
    });
  }

  /**
   * 2. FOLD: the two cards slide off the cloth into the muck as one short
   * velvet rustle. Exactly one grain — the hand leaves in a single motion,
   * so a second swish would read as a second fold.
   */
  fold(): void {
    if (!this.enabled) return;
    this.burst({
      duration: 0.185 + this.random() * 0.02,
      gain: 0.058,
      band: 1320 + this.random() * 160,
      bandTo: 960,
      q: 0.55,
      highpass: 820,
      lowpass: 1780,
      delay: 0,
      pan: -0.04,
      attack: 0.014,
      group: 'card',
    });
  }

  /**
   * 4. One dull knock of knuckles on the wooden rail: a 520 → 380 Hz grain with
   * a short 348 Hz body under it. Every partial stays above 300 Hz, so the tap
   * is wood, never a drum.
   */
  private knock(delay: number, weight: number): void {
    const jitter = (this.random() - 0.5) * 14;
    this.burst({
      duration: 0.03,
      gain: 0.072 * weight,
      band: 560 + jitter,
      bandTo: 400,
      q: 1.7,
      highpass: 320,
      lowpass: 1200,
      delay,
      attack: 0.0014,
      pan: (this.random() - 0.5) * 0.1,
      group: 'knock',
    });
    this.warm({
      frequency: 348 + jitter,
      to: 312,
      duration: 0.075,
      gain: 0.058 * weight,
      delay,
      type: 'sine',
      lowpass: 780,
      attack: 0.0022,
      decay: 0.045,
      pan: (this.random() - 0.5) * 0.08,
      group: 'knock',
    });
    this.burst({
      duration: 0.014,
      gain: 0.02 * weight,
      band: 1900,
      bandTo: 1400,
      q: 1.8,
      highpass: 900,
      lowpass: 3000,
      delay: delay + 0.005,
      attack: 0.001,
      group: 'knock',
    });
  }

  /** 4. CHECK: a quick double knock on the rail — тук-тук, dry and close. */
  check(): void {
    if (!this.enabled) return;
    const gap = 0.158 + this.random() * 0.024;
    this.knock(0, 1);
    this.knock(gap, 0.84);
  }

  /** 3. RAISE: the chip stack itself speaks — the count comes from the table. */
  raise(count = 6): void {
    this.chips(count, 0.04);
  }

  /** 3. ALL-IN: one long dry run of ceramic chips, nothing else. */
  allIn(count = 10): void {
    this.chips(count, 0, 0.03);
  }

  /**
   * 5. The club fanfare: a quiet three-note rise into a velvet chord.
   * Triangle and sine voices above 390 Hz under a 2400 Hz velvet low-pass —
   * light, unobtrusive, with no low end to speak of.
   */
  fanfare(): void {
    if (!this.enabled) return;
    const rise = [392.0, 493.88, 587.33];
    rise.forEach((frequency, index) => {
      this.warm({
        frequency,
        duration: 0.5,
        gain: 0.027,
        delay: index * 0.105,
        type: 'triangle',
        lowpass: 2400,
        attack: 0.05,
        decay: 0.26,
        pan: (index - 1) * 0.16,
        group: 'win',
      });
    });

    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((frequency, index) => {
      this.warm({
        frequency,
        duration: 1.75,
        gain: 0.021 - index * 0.0022,
        delay: 0.34 + index * 0.018,
        type: 'triangle',
        lowpass: 2400,
        attack: 0.12,
        pan: (index - 1.5) * 0.12,
        group: 'win',
      });
    });
  }

  /** Kept as the public name of the hand-win cue. */
  win(): void {
    this.fanfare();
  }

  /** The daily reward borrows the same velvet chord — no extra signal. */
  bonus(): void {
    this.fanfare();
  }

  /* ------------------------------------------------------------------ */
  /* Removed on purpose: every signal that was not on the white list.    */
  /* ------------------------------------------------------------------ */

  /** Was a bass swell on the new hand: cut, the deal rustle says it all. */
  playNewHand(): void {
    /* intentionally silent */
  }

  /** Was a low two-tone start cue: cut. */
  playStart(): void {
    /* intentionally silent */
  }

  /** Was a riffle burst on shuffle: cut. */
  playShuffle(): void {
    /* intentionally silent */
  }

  /** Was a low street-change bell: cut. */
  playPhase(): void {
    /* intentionally silent */
  }

  /** Was a low turn-change tone: cut. */
  playStreet(): void {
    /* intentionally silent */
  }

  /** Was a < 300 Hz turn blip: cut, the timer tick is the only clock now. */
  playTurn(): void {
    /* intentionally silent */
  }
}

export const sound = new SoundEngine();
