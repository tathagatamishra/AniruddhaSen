/**
 * Generative "floating in a void" ambience (Web Audio, no audio files): a deep drone, slow-breathing organ-like pads that
 * change chord every ~16 s (Am - Fmaj7 - Cadd9 - Gsus2), a few very sparse, soft bell notes that dissolve into a long echo,
 * and the occasional faint swell of air. Everything runs through a big dark reverb and a feedback delay for a dreamy, weightless feel.
 * Mixed with a soft, slow Ghibli-style felt piano (gentle arpeggios and a sparse melody over the same chords).
 * Kept warm and round: no sawtooth, nothing bright; everything is low-passed so it never gets harsh.
 */
const CHORDS = [
  { root: 33, pad: [45, 52, 57, 59, 64] }, // Am(add9)
  { root: 29, pad: [41, 48, 55, 57, 64] }, // Fmaj7
  { root: 36, pad: [48, 55, 59, 62, 67] }, // Cadd9
  { root: 31, pad: [43, 50, 55, 57, 62] }, // Gsus2
];
const BELLS = [72, 76, 79, 81, 84]; // A-minor pentatonic-ish, airy but not shrill
// piano tones per chord: [arpeggio pool, melody pool]
const PIANO = [
  { arp: [57, 60, 64, 67, 69], mel: [72, 74, 76, 79] },   // Am
  { arp: [53, 57, 60, 64, 65], mel: [72, 69, 67, 76] },   // Fmaj7
  { arp: [55, 60, 64, 67, 71], mel: [76, 74, 72, 79] },   // Cadd9
  { arp: [55, 57, 62, 67, 69], mel: [74, 71, 69, 67] },   // Gsus2
];
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
const LEVEL = 0.24; // master level
const BAR = 16;     // seconds per chord

