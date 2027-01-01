/** Sons synthétisés sur place : papier, bois, crans, métal, feu. */
import { Musique } from './musique';
let musique: Musique | null = null, volume = 0;
let ctx: AudioContext | null = null, sortie: GainNode, blanc: AudioBuffer, actif = true, crep = 0;
function init() { if (ctx) return; ctx = new AudioContext(); sortie = ctx.createGain(); sortie.gain.value = actif ? 0.5 : 0; sortie.connect(ctx.destination); blanc = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = blanc.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = blanc; s.loop = true; f.type = 'lowpass'; f.frequency.value = 210; g.gain.value = 0.06; s.connect(f).connect(g).connect(sortie); s.start(); musique = new Musique(ctx); musique.regler(volume); }
function souffle(t: number, dur: number, freq: number, q: number, vol: number, type: BiquadFilterType = 'bandpass', vers = freq) { const c = ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), a = c.currentTime + t; s.buffer = blanc; f.type = type; f.frequency.setValueAtTime(freq, a); f.frequency.exponentialRampToValueAtTime(vers, a + dur); f.Q.value = q; g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(vol, a + dur * 0.12); g.gain.exponentialRampToValueAtTime(0.0001, a + dur); s.connect(f).connect(g).connect(sortie); s.start(a, Math.random()); s.stop(a + dur + 0.05); }
function note(t: number, freq: number, dur: number, vol: number, type: OscillatorType = 'sine') { const c = ctx!, o = c.createOscillator(), g = c.createGain(), a = c.currentTime + t; o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, a); g.gain.exponentialRampToValueAtTime(0.0001, a + dur); o.connect(g).connect(sortie); o.start(a); o.stop(a + dur + 0.02); }
export type Son = 'cran' | 'papier' | 'bois' | 'pose' | 'refus' | 'ouvre' | 'couvercle' | 'prise' | 'cle' | 'porte' | 'pas' | 'final';
export function son(k: Son) {
  if (!ctx || !actif) return;
  if (k === 'cran') { souffle(0, 0.03, 3400, 3, 0.35); note(0, 1500, 0.03, 0.05, 'square'); }
  else if (k === 'papier') { souffle(0, 0.2, 2600, 0.7, 0.16, 'bandpass', 5200); souffle(0.1, 0.16, 4800, 0.8, 0.1); }
  else if (k === 'bois') { note(0, 170, 0.09, 0.3); souffle(0, 0.05, 700, 1, 0.3); } else if (k === 'pose') { note(0, 230, 0.07, 0.24); souffle(0, 0.035, 1200, 1, 0.24); }
  else if (k === 'refus') { note(0, 120, 0.09, 0.22, 'triangle'); note(0.07, 105, 0.1, 0.2, 'triangle'); souffle(0, 0.08, 900, 2, 0.12); }
  else if (k === 'ouvre') { souffle(0, 0.05, 2500, 4, 0.5); note(0.02, 1900, 0.25, 0.07); note(0.09, 2650, 0.3, 0.05); souffle(0.12, 0.06, 1600, 3, 0.35); }
  else if (k === 'couvercle') { souffle(0, 0.55, 420, 5, 0.22, 'bandpass', 760); note(0.5, 110, 0.14, 0.22); } else if (k === 'prise') { souffle(0, 0.09, 1500, 0.8, 0.14, 'bandpass', 2600); }
  else if (k === 'cle') { souffle(0, 0.05, 3000, 5, 0.3); souffle(0.22, 0.05, 2300, 5, 0.34); note(0.36, 320, 0.12, 0.25, 'triangle'); souffle(0.36, 0.06, 1200, 2, 0.4); }
  else if (k === 'pas') { note(0, 92, 0.1, 0.16); souffle(0, 0.07, 420, 1, 0.14); souffle(0.09, 0.05, 900, 1.5, 0.05); }
  else if (k === 'porte') { note(0, 84, 0.3, 0.3); souffle(0, 0.1, 500, 1, 0.3); for (let i = 0; i < 9; i++) souffle(0.18 + i * 0.16 + Math.random() * 0.05, 0.13, 330 + i * 26 + Math.random() * 60, 13, 0.3 - i * 0.022, 'bandpass', 400 + i * 30); souffle(0.2, 2, 260, 0.8, 0.13); }
  else [392, 493.9, 587.3, 784].forEach((f, i) => { note(i * 0.16, f, 1.7, 0.09); note(i * 0.16, f * 2, 1.1, 0.025); });
}
export function reveiller() { init(); if (ctx!.state === 'suspended') void ctx!.resume(); }
export function reglerSon(v: boolean) { actif = v; if (ctx) sortie.gain.value = v ? 0.5 : 0; }
/** Volume de la musique, de 0 à 1, indépendant des sons. */
export function reglerMusique(v: number) { volume = v; musique?.regler(v); }
export function jouerMusique() { if (ctx?.state === 'running') musique?.avancer(); }
export function foyer(dt: number) { if (!ctx || !actif) return; crep -= dt; if (crep < 0) { crep = 0.15 + Math.random() * 0.9; souffle(0, 0.012 + Math.random() * 0.03, 900 + Math.random() * 3000, 2, 0.05 + Math.random() * 0.1); } }
