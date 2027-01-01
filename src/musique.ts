/** Musique de chambre très douce, calculée sur place : cordes pincées, deux pièces séparées par de longs silences. */
/** Prélude en do majeur, J.-S. Bach (BWV 846, domaine public) : cinq notes par mesure, arpégées. */
const PRELUDE = [
  [60, 64, 67, 72, 76], [60, 62, 69, 74, 77], [59, 62, 67, 74, 77], [60, 64, 67, 72, 76], [60, 64, 69, 76, 81], [60, 62, 66, 69, 74], [59, 62, 67, 74, 79], [59, 60, 64, 67, 72],
  [57, 60, 64, 67, 72], [50, 57, 62, 66, 72], [55, 59, 62, 67, 71], [55, 58, 64, 67, 73], [53, 57, 62, 69, 74], [53, 56, 62, 65, 71], [52, 55, 60, 67, 72], [52, 53, 57, 60, 65],
  [50, 53, 57, 60, 65], [43, 50, 55, 59, 65], [48, 52, 55, 60, 64], [48, 55, 58, 60, 64], [41, 53, 57, 60, 64], [42, 48, 57, 60, 63], [44, 53, 59, 60, 62], [43, 53, 55, 59, 62],
  [43, 52, 55, 60, 64], [43, 50, 55, 60, 65], [43, 50, 55, 59, 65], [43, 51, 57, 60, 66], [43, 52, 55, 60, 67], [43, 50, 55, 60, 65], [43, 50, 55, 59, 65], [36, 48, 55, 58, 64],
];
const FINALE = [[36, 48, 53, 57, 60, 65, 60, 57, 60, 57, 53, 57, 53, 50, 53, 50], [36, 47, 67, 71, 74, 77, 74, 71, 74, 71, 67, 71, 62, 65, 64, 62]];
/** Veillée : petite pièce originale en la mineur, accords égrenés et chant clairsemé. */
const VEILLEE: [number[], number, number?][] = [
  [[45, 52, 57, 60], 76], [[43, 52, 57, 60], 74], [[41, 53, 57, 60], 72], [[40, 52, 56, 59], 71], [[45, 52, 57, 60], 72, 74], [[38, 50, 57, 62], 77], [[40, 52, 56, 62], 74, 71], [[45, 52, 57, 60], 69],
  [[41, 53, 57, 60], 69, 72], [[43, 50, 55, 59], 74], [[48, 52, 55, 60], 76, 79], [[45, 52, 57, 60], 76], [[38, 50, 57, 62], 77, 74], [[45, 52, 57, 60], 72], [[40, 52, 56, 59], 71], [[45, 52, 57, 60], 69],
];
export interface Note { t: number; m: number; v: number }
function prelude(): Note[] {
  const n: Note[] = [], p = 0.27; let t = 0;
  const mesure = (s: number[], k: number) => s.forEach((m, i) => n.push({ t: t + i * p * k, m, v: i % 8 === 0 ? 0.95 : i % 8 === 1 ? 0.75 : 0.5 + 0.12 * Math.sin(i * 1.7 + t) }));
  PRELUDE.forEach((c, i) => { const s = [0, 1, 2, 3, 4, 2, 3, 4].map((j) => c[j]), k = i > 29 ? 1.06 : 1; mesure([...s, ...s], k); t += 16 * p * k; });
  FINALE.forEach((s, i) => { const k = 1.12 + i * 0.14; mesure(s, k); t += 16 * p * k; }); [36, 48, 64, 67, 72].forEach((m, i) => n.push({ t: t + i * 0.09, m, v: 0.75 })); return n;
}
function veillee(): Note[] {
  const n: Note[] = [], p = 0.46; let t = 0;
  for (let r = 0; r < 2; r++) VEILLEE.forEach(([c, a, b]) => { [0, 1, 2, 3, 2, 1].forEach((j, i) => n.push({ t: t + i * p, m: c[j], v: i ? 0.42 : 0.7 })); if (r || a) n.push({ t: t + 0.02, m: a, v: 0.8 }); if (b) n.push({ t: t + 4 * p, m: b, v: 0.62 }); t += 6 * p; });
  [45, 57, 64, 69].forEach((m, i) => n.push({ t: t + i * 0.12, m, v: 0.6 })); return n;
}
export const MORCEAUX: Note[][] = [prelude(), veillee()];
const SILENCE = 28;
/** Une corde pincée (Karplus-Strong), calculée une seule fois par hauteur. */
const SR = 22050, cordes = new Map<number, { b: AudioBuffer; r: number }>();
function corde(c: BaseAudioContext, m: number) {
  const q = cordes.get(m); if (q) return q; const f = 440 * 2 ** ((m - 69) / 12), P = Math.max(2, Math.floor(SR / f - 0.5)), N = Math.floor(SR * 3.4), b = c.createBuffer(1, N, SR), d = b.getChannelData(0); let g = 7919 * m, x = 0, s = 0;
  for (let i = 0; i < P; i++) { g = (g * 16807) % 2147483647; x += 0.38 * ((g / 2147483647) * 2 - 1 - x); d[i] = x; s += x; } for (let i = 0; i < P; i++) d[i] -= s / P;
  const am = 0.5 * 0.001 ** (1 / (f * (m < 55 ? 5.5 : 3.6))); for (let i = P; i < N; i++) d[i] = am * (d[i - P] + (i > P ? d[i - P - 1] : 0));
  let h = 0; for (const k of d) h = Math.max(h, Math.abs(k)); for (let i = 0; i < N; i++) d[i] *= (0.9 / h) * Math.min(1, (N - i) / 2200);
  const r = { b, r: (f * (P + 0.5)) / SR }; cordes.set(m, r); return r;
}
export class Musique {
  private sortie: GainNode; private bus: BiquadFilterNode; private k = 0; private i = 0; private debut: number; private vol = 0;
  constructor(private c: BaseAudioContext, attente = 5) {
    this.sortie = c.createGain(); this.sortie.gain.value = 0; this.sortie.connect(c.destination); this.bus = c.createBiquadFilter(); this.bus.type = 'lowpass'; this.bus.frequency.value = 2600; this.bus.Q.value = 0.3;
    const n = Math.floor(c.sampleRate * 2.2), r = c.createBuffer(2, n, c.sampleRate), conv = c.createConvolver(), g = c.createGain(); let s = 4711; for (let j = 0; j < 2; j++) { const d = r.getChannelData(j); let x = 0; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; x += 0.4 * ((s / 2147483647) * 2 - 1 - x); d[i] = x * (1 - i / n) ** 3.2; } } conv.buffer = r; g.gain.value = 0.42; this.bus.connect(this.sortie); this.bus.connect(conv).connect(g).connect(this.sortie); this.debut = c.currentTime + attente;
  }
  /** v de 0 à 1 ; à 0 la musique se tait et cesse d'être calculée. */
  regler(v: number) { if (v && !this.vol) this.debut = this.c.currentTime + 0.6 - (MORCEAUX[this.k][this.i]?.t ?? 0); this.vol = v; this.sortie.gain.setTargetAtTime(v * v * 3, this.c.currentTime, 0.12); }
  /** Programme les notes des prochaines fractions de seconde ; après une pause (onglet caché), reprend où elle en était. */
  avancer(avance = 0.4) {
    if (!this.vol) return; const c = this.c; for (;;) {
      const M = MORCEAUX[this.k], n = M[this.i]; if (!n) { this.debut += M.at(-1)!.t + SILENCE; this.k = (this.k + 1) % MORCEAUX.length; this.i = 0; continue; }
      const t = this.debut + n.t; if (t > c.currentTime + avance) return; if (t < c.currentTime) { this.debut += c.currentTime - t + 0.05; continue; }
      const q = corde(c, n.m), s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = q.b; s.playbackRate.value = q.r; g.gain.value = 0.34 * n.v * (n.m > 72 ? 0.8 : 1); p.pan.value = (n.m - 60) / 70; s.connect(g).connect(p).connect(this.bus); s.start(t + 0.006 * Math.sin(this.i * 2.3) + 0.006); this.i++;
    }
  }
}
