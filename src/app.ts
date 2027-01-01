import * as THREE from 'three';
import { CONTENANTS, LIEUX, OBJETS, SERRURES, type BoxId, type ItemId, type LockId } from './data';
import { creerBoite, RANGEMENT, type Boite } from './gfx/boites';
import { DOCS } from './gfx/docs';
import { estBoite, objet, petite } from './gfx/objets';
import { contact } from './gfx/mat';
import { creerMaquette } from './gfx/maquette';
import type { Scene3D, Toucher } from './gfx/scene';
import * as P from './logic/partie';
import { Lecteur } from './ui/lecteur';
import { Interface } from './ui/interface';
import { vueBoite, vuePot, vuePour, vueZone, type Vue } from './vues';
import { Intro } from './ui/intro';
import { foyer, jouerMusique, son } from './audio';
import { contexteSalle } from './ui/indices';

export const CLE = 'atelier-euler/partie', CLE_R = 'atelier-euler/reglages';
/** Chef d'orchestre : relie l'état de la partie, la scène et l'interface. */
export class App {
  e: P.Etat; private portables: Partial<Record<BoxId, Boite>> = {}; pile: Vue[] = []; sel: ItemId | null = null; lecteur: Lecteur; ui: Interface; private anciens: P.Etat | null; private temps = 0; get horloge() { return this.temps; } private dernier = 0; private attente = 0; reduit = false; private chaud: (() => void)[] = []; private ombre = contact(2.4, 1.9, 0, 0.095, 0, 0.5); jeu = false; intro: Intro;
  constructor(public s: Scene3D) {
    this.anciens = P.restaurer(lire(CLE)); this.e = this.anciens ?? P.nouvellePartie(); this.ombre.visible = false; s.salle.etabli.add(this.ombre); this.intro = new Intro(this); this.ui = new Interface(this); this.lecteur = new Lecteur(this); this.salle.cle; this.brancher(); this.synchroniser(true);
  }
  get aSauvegarde() { if (!this.anciens) return false; const n = P.nouvellePartie() as any, v = this.anciens as any; return Object.keys(n).some((k) => k !== 'indices' && JSON.stringify(n[k]) !== JSON.stringify(v[k])); }
  /* ── Vues ── */
  salle: Vue = (() => { const a = this; return { cle: 'salle', get indice() { return contexteSalle(a.e); }, pose: () => a.s.salle.vues.salle, clic(t: Toucher | null) { const z = t?.tags.findLast((k) => k.startsWith('zone:'))?.slice(5); if (z) a.versZone(z); }, appliquer(it: ItemId, t: Toucher | null) { const z = t?.tags.findLast((k) => k.startsWith('zone:'))?.slice(5); if (!z) return false; a.versZone(z); return a.vue.appliquer?.(it, t) ?? false; } } as Vue; })();
  get vue(): Vue { return this.pile.at(-1) ?? this.salle; }
  versZone(z: string) { this.aller(z in CONTENANTS && z !== 'classeur' ? vueBoite(this, z as BoxId) : z === 'pot' ? vuePot(this) : vueZone(this, z)); }
  aller(v: Vue) { this.vue.quitter?.(); this.pile.push(v); this.montrer(); }
  retour() { if (!this.pile.length) return; this.vue.quitter?.(); this.pile.pop(); this.montrer(); }
  versSalle() { while (this.pile.length) { this.vue.quitter?.(); this.pile.pop(); } this.montrer(); }
  examiner(id: ItemId) { if (OBJETS[id].genre === 'document' && id !== 'ecrits') return this.lecteur.ouvrir(id); if (id === 'ecrits') return this.lecteur.ouvrir(id, this.e.victoire ? 1 : 0); const v = vuePour(this, id); if (!v) return this.dire('Il faudrait un cadre pour assembler ces pièces.'); if (this.vue.cle === v.cle) return; while (this.pile.length && this.vue.objet) { this.vue.quitter?.(); this.pile.pop(); this.vue.entrer?.(); } this.aller(v); }
  private montrer() { this.s.volumes = this.vue === this.salle; this.vue.entrer?.(); this.recadrer(); this.ui.maj(); this.s.salir(); }
  recadrer() { this.s.duree = this.reduit ? 0.001 : 0.95; this.s.aller(this.vue.pose(), this.ui.zoneLibre(), this.reduit); }
  poserEtabli(o: THREE.Object3D) { const g = this.s.salle.etabli; o.visible = true; o.position.set(0, 0.09, 0); o.rotation.set(0, 0, 0); g.add(o); this.ombre.visible = true; this.s.salir(); }
  viderEtabli() { const g = this.s.salle.etabli; for (const c of [...g.children]) if (c.userData.etabli === undefined && !c.userData.fixe) g.remove(c); this.ombre.visible = false; this.synchroniser(); }
  /* ── Objets ── */
  boite(id: BoxId): Boite { const r = this.s.salle.boites as Record<string, Boite>; if (r[id]) return r[id]; return (this.portables[id] ??= this.preparer(creerBoite(id))); }
  private preparer(b: Boite) { for (const l of b.serrures) l.regler(this.e.serrures[l.id].molettes, this.e.serrures[l.id].ouverte, true); b.regler(this.e.couvercles[b.id], true); return b; }
  modele(id: ItemId): THREE.Object3D { return estBoite(id) ? this.boite(id).g : objet(id); }
  private toutesBoites() { return [...Object.values(this.s.salle.boites), ...Object.values(this.portables)] as Boite[]; }
  /** Replace chaque objet là où l'état dit qu'il se trouve. Un seul exemplaire par objet. */
  synchroniser(net = false) {
    const S = this.s.salle, e = this.e; for (const g of S.etabli.children) g.userData.fixe ??= net ? true : undefined;
    const poser = (id: ItemId, g: THREE.Object3D, p: [number, number, number?, number?]) => { const o = this.modele(id); if (o.parent !== g) g.add(o); o.visible = true; o.position.set(p[0], p[3] ?? 0, p[1]); o.rotation.set(0, p[2] ?? 0, 0); };
    for (const [b, d] of Object.entries(CONTENANTS) as [BoxId, (typeof CONTENANTS)[BoxId]][]) { if (!e.couvercles[b] || !P.boiteAccessible(e, b)) continue; const g = b === 'classeur' ? S.classeur : b === 'tiroir' ? S.tiroir.dedans : this.boite(b).dedans; for (const it of d.contenu) if (e.lieu[it] === `dans:${b}`) poser(it, g, b === 'classeur' ? (it === 'lettre' ? [0.12, 0.05, -0.07, 0.03] : [0, 0, 0.05]) : b === 'tiroir' ? [0, 0.1, 0.1] : (RANGEMENT[b]?.[it] ?? [0, 0])); else if (this.enfant(g, it)) this.modele(it).removeFromParent(); }
    const L = objet('s6'); if (e.lieu.s6 === 'piece:livres') { S.spots.livres.add(L); L.rotation.set(Math.PI / 2, 0.95, Math.PI / 2, 'YXZ'); L.position.set(0.16, 0.95, 0.12); } else if (L.parent === S.spots.livres) L.removeFromParent(); for (const [i, s, p] of [['s1', 'compas', [0, 0, 0]], ['s4', 'manteau', [0, 0, 0]]] as const) if (e.lieu[i] === `piece:${s}`) poser(i, S.spots[s], p as any); else if (objet(i).parent === S.spots[s]) objet(i).removeFromParent();
    if (e.lieu.maquette === 'main' || e.couvercles.ponts) { const m = creerMaquette(); m.pont.visible = e.maquette.pont; m.encoches.visible = !e.maquette.pont; m.pion.position.set(LIEUX.V.x, 0.25, 0); } S.eneide.visible = e.lieu.eneide === 'piece:rayon'; S.tiroir.cible = e.couvercles.tiroir ? 1 : 0; if (net) S.tiroir.t = S.tiroir.cible; S.pot.feuille.visible = e.pot.feuille; S.pot.mat.uniforms.pose.value = e.pot.feuille ? 1 : 0; S.pot.vase.position.set(e.pot.x, 0, e.pot.z); if (net) for (const b of this.toutesBoites()) this.preparer(b); this.s.salir();
  }
  private enfant(g: THREE.Object3D, id: ItemId) { return estBoite(id) ? this.portables[id]?.g.parent === g : g.children.some((c) => c.name === id); }
  private idTag(k: string): ItemId | null { const m = /^(item|box|piece):(\w+)$/.exec(k); return m && m[2] in OBJETS ? (m[2] as ItemId) : null; }
  objetDans(tags: string[], b: BoxId): ItemId | null { for (const k of tags) { const i = this.idTag(k); if (i && this.e.lieu[i] === `dans:${b}` && this.e.couvercles[b]) return i; } return null; }
  objetPose(k: string, z: string): ItemId | null { const i = this.idTag(k); if (!i) return null; const l = this.e.lieu[i]; return l === ({ etagere: 'piece:livres', compas: 'piece:compas', manteau: 'piece:manteau' } as any)[z] || (z === 'etagere' && l === 'piece:rayon') ? i : null; }
  prendre(id: ItemId, muet = false) { const o = id === 'eneide' ? this.s.salle.eneide : this.modele(id), p = new THREE.Vector3(); new THREE.Box3().setFromObject(o).getCenter(p); if (!P.prendre(this.e, id)) return; if (!muet) son(OBJETS[id].genre === 'document' ? 'papier' : 'prise'); const q = this.s.ecran(p); if (o.parent && id !== 'eneide') o.removeFromParent(); this.synchroniser(); this.ui.ranger(id, q.x, q.y); this.change(); if (!muet && OBJETS[id].genre === 'document') this.lecteur.ouvrir(id); }
  toutPrendre(b: BoxId) { son('prise'); for (const i of P.contenu(this.e, b)) this.prendre(i, true); }
  ouvrirBoite(b: BoxId) { const m = this.boite(b); if (!P.ouvrirCouvercle(this.e, b)) { son('refus'); m.refus(); this.dire(CONTENANTS[b].serrures.length > 1 && CONTENANTS[b].serrures.some((l) => this.e.serrures[l].ouverte) ? 'Un cadenas tient encore.' : 'Le couvercle ne bouge pas.'); return; } son('couvercle'); this.synchroniser(); m.regler(true); this.change(); this.prechauffer(); }
  tiroir() { const o = this.e.couvercles.tiroir; if (o) P.fermerCouvercle(this.e, 'tiroir'); else P.ouvrirCouvercle(this.e, 'tiroir'); son('bois'); this.synchroniser(); this.change(); }
  essayerCle(l: LockId, it: ItemId): boolean { if (SERRURES[l].type !== 'cle') return false; const s = this.boite(P.boiteDe(l)).serrures[0]; if (P.appliquerCle(this.e, l, it)) { son('cle'); s.regler([], true); this.choisir(null); this.change(); if (this.vue.cle.startsWith('serrure:')) setTimeout(() => this.vue.cle === 'serrure:' + l && this.retour(), 900); } else { son('refus'); s.refus(); this.dire('Cela n’entre pas dans cette serrure.'); } return true; }
  poserFeuille(it: ItemId): boolean { if (it !== 'anamorphose') { this.dire('Le pot n’en a pas besoin.'); return true; } if (!P.enMain(this.e, it)) return false; this.e.pot.feuille = true; this.e.lieu.anamorphose = 'fixe'; this.lecteur.ouverts.some((v) => v.id === 'anamorphose') && this.lecteur.fermer('anamorphose'); son('papier'); this.choisir(null); this.synchroniser(); this.change(); return true; }
  choisir(id: ItemId | null) { this.sel = id; this.ui.maj(); }
  finir() { son('final'); this.ui.finir(); }
  /** Fabrique en temps mort les objets qui seront bientôt visibles, pour éviter les à-coups. */
  prechauffer() { this.chaud = []; for (const [b, d] of Object.entries(CONTENANTS) as [BoxId, (typeof CONTENANTS)[BoxId]][]) if (!this.e.couvercles[b] && P.boiteAccessible(this.e, b)) for (const i of d.contenu) this.chaud.push(() => { this.modele(i); this.vignette(i); }); }
  private vign: Partial<Record<ItemId, string>> = {};
  vignette(id: ItemId): string { if (this.vign[id]) return this.vign[id]!; if (OBJETS[id].genre === 'document') return (this.vign[id] = petite(DOCS[id]!.faces[0](), 150).toDataURL()); return (this.vign[id] = this.s.vignette(id === 'sachet' ? objet('sachet') : this.modele(id))); }
  /* ── État ── */
  change() { this.sauver(); if (this.vue.cle === 'pot') this.synchroniser(); this.ui.maj(); this.s.salir(); }
  private min = 0; sauver() { if (!this.jeu) return; clearTimeout(this.min); this.min = window.setTimeout(() => this.ecrire(), 120); }
  ecrire() { if (this.jeu) try { localStorage.setItem(CLE, P.serialiser(this.e)); } catch { this.dire('La sauvegarde automatique est indisponible dans ce navigateur.'); } }
  outils() { this.ui.outils(); }
  dire(t: string) { this.ui.dire(t); }
  /** Seul chemin vers une partie neuve : efface, montre la porte, puis ouvre l'atelier. */
  commencer() { this.nouvelle(); this.jeu = false; this.ui.maj(); this.s.aller(this.salle.pose(), this.ui.zoneLibre(), true); this.intro.lancer(() => { this.jeu = true; this.ui.maj(); this.recadrer(); }); }
  private nouvelle() { document.querySelector('.fin')?.remove(); this.lecteur.toutFermer(); this.versSalle(); this.sel = null; for (const id of Object.keys(OBJETS) as ItemId[]) if (!estBoite(id)) { const o = this.vign[id] || P.objetVisible(this.e, id) ? objet(id) : null; o?.removeFromParent(); } for (const b of Object.values(this.portables)) b!.g.removeFromParent(); this.e = P.nouvellePartie(); this.synchroniser(true); this.jeu = true; this.ecrire(); this.ui.maj(); }
  /* ── Entrées ── */
  private brancher() {
    const cv = this.s.cv; let act = false, bouge = false, x0 = 0, y0 = 0, lx = 0, ly = 0, pid = -1, t0: Toucher | null = null;
    cv.addEventListener('pointerdown', (ev) => { if (!this.jeu || pid >= 0 || ev.button) return; pid = ev.pointerId; cv.setPointerCapture(pid); x0 = lx = ev.clientX; y0 = ly = ev.clientY; bouge = false; t0 = this.s.toucher(x0, y0); act = !this.sel && !!this.vue.prise?.(t0, x0, y0); });
    cv.addEventListener('pointermove', (ev) => { if (pid < 0) { if (this.jeu && ev.pointerType === 'mouse') this.survol(ev.clientX, ev.clientY); return; } if (ev.pointerId !== pid) return; if (!bouge && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 7) return; if (!bouge) { bouge = true; lx = x0; ly = y0; } if (act) this.vue.glisse?.(ev.clientX, ev.clientY, ev.clientX - lx, ev.clientY - ly); lx = ev.clientX; ly = ev.clientY; });
    const fin = (ev: PointerEvent) => { if (ev.pointerId !== pid) return; pid = -1; const v = this.vue; if (bouge) { if (act) v.lache?.(ev.clientX, ev.clientY); act = false; return; } const etait = act; act = false; if (etait) v.lache && v.cle !== 'cylindre' && v.cle !== 'demis' ? v.lache(x0, y0) : 0; if (ev.type === 'pointercancel') return; if (this.sel) { this.utiliser(this.sel, x0, y0); return; } v.clic?.(t0, x0, y0); };
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin); cv.addEventListener('wheel', (ev) => { ev.preventDefault(); if (this.jeu && Math.abs(ev.deltaY) > 3) { const n = performance.now(); if (n - this.attente > 70) { this.attente = n; this.vue.roulette?.(ev.deltaY, this.s.toucher(ev.clientX, ev.clientY)); } } }, { passive: false }); cv.addEventListener('contextmenu', (ev) => ev.preventDefault());
    addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && this.jeu && this.ui.modale) { this.ui.fermer(); return; } if (!this.jeu || this.ui.modale || /^(TEXTAREA|SELECT|INPUT)$/.test((ev.target as HTMLElement).tagName)) { return; } if (ev.key === 'Escape') { if (this.sel) this.choisir(null); else if (!this.lecteur.fermerDroite()) this.retour(); return; } if ((ev.target as HTMLElement).tagName === 'BUTTON' && ev.key === 'Enter') return; if (this.vue.touche?.(ev.key)) ev.preventDefault(); });
    addEventListener('resize', () => { this.s.taille(innerWidth, innerHeight); this.lecteur.redim(); }); addEventListener('pagehide', () => this.ecrire());
  }
  private survol(x: number, y: number) { const n = performance.now(); if (n - this.attente < 60) return; this.attente = n; const t = this.s.toucher(x, y), v = this.vue; let on = false; if (t) { if (v === this.salle) on = t.tags.some((k) => k.startsWith('zone:')); else on = t.tags.some((k) => /^(lock|molette|plot|piece|bande|lien|encoches|pot$|part|lid|item|box)/.test(k)); } this.s.cv.style.cursor = this.sel ? 'crosshair' : on ? 'pointer' : 'default'; }
  /** Applique l'objet choisi à l'endroit touché. */
  utiliser(id: ItemId, x: number, y: number) { if (this.lecteur.appliquer(id, x, y)) return; const t = this.s.toucher(x, y); if (!this.vue.appliquer?.(id, t)) { if (OBJETS[id].genre === 'objet' || id === 'anamorphose') this.dire('Rien ne se passe.'); } this.choisir(null); }
  /* ── Boucle ── */
  demarrer() {
    this.dernier = performance.now(); let rendu = 0; const boucle = (n: number) => {
      requestAnimationFrame(boucle); const dt = Math.min(0.05, (n - this.dernier) / 1000); this.dernier = n; this.temps += dt; jouerMusique(); if (this.intro.active) { foyer(dt); if (this.ui.reg.reduit ? n - rendu > 30 : true) { rendu = n; this.intro.maj(dt); this.s.rendre(); } return; } let act = this.s.avancer(dt), om = false; for (const b of this.toutesBoites()) om = b.maj(this.reduit ? 1 : dt) || om; const T = this.s.salle.tiroir; if (T.t !== T.cible) { T.t = this.reduit ? T.cible : T.cible > T.t ? Math.min(1, T.t + dt * 2.2) : Math.max(0, T.t - dt * 2.2); om = true; } T.g.position.z = 2.5 * T.t * T.t * (3 - 2 * T.t); if (this.vue.maj?.(dt)) om = true; if (om) this.s.salir(); act ||= om; foyer(dt);
      if (!act && this.chaud.length && !this.s.enMouvement) { this.chaud.shift()!(); this.s.salir(); }
      // au repos, une image sur deux suffit au feu
      if (act || n - rendu > 30) { rendu = n; this.s.salle.maj(this.reduit ? 3.2 : this.temps); this.s.rendre(); }
    }; requestAnimationFrame(boucle); this.prechauffer();
  }
}
export function lire(k: string) { try { return localStorage.getItem(k); } catch { return null; } }
