import { ENEIDE, OBJETS, type ItemId } from '../data';
import { DOCS, LIVRE, plaqueVerre } from '../gfx/docs';
import type { App } from '../app';
import { enMain, lireEcrits } from '../logic/partie';
import { son } from '../audio';

type Cle = ItemId | 'notes';
interface Volet { id: Cle; el: HTMLElement; face: number; z: number; x: number; y: number; vue?: HTMLElement; page?: HTMLElement; verre?: HTMLCanvasElement; larg: number; maj(): void }
const h = <K extends keyof HTMLElementTagNameMap>(t: K, c = '', txt = '') => { const e = document.createElement(t); if (c) e.className = c; if (txt) e.textContent = txt; return e; };
/** Volets de lecture : un feuillet courant à droite, jusqu'à deux épinglés à gauche. */
export class Lecteur {
  droite: Volet | null = null; gauche: Volet[] = []; el = h('div', 'volets'); private cd = h('div', 'col droite'); private cg = h('div', 'col gauche');
  constructor(private app: App) { this.el.append(this.cg, this.cd); document.body.append(this.el); new ResizeObserver(() => [this.droite, ...this.gauche].forEach((v) => v?.maj())).observe(this.el); }
  get ouverts() { return [this.droite, ...this.gauche].filter(Boolean) as Volet[]; }
  largeurs() { const W = innerWidth, d = this.droite ? Math.min(W * (this.droite.id === 'eneide' ? 0.5 : 0.42), 760) : 0, g = this.gauche.length ? Math.min(W * (this.droite ? 0.3 : 0.38), 560) : 0; return { g, d }; }
  private ranger() { this.cd.replaceChildren(...(this.droite ? [this.droite.el] : [])); this.cg.replaceChildren(...this.gauche.map((v) => v.el)); const { g, d } = this.largeurs(); this.cd.style.width = d + 'px'; this.cg.style.width = g + 'px'; this.cd.hidden = !d; this.cg.hidden = !g; requestAnimationFrame(() => this.ouverts.forEach((v) => v.maj())); this.app.outils(); this.app.recadrer(); }
  redim() { this.ranger(); }
  ouvrir(id: Cle, face = 0) {
    const d = this.ouverts.find((v) => v.id === id); if (d) { d.el.classList.remove('eclat'); void d.el.offsetWidth; d.el.classList.add('eclat'); return; }
    son('papier'); const v = this.creer(id, id === 'eneide' ? this.app.e.page : face); if (id === 'notes') { this.gauche.unshift(v); if (this.gauche.length > 2) this.gauche.pop(); } else this.droite = v; this.ranger();
  }
  fermer(id: Cle) { if (this.droite?.id === id) this.droite = null; this.gauche = this.gauche.filter((v) => v.id !== id); son('papier'); this.ranger(); }
  fermerDroite() { if (this.droite) { this.fermer(this.droite.id); return true; } return false; }
  toutFermer() { this.droite = null; this.gauche = []; this.ranger(); }
  epingler(id: Cle) { if (this.droite?.id === id) { this.gauche.push(this.droite); this.droite = null; if (this.gauche.length > 2) this.gauche.shift(); } else { const v = this.gauche.find((k) => k.id === id); if (!v) return; this.gauche = this.gauche.filter((k) => k !== v); if (this.droite) { this.gauche.push(this.droite); } this.droite = v; } this.ranger(); }
  /** Applique un objet sur le livre ouvert situé sous le pointeur. */
  appliquer(it: ItemId, x: number, y: number): boolean { const v = this.ouverts.find((k) => k.id === 'eneide'); if (!v) return false; const r = v.el.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false; const e = this.app.e; if (it !== 'verre' || !enMain(e, 'verre')) { this.app.dire('Cela ne change rien à la page.'); return true; } e.lieu.verre = 'fixe'; e.verre = { pose: true, x: 5.5, y: 3 }; son('pose'); this.app.choisir(null); this.app.change(); v.maj(); return true; }
  private creer(id: Cle, face: number): Volet {
    const el = h('section', 'volet'), barre = h('header'), titre = h('h2', '', id === 'notes' ? 'Mes notes' : OBJETS[id].nom), out = h('div', 'actions'), e = this.app.e; el.append(barre); barre.append(titre, out); el.setAttribute('aria-label', titre.textContent!);
    const bt = (t: string, a: string, f: () => void, c = '') => { const b = h('button', c, t); b.type = 'button'; b.title = a; b.setAttribute('aria-label', a); b.onclick = f; return b; };
    if (id === 'notes') { const ta = h('textarea'); ta.value = e.notes; ta.placeholder = 'Écris ici ce que tu veux retenir.'; ta.spellcheck = false; ta.oninput = () => { this.app.e.notes = ta.value; this.app.sauver(); }; out.append(bt('✕', 'Fermer', () => this.fermer(id))); el.append(ta); el.classList.add('notes'); return { id, el, face: 0, z: 1, x: 0, y: 0, larg: 0, maj() {} }; }
    const doc = DOCS[id]!, vue = h('div', 'vue'), page = h('div', 'page'); vue.append(page); el.append(vue); const v: Volet = { id, el, face, z: 1, x: 0, y: 0, vue, page, larg: 0, maj: () => maj() }; const nav = h('div', 'nav'); let cv: HTMLCanvasElement; const livre = id === 'eneide', ecrits = id === 'ecrits';
    const poser = () => { cv = doc.faces[v.face](); page.replaceChildren(cv); if (livre) { this.app.e.page = v.face; this.app.sauver(); } actions(); maj(); };
    const tourner = (f: number) => { v.face = (f + doc.faces.length) % doc.faces.length; son('papier'); if (!livre) { v.x = v.y = 0; } page.classList.remove('tourne'); void page.offsetWidth; page.classList.add('tourne'); poser(); };
    const zoom = (k: number, cx?: number, cy?: number) => { const r = vue.getBoundingClientRect(), a = (cx ?? r.left + r.width / 2) - r.left - r.width / 2 - v.x, b = (cy ?? r.top + r.height / 2) - r.top - r.height / 2 - v.y, z = Math.min(5, Math.max(1, v.z * k)), q = z / v.z; v.x -= a * (q - 1); v.y -= b * (q - 1); v.z = z; maj(); };
    const actions = () => {
      out.replaceChildren(); nav.replaceChildren(); if (doc.faces.length === 2) out.append(bt('Retourner', 'Retourner la feuille', () => tourner(v.face + 1))); out.append(bt('−', 'Réduire', () => zoom(1 / 1.35)), bt('+', 'Agrandir', () => zoom(1.35))); out.append(bt('Épingler', 'Garder de l’autre côté', () => this.epingler(id)), bt('✕', 'Fermer', () => this.fermer(id)));
      if (livre) { const s = h('select'); s.setAttribute('aria-label', 'Aller à la page'); s.append(new Option('Titre', '0')); ENEIDE.forEach((p, i) => s.append(new Option('page ' + p.page, String(i + 1)))); s.value = String(v.face); s.onchange = () => tourner(+s.value); const a = bt('‹', 'Page précédente', () => tourner(v.face - 1)), b = bt('›', 'Page suivante', () => tourner(v.face + 1)); a.disabled = v.face === 0; b.disabled = v.face === doc.faces.length - 1; nav.append(a, s, b); if (this.app.e.verre.pose) nav.append(bt('Retirer le verre', 'Retirer la plaque de verre', () => { const q = this.app.e; q.verre.pose = false; q.lieu.verre = 'main'; son('prise'); this.app.change(); actions(); maj(); })); el.append(nav); }
      if (ecrits) { if (v.face === 0) nav.append(bt('Briser le sceau et déplier', 'Briser le sceau et déplier', () => { if (lireEcrits(this.app.e)) { this.app.change(); tourner(1); this.app.finir(); } }, 'fort')); else { nav.append(bt('La lettre', 'La lettre', () => tourner(1)), bt('Sur une promenade', 'Sur une promenade', () => tourner(2)), bt('Sur ce qui ne change pas', 'Sur ce qui ne change pas', () => tourner(3))); } el.append(nav); }
    };
    const maj = () => {
      if (!cv) return; const r = vue.getBoundingClientRect(); if (!r.width) return; const l = Math.min(r.width - 14, ((r.height - 14) * cv.width) / cv.height), H = (l * cv.height) / cv.width; v.larg = l; const mx = Math.max(0, (l * v.z - r.width) / 2 + 24), my = Math.max(0, (H * v.z - r.height) / 2 + 24); v.x = Math.min(mx, Math.max(-mx, v.x)); v.y = Math.min(my, Math.max(-my, v.y)); page.style.width = l * v.z + 'px'; page.style.height = H * v.z + 'px'; page.style.transform = `translate(${v.x}px,${v.y}px)`;
      if (livre) { const q = this.app.e.verre; if (q.pose && v.face > 0) { if (!v.verre) { v.verre = document.createElement('canvas'); v.verre.width = LIVRE.w; v.verre.height = LIVRE.h; v.verre.getContext('2d')!.drawImage(plaqueVerre(), 0, 0); v.verre.className = 'verre'; } if (!v.verre.isConnected || v.verre.parentElement !== page) { page.append(v.verre); actions(); } const k = (l * v.z) / LIVRE.w * LIVRE.cell; v.verre.style.transform = `translate(${q.x * k}px,${q.y * k}px)`; } else v.verre?.remove(); }
    };
    // glisser : déplace la feuille agrandie, ou le verre s'il est sous le doigt
    const pt = new Map<number, { x: number; y: number }>(); let mode = '', ecart = 0;
    vue.onpointerdown = (ev) => { if (this.app.sel && this.appliquer(this.app.sel, ev.clientX, ev.clientY)) return; vue.setPointerCapture(ev.pointerId); pt.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); const q = this.app.e.verre; mode = 'page'; if (livre && q.pose && v.face > 0) { const r = page.getBoundingClientRect(), k = r.width / LIVRE.w, a = (ev.clientX - r.left) / k / LIVRE.cell - LIVRE.x / LIVRE.cell - q.x, b = (ev.clientY - r.top) / k / LIVRE.cell - LIVRE.y / LIVRE.cell - q.y; if (a > 7.7 && a < 31.3 && b > -1.8 && b < 20.4) mode = 'verre'; } if (pt.size === 2) { mode = 'pince'; const [A, B] = [...pt.values()]; ecart = Math.hypot(A.x - B.x, A.y - B.y); } };
    vue.onpointermove = (ev) => { const a = pt.get(ev.pointerId); if (!a) return; const dx = ev.clientX - a.x, dy = ev.clientY - a.y; a.x = ev.clientX; a.y = ev.clientY; if (mode === 'pince' && pt.size === 2) { const [A, B] = [...pt.values()], d = Math.hypot(A.x - B.x, A.y - B.y); zoom(d / ecart, (A.x + B.x) / 2, (A.y + B.y) / 2); ecart = d; } else if (mode === 'verre') { const k = (v.larg * v.z) / LIVRE.w * LIVRE.cell, q = this.app.e.verre; q.x = Math.min(14, Math.max(-12, q.x + dx / k)); q.y = Math.min(16, Math.max(-12, q.y + dy / k)); maj(); } else { v.x += dx; v.y += dy; maj(); } };
    vue.onpointerup = vue.onpointercancel = (ev) => { pt.delete(ev.pointerId); if (mode === 'verre') { const q = this.app.e.verre; if (Math.hypot(q.x, q.y) < 0.45 && (q.x || q.y)) { q.x = q.y = 0; son('pose'); maj(); } this.app.sauver(); } if (!pt.size) mode = ''; };
    vue.addEventListener('wheel', (ev) => { ev.preventDefault(); zoom(Math.exp(-ev.deltaY * 0.0016), ev.clientX, ev.clientY); }, { passive: false }); vue.ondblclick = (ev) => { if (mode !== 'verre') zoom(v.z > 1.6 ? 0.01 : 2.2, ev.clientX, ev.clientY); };
    poser(); return v;
  }
}
