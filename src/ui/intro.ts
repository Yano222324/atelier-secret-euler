import type { App } from '../app';
import { Porte } from '../gfx/porte';
import { son } from '../audio';

/** Courte introduction : devant la porte, la clé héritée, puis l'atelier. Ne touche jamais à l'état de la partie. */
export class Intro {
  private porte: Porte | null = null; private bloc: HTMLElement | null = null; private phase: 'titre' | 'attente' | 'cle' | 'ouvre' = 'titre'; private t = 0; private fin: (() => void) | null = null; private pris = -1; private bouge = false; private x = 0; private y = 0;
  constructor(private a: App) { const c = a.s.cv; c.addEventListener('pointerdown', this.bas); c.addEventListener('pointermove', this.va); c.addEventListener('pointerup', this.haut); c.addEventListener('pointercancel', this.haut); addEventListener('keydown', (e) => { if (this.fin && e.key === 'Escape') { e.stopImmediatePropagation(); this.finir(); } }, true); }
  get active() { return !!this.a.s.autre; }
  /** Place la porte à l'écran (elle sert aussi de fond au titre d'une première partie). */
  montrer() { const s = this.a.s; this.porte ??= new Porte(s.sc.environment, s.photo()); const p = this.porte; p.approche = p.entree = p.tour = p.ouverture = 0; p.rendreMain(); p.cle.position.y = 0; this.phase = 'titre'; s.montrerAutre(p); }
  lancer(fin: () => void) {
    if (!this.active) this.montrer(); this.fin = fin; this.phase = 'attente'; this.t = 0; if (this.a.reduit) this.porte!.approche = 1; const d = document.createElement('div'); d.id = 'intro'; const p = document.createElement('p'); p.textContent = 'Ta grand-tante Albertine t’a confié cette clé. Elle ouvre l’atelier de Leonhard Euler.'; const r = document.createElement('div'); r.className = 'rang';
    const bt = (n: string, f: () => void, c = '') => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.className = c; b.onclick = f; r.append(b); return b; }; const b = bt('Tourner la clé', () => this.tourner(), 'fort'); bt('Passer l’introduction', () => this.finir()); d.append(p, r); document.body.append(d); this.bloc = d; b.focus({ preventScroll: true });
  }
  private tourner() { if (this.phase !== 'attente') return; if (this.a.reduit) { son('cle'); return this.finir(); } this.phase = 'cle'; this.t = 0; this.pris = -1; son('prise'); this.bloc?.classList.add('parti'); }
  private finir() { const f = this.fin; if (!f) return; this.fin = null; this.pris = -1; this.a.s.cv.style.cursor = ''; this.bloc?.remove(); this.bloc = null; this.a.s.montrerAutre(null); f(); }
  maj(dt: number) {
    const p = this.porte!; this.t += dt; if (this.phase !== 'titre') p.approche = Math.min(1, p.approche + dt / 1.9);
    if (this.phase === 'cle') { const t = this.t; p.approche = Math.min(1, p.approche + dt / 1.2); p.entree = t / 0.85; if (t > 0.95 && p.tour === 0) son('cle'); p.tour = Math.max(0, (t - 0.95) / 0.5); if (t > 1.75) { this.phase = 'ouvre'; this.t = 0; son('porte'); this.a.s.photo(); } }
    else if (this.phase === 'ouvre') { p.ouverture = this.t / 3.1; if (p.ouverture >= 1) return this.finir(); } p.maj(dt);
  }
  /* la clé se prend à la souris ou au doigt ; toucher la clé ou la serrure suffit aussi */
  private ndc(e: PointerEvent) { return [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2] as const; }
  private pres(e: PointerEvent, q: { x: number; y: number }, r: number) { const [x, y] = this.ndc(e); return Math.hypot((x - q.x) * (innerWidth / innerHeight), y - q.y) < r; }
  private bas = (e: PointerEvent) => { if (this.phase !== 'attente' || !this.fin || this.pris >= 0 || e.button) return; this.bouge = false; this.x = e.clientX; this.y = e.clientY; const p = this.porte!; if (this.pres(e, p.ecran(p.cle.position), 0.26)) { this.pris = e.pointerId; this.a.s.cv.setPointerCapture(e.pointerId); } else if (this.pres(e, p.ecran(p.serrure), 0.2)) this.tourner(); };
  private va = (e: PointerEvent) => { if (this.phase !== 'attente' || !this.fin) return; const p = this.porte!; if (this.pris === e.pointerId) { if (!this.bouge && Math.hypot(e.clientX - this.x, e.clientY - this.y) < 7) return; this.bouge = true; p.tenir(...this.ndc(e)); } else if (this.pris < 0) this.a.s.cv.style.cursor = this.pres(e, p.ecran(p.cle.position), 0.26) || this.pres(e, p.ecran(p.serrure), 0.2) ? 'pointer' : ''; };
  private haut = (e: PointerEvent) => { if (e.pointerId !== this.pris) return; this.pris = -1; const p = this.porte!; if (e.type === 'pointerup' && (!this.bouge || this.pres(e, p.ecran(p.serrure), 0.34))) this.tourner(); else p.rendreMain(); };
}