export function createAmbient() {
  let ctx: AudioContext | null = null;
  let master: GainNode, bus: GainNode, padBus: GainNode, padFilter: BiquadFilterNode;
  let timer = 0, nextBar = 0, nextBell = 0, barIdx = 0, playing = false;

  const impulse = (c: AudioContext, seconds: number) => {
    const len = Math.floor(c.sampleRate * seconds), buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let lp = 0;
      for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.2; d[i] = lp * Math.pow(1 - i / len, 1.8); } // dark, long tail
    }
    return buf;
  };

  const init = () => {
    ctx = new AudioContext();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 1700; soft.Q.value = 0.2;
    bus = ctx.createGain(); bus.connect(soft);
    padFilter = ctx.createBiquadFilter(); padFilter.type = 'lowpass'; padFilter.frequency.value = 520; padFilter.Q.value = 0.7;
    padBus = ctx.createGain(); padBus.connect(padFilter); padFilter.connect(soft);
    // slow breathing of the pad filter
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06; const lg = ctx.createGain(); lg.gain.value = 180; lfo.connect(lg); lg.connect(padFilter.frequency); lfo.start();
    const dry = ctx.createGain(); dry.gain.value = 0.55; soft.connect(dry); dry.connect(master);
    const rev = ctx.createConvolver(); rev.buffer = impulse(ctx, 7);
    const wet = ctx.createGain(); wet.gain.value = 0.85; soft.connect(rev); rev.connect(wet); wet.connect(master);
    // dreamy echo: dark feedback delay
    const dl = ctx.createDelay(2); dl.delayTime.value = 0.82; const fb = ctx.createGain(); fb.gain.value = 0.5;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 1400;
    const dwet = ctx.createGain(); dwet.gain.value = 0.5;
    soft.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(dwet); dwet.connect(rev); dwet.connect(master);
  };

  const drone = (when: number) => {
    if (!ctx) return;
    for (const [mult, level] of [[1, 0.5], [2, 0.18]] as const) {
      const o = ctx.createOscillator(); o.type = mult === 1 ? 'sine' : 'triangle'; o.frequency.value = midi(CHORDS[barIdx % 4].root) * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(level * 0.12, when + 5); g.gain.setValueAtTime(level * 0.12, when + BAR - 3); g.gain.linearRampToValueAtTime(0, when + BAR + 5);
      o.connect(g); g.connect(padBus); o.start(when); o.stop(when + BAR + 5.2);
    }
  };

  const pad = (notes: number[], when: number) => {
    if (!ctx) return;
    notes.forEach((n, i) => {
      for (const det of [-9, 0, 8]) {
        const o = ctx!.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = midi(n); o.detune.value = det + (Math.random() - 0.5) * 4;
        const g = ctx!.createGain(), a = 0.0095 / (1 + i * 0.15), start = when + i * 0.6;
        g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(a, start + 5); g.gain.setValueAtTime(a, start + BAR - 4); g.gain.linearRampToValueAtTime(0, start + BAR + 6);
        o.connect(g); g.connect(padBus); o.start(start); o.stop(start + BAR + 6.2);
      }
    });
  };

  const bell = (n: number, when: number, vel: number) => {
    if (!ctx) return;
    const f = midi(n), p = ctx.createStereoPanner(); p.pan.value = (Math.random() - 0.5) * 0.9; p.connect(bus);
    for (const [m, lvl, d] of [[1, 1, 7], [2.01, 0.16, 3.5]] as const) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vel * lvl, when + 0.04); g.gain.exponentialRampToValueAtTime(0.0004, when + d);
      o.connect(g); g.connect(p); o.start(when); o.stop(when + d + 0.1);
    }
  };

  // felt-piano note: round attack, quick decay, mellow (each note is low-passed and gets darker as it fades)
  const piano = (n: number, when: number, vel: number) => {
    if (!ctx) return;
    const f = midi(n), p = ctx.createStereoPanner(); p.pan.value = (n - 66) / 40;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.3;
    lp.frequency.setValueAtTime(Math.min(3000, f * 5), when); lp.frequency.exponentialRampToValueAtTime(Math.max(500, f * 1.3), when + 1.6);
    lp.connect(p); p.connect(bus);
    for (const [m, lvl, d] of [[1, 1, 3.2], [2, 0.32, 1.6], [3, 0.1, 0.9], [4, 0.03, 0.5]] as const) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * m; o.detune.value = (Math.random() - 0.5) * 5;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vel * lvl, when + 0.012); g.gain.exponentialRampToValueAtTime(0.0003, when + d);
      o.connect(g); g.connect(lp); o.start(when); o.stop(when + d + 0.1);
    }
  };

  const phrase = (idx: number, when: number) => {                 // one bar (16 s) of slow arpeggio with a sparse melody on top
    const P = PIANO[idx % PIANO.length]; let t = when + 0.4, k = 0;
    while (t < when + BAR - 2) {
      if (Math.random() < 0.82) piano(P.arp[(k * 2 + Math.floor(Math.random() * 2)) % P.arp.length], t, 0.05 + Math.random() * 0.02);
      if (k % 4 === 2 && Math.random() < 0.7) piano(P.mel[Math.floor(Math.random() * P.mel.length)], t + 0.02, 0.07 + Math.random() * 0.02);
      t += 1.15 + Math.random() * 0.5; k++;
    }
  };

  const air = (when: number) => {                                   // a faint swell of filtered noise, like wind far away
    if (!ctx) return;
    const len = ctx.sampleRate * 10, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8; bp.frequency.setValueAtTime(300, when); bp.frequency.linearRampToValueAtTime(1100, when + 6); bp.frequency.linearRampToValueAtTime(400, when + 10);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.012, when + 5); g.gain.linearRampToValueAtTime(0, when + 10);
    s.connect(bp); bp.connect(g); g.connect(bus); s.start(when);
  };

  const schedule = () => {
    if (!ctx || !playing) return;
    while (nextBar < ctx.currentTime + 2) {
      const c = CHORDS[barIdx % CHORDS.length];
      drone(nextBar); pad(c.pad, nextBar); phrase(barIdx, nextBar);
      if (barIdx % 2 === 1) air(nextBar + 3);
      nextBar += BAR; barIdx++;
    }
    while (nextBell < ctx.currentTime + 2) {                         // one soft bell every 3–7 s, never in a pattern
      const n = BELLS[Math.floor(Math.random() * BELLS.length)] - (Math.random() < 0.25 ? 12 : 0);
      bell(n, nextBell, 0.02 + Math.random() * 0.02);
      nextBell += 5 + Math.random() * 6;
    }
    timer = window.setTimeout(schedule, 400);
  };

  return {
    get playing() { return playing; },
    async start() {
      if (!ctx) init();
      await ctx!.resume();
      playing = true; nextBar = nextBell = ctx!.currentTime + 0.3; nextBell += 4;
      master.gain.cancelScheduledValues(ctx!.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx!.currentTime);
      master.gain.linearRampToValueAtTime(LEVEL, ctx!.currentTime + 5);
      schedule();
    },
    stop() {
      if (!ctx) return;
      playing = false; window.clearTimeout(timer);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 2);
      const c = ctx; window.setTimeout(() => { if (!playing) c.suspend(); }, 2200);
    },
    dispose() { playing = false; window.clearTimeout(timer); ctx?.close(); ctx = null; },
  };
}
