import * as THREE from 'three';
import { ANAMORPHOSE as AN, CONTENANTS, CYLINDRE, LIAISONS, PIECES, PLATEAUX, SACHET, SERRURES, TROUS, type BoxId, type Dir, type ItemId, type LiaisonId, type LockId, type PieceId, type PlateauId, type Pose as PoseT, type StripId } from './data';
import type { App } from './app';
import type { Toucher } from './gfx/scene';
import type { Pose } from './gfx/salle';
import { TU, type Boite } from './gfx/boites';
import { angleCylindre, BORD, bandeMobile, creerPiece, plotMobile, EP_PIECE, feuillet, hauteurPlot, LS, objet, PAS, posTrou, YP } from './gfx/objets';
import { creerMaquette, dessinerTrace } from './gfx/maquette';
import { P5, LARG, HAUT, PARCH, dechirure } from './gfx/docs';
import * as P from './logic/partie';
import { accrocher, dims, verifierPose } from './logic/tangram';
import { lieux, position } from './logic/ponts';
import { LIEUX } from './data';
import { son } from './audio';

export interface Outil { nom: string; faire(): void; actif?: boolean; fort?: boolean; off?: boolean; info?: boolean }
export interface Vue {
  cle: string; indice: string; pose(): Pose; outils?(): Outil[]; entrer?(): void; quitter?(): void;
  clic?(t: Toucher | null, x: number, y: number): void; prise?(t: Toucher | null, x: number, y: number): boolean; glisse?(x: number, y: number, dx: number, dy: number): void; lache?(x: number, y: number): void;
  appliquer?(id: ItemId, t: Toucher | null): boolean; touche?(k: string): boolean; roulette?(d: number, t: Toucher | null): void; maj?(dt: number): boolean; objet?: ItemId; readonly choisie?: string | null;
}
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tag = (t: Toucher | null, p: string) => t?.tags.find((k) => k.startsWith(p))?.slice(p.length);
const Y0 = 0.09; // dessus du sous-main
function poseEtabli(a: App, w: number, h: number, dir: [number, number, number] = [0, 8.6, 6.2], c: [number, number, number] = [0, 0.3, 0]): Pose { const g = a.s.salle.etabli; return { cible: g.localToWorld(v3(...c)), pos: g.localToWorld(v3(c[0] + dir[0], c[1] + dir[1], c[2] + dir[2])), w, h }; }
const local = (a: App, x: number, y: number, h: number) => { const p = a.s.plan(x, y, a.s.salle.etabli.position.y + h); return p && a.s.salle.etabli.worldToLocal(p); };

/* ── Boîtes ── */
export function vueBoite(a: App, id: BoxId): Vue {
  const b = a.boite(id), piece = CONTENANTS[id].lieu === 'piece';
  const indice = () => ({ mallette: P.verrouillee(a.e, 'mallette') ? 'tableau' : 'mallette', boxPlots: 'carre', boxDouble: a.e.serrures.l_reflet.ouverte ? 'solides' : 'pot', coffre: 'coffre', ponts: P.verrouillee(a.e, 'ponts') ? 'coffre' : 'ponts', boxHeure: P.nbLang(a.e) < 7 ? 'languettesManquent' : 'languettes', boxCarres: 'tangram', livre: 'livre', bocal: 'maquette', boxBois: a.e.maquette.pont ? 'maquette' : 'nouveauPont', finale: P.verrouillee(a.e, 'finale') ? (a.e.lieu.parchemin === 'absent' ? 'parchemin' : 'eneide') : 'finale', boxEcrits: 'derniere' } as Record<string, string>)[id] ?? 'mallette';
  const fermer = () => { P.fermerCouvercle(a.e, id); b.regler(false); son('couvercle'); a.change(); a.outils(); }; // seulement une fois vidée
  return {
    cle: 'boite:' + id, get indice() { return indice(); }, objet: piece ? undefined : (id as ItemId),
    pose: () => (piece ? a.s.salle.vues[id] : poseEtabli(a, Math.max(2.6, b.w * 1.3), Math.max(2.1, (b.d + b.h) * 1.12), id === 'bocal' ? [0, 9, 4.2] : [0, 6.6, 7.2], [0, b.h * 0.45, 0])),
    entrer() { if (!piece) { a.poserEtabli(b.g); } }, quitter() { if (!piece) a.viderEtabli(); },
    outils() { const o: Outil[] = []; if (!a.e.couvercles[id] && !P.verrouillee(a.e, id)) o.push({ nom: 'Soulever le couvercle', fort: true, faire: () => a.ouvrirBoite(id) }); if (a.e.couvercles[id] && P.contenu(a.e, id).length > 1) o.push({ nom: 'Tout prendre', faire: () => a.toutPrendre(id) }); if (a.e.couvercles[id] && !P.contenu(a.e, id).length) o.push({ nom: 'Refermer', faire: fermer }); return o; },
    clic(t) {
      if (!t) return; const it = a.objetDans(t.tags, id); if (it) return a.prendre(it); const l = tag(t, 'lock:') as LockId | undefined; if (l && !a.e.serrures[l].ouverte) return a.aller(vueSerrure(a, l));
      if (t.tags.includes('lid:' + id) || t.tags.includes('box:' + id)) { if (!a.e.couvercles[id]) a.ouvrirBoite(id); else if (t.tags.includes('lid:' + id) && P.contenu(a.e, id).length === 0) fermer(); }
    },
    appliquer(it, t) { if (!t || !(t.tags.includes('box:' + id) || t.tags.some((k) => k.startsWith('lock:')))) return false; const l = CONTENANTS[id].serrures.find((k) => SERRURES[k].type === 'cle' && !a.e.serrures[k].ouverte); return l ? a.essayerCle(l, it) : false; },
  };
}
/* ── Serrures ── */
export function vueSerrure(a: App, id: LockId): Vue {
  const bx = P.boiteDe(id), b = a.boite(bx), s = b.serrures.find((k) => k.id === id)!, d = SERRURES[id], n = d.type === 'molettes' ? d.code.length : 0; let sel = 0, acc = 0, m = -1, bouge = false, fini = 0;
  const regler = () => s.regler(a.e.serrures[id].molettes, a.e.serrures[id].ouverte); const e = () => a.e.serrures[id];
  const tourne = (i: number, k: number) => { if (e().ouverte) return; P.tourner(a.e, id, i, k); sel = i; son('cran'); regler(); a.sauver(); };
  const geste = (k: Dir) => { if (e().ouverte) return; P.gesteLevier(a.e, id, k); s.levier!(k); son('cran'); a.sauver(); a.outils(); };
  const ouvrir = () => { if (e().ouverte) return; if (P.essayer(a.e, id)) { son('ouvre'); regler(); fini = 0.95; a.change(); } else { son('refus'); s.refus(); a.sauver(); a.outils(); } };
  const centre = () => s.g.getWorldPosition(v3(0, 0, 0));
  const indice = id === 'l_dir' ? 'levier' : { l_plots: 'carre', l_reflet: 'pot', l_solides: 'solides', l_coffre: 'coffre', l_ponts: 'coffre', l_heure: 'heure', l_carres: 'tangram', l_livre: 'livre', l_bocal: 'maquette', l_bois: a.e.maquette.pont ? 'maquette' : 'nouveauPont', l_finale: 'eneide', l_ecrits: 'derniere' }[id as string]!;
  return {
    cle: 'serrure:' + id, indice, objet: CONTENANTS[bx].lieu === 'objet' ? (bx as ItemId) : undefined,
    pose() { const c = centre(), dir = v3(0, 0, 1).applyQuaternion(s.g.getWorldQuaternion(new THREE.Quaternion())), k = s.largeur; c.y += k * 0.1; return { cible: c, pos: c.clone().addScaledVector(dir, 4.6 + k).add(v3(0, 1.5, 0)), w: k * 2.5, h: Math.max(k * 1.5, 1.35) }; },
    entrer() { if (CONTENANTS[bx].lieu === 'objet') a.poserEtabli(b.g); }, quitter() { if (CONTENANTS[bx].lieu === 'objet') a.viderEtabli(); },
    outils() { if (d.type === 'cle') return [{ nom: e().ouverte ? 'Ouvert' : 'Il faut une clé', info: true, faire() {} }]; if (e().ouverte) return []; const o: Outil[] = [{ nom: 'Ouvrir', fort: true, faire: ouvrir }]; if (d.type === 'levier') { o.unshift({ nom: e().gestes.length ? '●'.repeat(e().gestes.length) : 'Aucun geste', info: true, faire() {} }); o.push({ nom: 'Remettre à zéro', faire: () => { e().gestes = []; son('cran'); a.sauver(); a.outils(); } }); } return o; },
    prise(t) { const i = tag(t, 'molette:'); m = i === undefined ? -1 : +i; acc = 0; bouge = false; return m >= 0 || d.type === 'levier'; },
    glisse(_x, _y, dx, dy) { if (d.type === 'levier') { acc += 0; const r = this as any; r.sx = (r.sx ?? 0) + dx; r.sy = (r.sy ?? 0) + dy; return; } if (m < 0) return; acc += dy; const pas = 34; while (Math.abs(acc) >= pas) { const k = Math.sign(acc); acc -= k * pas; bouge = true; tourne(m, k); } },
    lache() { const r = this as any; if (d.type === 'levier') { const X = r.sx ?? 0, Y = r.sy ?? 0; r.sx = r.sy = 0; if (Math.max(Math.abs(X), Math.abs(Y)) > 22) geste(Math.abs(X) > Math.abs(Y) ? (X > 0 ? 'D' : 'G') : Y > 0 ? 'B' : 'H'); } },
    clic(t, x, y) { const l = tag(t, 'lock:'); if (l !== id) return; if (d.type === 'levier') { const c = a.s.ecran(centre()), X = x - c.x, Y = y - c.y; if (Math.hypot(X, Y) > 14) geste(Math.abs(X) > Math.abs(Y) ? (X > 0 ? 'D' : 'G') : Y > 0 ? 'B' : 'H'); return; } const i = tag(t, 'molette:'); if (i !== undefined && !bouge) tourne(+i, y < a.s.ecran(centre()).y ? 1 : -1); else if (i === undefined && d.type === 'molettes') ouvrir(); },
    roulette(k, t) { const i = tag(t, 'molette:'); if (i !== undefined) tourne(+i, k > 0 ? 1 : -1); },
    touche(k) { if (d.type === 'levier') { const g = ({ ArrowUp: 'H', ArrowDown: 'B', ArrowLeft: 'G', ArrowRight: 'D' } as Record<string, Dir>)[k]; if (g) return geste(g), true; } if (n) { if (k === 'ArrowLeft' || k === 'ArrowRight') { sel = (sel + (k === 'ArrowRight' ? 1 : n - 1)) % n; s.molettes[sel].rotation.x += 0.12; son('cran'); regler(); return true; } if (k === 'ArrowUp' || k === 'ArrowDown') return tourne(sel, k === 'ArrowUp' ? 1 : -1), true; if (/^\d$/.test(k)) { const c = e().molettes[sel]; if (!e().ouverte) { P.tourner(a.e, id, sel, +k - c); son('cran'); regler(); a.sauver(); sel = (sel + 1) % n; } return true; } } if (k === 'Enter' && d.type !== 'cle') return ouvrir(), true; return false; },
    appliquer(it, t) { return !!t && t.tags.some((k) => k === 'lock:' + id || k === 'box:' + bx) && d.type === 'cle' && a.essayerCle(id, it); },
    maj(dt) { if (fini > 0) { fini -= dt; if (fini <= 0) { fini = 0; if (a.vue === (this as Vue)) a.retour(); } } return false; },
  };
}
/* ── Zones de la pièce ── */
export function vueZone(a: App, z: string): Vue {
  const S = a.s.salle, ind: Record<string, string> = { tableau: 'tableau', etagere: 'languettesManquent', compas: 'languettesManquent', manteau: 'languettesManquent', secretaire: 'pot', classeur: 'depart' };
  return { cle: 'zone:' + z, indice: ind[z] ?? 'depart', pose: () => S.vues[z], outils() { return z === 'classeur' && P.contenu(a.e, 'classeur').length ? [{ nom: 'Prendre les feuilles', faire: () => a.toutPrendre('classeur') }] : z === 'secretaire' ? [{ nom: 'Regarder le pot', faire: () => a.aller(vuePot(a)) }, { nom: a.e.couvercles.tiroir ? 'Fermer le tiroir' : 'Ouvrir le tiroir', faire: () => a.tiroir() }] : []; },
    clic(t) { if (!t) return; for (const k of t.tags) { const it = a.objetPose(k, z); if (it) return a.prendre(it); } if (z === 'secretaire') { if (t.tags.includes('zone:pot')) return a.aller(vuePot(a)); if (t.tags.includes('lid:tiroir')) { const it = a.objetDans(t.tags, 'tiroir'); return it ? a.prendre(it) : a.tiroir(); } } if (z === 'classeur') { const it = a.objetDans(t.tags, 'classeur'); if (it) a.prendre(it); } },
    appliquer(it, t) { if (z === 'secretaire' && t?.tags.includes('zone:pot')) { a.aller(vuePot(a)); return a.poserFeuille(it); } return false; } };
}
export function vuePot(a: App): Vue {
  const p = a.s.salle.pot; let pris = false, ec = v3(0, 0, 0); const sol = (x: number, y: number) => { const q = a.s.plan(x, y, p.g.getWorldPosition(v3(0, 0, 0)).y + 0.35); return q && p.g.worldToLocal(q); };
  return { cle: 'pot', indice: 'pot', pose: () => a.s.salle.vues.pot,
    outils() { return a.e.pot.feuille ? [{ nom: 'Reprendre la feuille', faire: () => { a.e.pot.feuille = false; a.e.lieu.anamorphose = 'main'; son('papier'); a.change(); } }] : [{ nom: 'Le pot peut glisser', info: true, faire() {} }]; },
    prise(t, x, y) { if (!t?.tags.includes('pot')) return false; const q = sol(x, y); if (!q) return false; ec = p.vase.position.clone().sub(q); return (pris = true); },
    glisse(x, y) { const q = pris && sol(x, y); if (!q) return; const f = AN.feuille; p.vase.position.set(THREE.MathUtils.clamp(q.x + ec.x, -f.w / 2 + 0.2, f.w / 2 - 0.2), 0, THREE.MathUtils.clamp(q.z + ec.z, -f.h / 2 + 0.25, f.h / 2 - 0.3)); a.e.pot.x = p.vase.position.x; a.e.pot.z = p.vase.position.z; a.s.salir(); },
    lache() { pris = false; const c = AN.cible; if (Math.hypot(a.e.pot.x - c.x, a.e.pot.z - c.z) < 0.05) { a.e.pot.x = c.x; a.e.pot.z = c.z; p.vase.position.set(c.x, 0, c.z); } son('pose'); a.sauver(); a.s.salir(); },
    touche(k) { const d = ({ ArrowLeft: [-0.06, 0], ArrowRight: [0.06, 0], ArrowUp: [0, -0.06], ArrowDown: [0, 0.06] } as Record<string, number[]>)[k]; if (!d) return false; const f = AN.feuille; a.e.pot.x = THREE.MathUtils.clamp(a.e.pot.x + d[0], -f.w / 2 + 0.2, f.w / 2 - 0.2); a.e.pot.z = THREE.MathUtils.clamp(a.e.pot.z + d[1], -f.h / 2 + 0.25, f.h / 2 - 0.3); p.vase.position.set(a.e.pot.x, 0, a.e.pot.z); a.sauver(); a.s.salir(); return true; },
    appliquer: (it) => a.poserFeuille(it) };
}
/* ── Objet simple : seul l'objet tourne ── */
export function vueObjet(a: App, id: ItemId): Vue {
  const o = objet(id), piv = new THREE.Group(), sol = id === 'tetra' || id === 'cube' || id === 'octa'; let pris = false; const ind: Partial<Record<ItemId, string>> = { tetra: 'solides', cube: 'solides', octa: 'solides', cle1: 'coffre', cle2: 'coffre', jetonPi: 'ponts', jetonPhi: 'nouveauPont', pontAmovible: 'nouveauPont', jetonEtoile: 'finale', verre: 'eneide', sachet: 'carre' };
  const marques = () => { if (!sol) return; const m = a.e.marques[id as 'cube']; o.traverse((k) => { const p = (k.userData.tag as string)?.startsWith?.('part:') ? k.userData.tag.slice(5) : null; if (!p) return; const mt = (k as THREE.Mesh).material as THREE.MeshStandardMaterial, on = m.includes(p); mt.emissive.set(on ? 0x2f7fd0 : 0); mt.emissiveIntensity = on ? (p[0] === 'f' ? 0.4 : 1) : 0; }); };
  const r = { tetra: 0.75, cube: 0.8, octa: 0.8, sachet: 0.6, cle1: 0.6, cle2: 0.6 }[id as string] ?? 0.55;
  return { cle: 'objet:' + id, indice: ind[id] ?? 'lecture', objet: id, pose: () => poseEtabli(a, r * 3.9, r * 2.7, [0, 6.2, 7.6], [0, 1.2, 0]),
    entrer() { a.poserEtabli(piv); piv.add(o); o.visible = true; if (sol) o.position.set(0, -0.42, 0); else o.position.set(0, id === 'sachet' ? -0.4 : -0.05, 0); o.rotation.set(0, 0, 0); piv.position.y = 1.2; piv.rotation.set(sol ? 0.25 : id === 'sachet' ? 0 : 0.75, sol ? 0.5 : 0, 0); marques(); }, quitter() { a.viderEtabli(); piv.remove(o); },
    outils() { const l: Outil[] = [{ nom: 'Retourner', faire: () => { piv.rotateOnWorldAxis(v3(1, 0, 0), Math.PI); son('prise'); a.s.salir(); } }]; if (sol) l.push({ nom: 'Effacer les marques', faire: () => { a.e.marques[id as 'cube'] = []; marques(); a.sauver(); } }); return l; },
    prise() { return (pris = true); }, glisse(_x, _y, dx, dy) { if (!pris) return; piv.rotateOnWorldAxis(v3(0, 1, 0), dx * 0.011); piv.rotateOnWorldAxis(v3(1, 0, 0), dy * 0.011); a.s.salir(); }, lache() { pris = false; },
    touche(k) { const d = ({ ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] } as Record<string, number[]>)[k]; if (!d) return false; piv.rotateOnWorldAxis(v3(0, 1, 0), d[1] * 0.2); piv.rotateOnWorldAxis(v3(1, 0, 0), d[0] * 0.2); a.s.salir(); return true; },
    clic(t) { if (!sol) return; const p = tag(t, 'part:'); if (!p) return; const m = a.e.marques[id as 'cube'], i = m.indexOf(p); i < 0 ? m.push(p) : m.splice(i, 1); son('cran'); marques(); a.sauver(); } };
}
/* ── Carré percé ── */
export function vueCarre(a: App): Vue {
  const g = new THREE.Group(), pl = objet('carre'), plots = new Map<number, THREE.Group>(); let dessus = false, pris: number | null = null, sel: number | null = null, ec = v3(0, 0, 0), bouge = false; const X0 = -1.0; const libre = (n: number) => { const i = SACHET.indexOf(n); return v3(1.05 + (i % 2) * 0.55 + (i === 6 ? 0.275 : 0), 0, -0.85 + Math.floor(i / 2) * 0.55); };
  const ranger = () => { for (const [n, o] of plots) { const t = a.e.plots[n]; if (t) o.position.copy(posTrou(...t)).add(v3(X0, 0, 0)); else o.position.copy(libre(n)); o.position.y += n === sel ? 0.16 : 0; } a.s.salir(); };
  const trouPres = (p: THREE.Vector3) => { let b: [number, number] | null = null, m = PAS * 0.62; for (const t of TROUS) { const q = posTrou(...t), d = Math.hypot(q.x + X0 - p.x, q.z - p.z); if (d < m) { m = d; b = t; } } return b; };
  const poser = (n: number, t: [number, number] | null) => { P.poserPlot(a.e, n, t); sel = null; son(t ? 'bois' : 'pose'); ranger(); a.sauver(); a.outils(); };
  return { cle: 'carre', indice: 'carre', objet: 'carre', pose: () => (dessus ? poseEtabli(a, 4.3, 2.4, [0, 13, 0.35], [-0.05, 0.3, 0]) : poseEtabli(a, 4.3, 2.5, [0, 7.0, 7.0], [-0.05, 0.4, 0.05])),
    entrer() { a.poserEtabli(g); pl.position.set(X0, 0, 0); pl.rotation.set(0, 0, 0); pl.visible = true; g.add(pl); if (P.enMain(a.e, 'sachet')) for (const n of SACHET) { const o = plotMobile(n); plots.set(n, o); g.add(o); } ranger(); }, quitter() { a.viderEtabli(); g.remove(pl); plots.clear(); g.clear(); },
    outils() { return [{ nom: dessus ? 'Vue oblique' : 'Vue de dessus', faire: () => { dessus = !dessus; a.recadrer(); a.outils(); } }, { nom: 'Retirer les plots', off: !Object.values(a.e.plots).some(Boolean), faire: () => { for (const n of SACHET) a.e.plots[n] = null; son('pose'); ranger(); a.sauver(); a.outils(); } }]; },
    prise(t, x, y) { const n = tag(t, 'plot:'); if (!n) return false; pris = +n; bouge = false; const p = local(a, x, y, Y0 + 0.35); ec = p ? plots.get(pris)!.position.clone().sub(p) : v3(0, 0, 0); return true; },
    glisse(x, y) { if (pris === null) return; const p = local(a, x, y, Y0 + 0.35); if (!p) return; bouge = true; plots.get(pris)!.position.set(p.x + ec.x, 0.42, p.z + ec.z); a.s.salir(); }, lache() { if (pris !== null && bouge) { const n = pris; pris = null; poser(n, trouPres(plots.get(n)!.position)); } pris = null; },
    clic(t, x, y) { const n = tag(t, 'plot:'); if (n) { if (sel !== null && sel !== +n && a.e.plots[+n]) return poser(sel, a.e.plots[+n]); sel = sel === +n ? null : +n; son('prise'); return ranger(); } if (sel !== null) { const p = local(a, x, y, Y0 + 0.17); poser(sel, p && trouPres(p)); } }, };
}
/* ── Pièces de bois ── */
export function vueTangram(a: App, pl: PlateauId): Vue {
  const g = new THREE.Group(), T = PLATEAUX[pl], hw = (T.w / 2 + BORD) * TU, plateau = objet(pl); let pris: PieceId | null = null, sel: PieceId | null = null, bouge = false, ec = v3(0, 0, 0);
  const x1 = hw + 0.55, x2 = hw + 1.45, trays: Record<PieceId, [number, number]> = { P: [-(hw + 1.25), -0.95], C: [-(hw + 1.25), 0.85], A1: [x1, -1.15], A2: [x2, -1.15], B1: [x1, -0.25], B2: [x2, -0.25], D: [x1 + 0.4, 0.95] };
  const miens = () => P.PIECE_IDS.filter((p) => P.enMain(a.e, p) && (!a.e.pieces[p] || a.e.pieces[p]!.plateau === pl)), ailleurs = () => P.PIECE_IDS.filter((p) => a.e.pieces[p] && a.e.pieces[p]!.plateau !== pl); const rot = (p: PieceId) => a.e.pieces[p]?.pose.r ?? a.e.rotations[p];
  const ranger = () => { for (const p of P.PIECE_IDS) { const o = creerPiece(p); if (!miens().includes(p)) { if (o.parent === g) g.remove(o); continue; } g.add(o); o.visible = true; const q = a.e.pieces[p], r = rot(p); o.rotation.set(0, (-r * Math.PI) / 2, 0); if (q) { const [w, h] = dims(p, r); o.position.set((q.pose.x + w / 2 - T.w / 2) * TU, YP + 0.004, (q.pose.y + h / 2 - T.h / 2) * TU); } else o.position.set(trays[p][0], 0.004, trays[p][1]); if (p === sel) o.position.y += 0.12; } eclairer(); a.s.salir(); };
  const eclairer = () => { for (const p of P.PIECE_IDS) ((creerPiece(p).children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial).emissive.set(p === sel ? 0x8a5a14 : 0); };
  const autres = (id: PieceId) => Object.fromEntries(P.PIECE_IDS.filter((p) => p !== id && a.e.pieces[p]?.plateau === pl).map((p) => [p, a.e.pieces[p]!.pose]));
  const deposer = (id: PieceId, c: THREE.Vector3, r: 0 | 1 | 2 | 3): boolean => { const [w, h] = dims(id, r), brut: PoseT = { x: c.x / TU + T.w / 2 - w / 2, y: c.z / TU + T.h / 2 - h / 2, r }; for (const q of [accrocher(brut), accrocher(brut, 0.5)]) { const v = verifierPose(pl, id, q, autres(id)); if (v === 'dedans') { a.e.pieces[id] = { plateau: pl, pose: q }; a.e.rotations[id] = r; son('bois'); return true; } if (v === 'dehors') { a.e.pieces[id] = null; a.e.rotations[id] = r; son('pose'); return true; } } son('refus'); return false; };
  const pivoter = () => { if (!sel) return; const id = sel, r = ((rot(id) + 1) % 4) as 0, q = a.e.pieces[id]; if (q) { const c = creerPiece(id).position.clone(); a.e.pieces[id] = null; if (!deposer(id, c, r)) { a.e.rotations[id] = r; a.e.pieces[id] = null; } } else { a.e.rotations[id] = r; son('pose'); } ranger(); a.sauver(); a.outils(); };
  return { cle: 'tangram:' + pl, indice: pl === 'plat2' ? 'tangram' : pl === 'plat6' ? 'livre' : 'finale', objet: pl, pose: () => pl === 'plat2' && !P.enMain(a.e, 'P') ? poseEtabli(a, 4.7, 2.9, [0, 10, 1.6], [0.95, 0.1, -0.25]) : poseEtabli(a, 2 * hw + 4.95, Math.max((T.h + 2 * BORD) * TU + 0.45, 3.4), [0, 10, 1.6], [0, 0.1, 0]),
    entrer() { a.poserEtabli(g); plateau.position.set(0, 0, 0); plateau.rotation.set(0, 0, 0); plateau.visible = true; g.add(plateau); ranger(); }, quitter() { sel = null; eclairer(); a.viderEtabli(); g.clear(); },
    get choisie() { return sel; },
    outils() { const l: Outil[] = [{ nom: 'Pivoter la pièce', off: !sel, faire: pivoter }, { nom: 'Retirer les pièces', off: !P.PIECE_IDS.some((p) => a.e.pieces[p]?.plateau === pl), faire: () => { for (const p of P.PIECE_IDS) if (a.e.pieces[p]?.plateau === pl) a.e.pieces[p] = null; sel = null; son('pose'); ranger(); a.sauver(); a.outils(); } }]; if (ailleurs().length) l.unshift({ nom: `Reprendre les ${ailleurs().length} pièces posées ailleurs`, fort: true, faire: () => { for (const p of ailleurs()) a.e.pieces[p] = null; son('pose'); ranger(); a.sauver(); a.outils(); } }); return l; },
    prise(t, x, y) { const id = tag(t, 'piece:') as PieceId | undefined; if (!id) return false; pris = id; bouge = false; const p = local(a, x, y, Y0 + 0.15); ec = p ? creerPiece(id).position.clone().sub(p) : v3(0, 0, 0); return true; },
    glisse(x, y) { if (!pris) return; const p = local(a, x, y, Y0 + 0.15); if (!p) return; bouge = true; sel = pris; creerPiece(pris).position.set(p.x + ec.x, 0.2, p.z + ec.z); a.s.salir(); }, lache() { if (pris && bouge) { deposer(pris, creerPiece(pris).position, rot(pris)); const k = sel; sel = null; ranger(); sel = k; eclairer(); a.sauver(); a.outils(); } pris = null; },
    clic(t, x, y) { const id = tag(t, 'piece:') as PieceId | undefined; if (id) { sel = sel === id ? null : id; son('prise'); ranger(); return a.outils(); } if (sel) { const p = local(a, x, y, Y0 + 0.07); if (p) { const id2 = sel; sel = null; deposer(id2, p, rot(id2)); ranger(); a.sauver(); a.outils(); } } },
    touche(k) { if (k === 'r' || k === 'R') return pivoter(), true; return false; } };
}
/* ── Languettes ── */
export function vueLanguettes(a: App): Vue {
  const g = new THREE.Group(), o = new Map<StripId, THREE.Group>(), PW = (LS.w * LARG) / P5.slot.w, PH = (PW * HAUT) / LARG, k = PW / LARG, page = P.enMain(a.e, 'f56'), px = page ? -1.25 : -20, ordre: StripId[] = ['s4', 's1', 's6', 's3', 's7', 's2', 's5']; let pris: StripId | null = null, sel: StripId | null = null, bouge = false, ec = v3(0, 0, 0);
  const slot = (i: number) => v3(px + (P5.slot.x + P5.slot.w / 2 - LARG / 2) * k, 0.03, (P5.slot.y + i * P5.slot.pas + P5.slot.h / 2 - HAUT / 2) * k), libre = (s: StripId) => { const i = ordre.indexOf(s); return page ? v3(2.45, 0, -1.4 + i * 0.46) : v3(0, 0, -1.5 + i * 0.5); };
  const ranger = () => { for (const [s, m] of o) { const i = a.e.languettes.indexOf(s); m.position.copy(i >= 0 ? slot(i) : libre(s)); if (s === sel) m.position.y += 0.12; } a.s.salir(); };
  const poser = (s: StripId, i: number) => { const L = a.e.languettes, av = L.indexOf(s); if (i >= 0) { const occ = L[i]; if (av >= 0) L[av] = occ; L[i] = s; } else if (av >= 0) L[av] = null; sel = null; son('papier'); ranger(); a.sauver(); a.outils(); }; const pres = (p: THREE.Vector3) => { let b = -1, m = 0.2; for (let i = 0; i < 7; i++) { const q = slot(i); if (Math.abs(q.x - p.x) < 1.35 && Math.abs(q.z - p.z) < m) { m = Math.abs(q.z - p.z); b = i; } } return b; };
  let f: THREE.Mesh | null = null;
  return { cle: 'languettes', get indice() { return P.nbLang(a.e) < 7 ? 'languettesManquent' : a.e.languettes.every(Boolean) ? 'heure' : 'languettes'; }, objet: 's1', pose: () => (page ? poseEtabli(a, 7.4, 5.1, [0, 10, 0.5], [0.05, 0.1, 0]) : poseEtabli(a, 4.6, 3.8, [0, 9, 3], [0, 0.1, 0])),
    entrer() { a.poserEtabli(g); if (page) { f = feuillet('f56', PW, true); f.position.set(px, 0, 0); g.add(f); } for (const s of P.STRIP_IDS) if (P.enMain(a.e, s)) { const m = bandeMobile(+s[1] - 1); o.set(s, m); g.add(m); } ranger(); }, quitter() { a.viderEtabli(); g.clear(); o.clear(); },
    outils() { return page ? [{ nom: 'Retirer les languettes', off: !a.e.languettes.some(Boolean), faire: () => { a.e.languettes.fill(null); son('papier'); ranger(); a.sauver(); a.outils(); } }] : [{ nom: `${o.size} languette${o.size > 1 ? 's' : ''}`, info: true, faire() {} }]; },
    prise(t, x, y) { const s = tag(t, 'bande:') as StripId | undefined; if (!s || !page) return false; pris = s; bouge = false; const p = local(a, x, y, Y0 + 0.08); ec = p ? o.get(s)!.position.clone().sub(p) : ec; return true; }, glisse(x, y) { const p = pris && local(a, x, y, Y0 + 0.08); if (!p) return; bouge = true; o.get(pris!)!.position.set(p.x + ec.x, 0.14, p.z + ec.z); a.s.salir(); }, lache() { if (pris && bouge) poser(pris, pres(o.get(pris)!.position)); pris = null; },
    clic(t, x, y) { if (!page) return; const s = tag(t, 'bande:') as StripId | undefined; if (s && (sel === null || sel === s)) { sel = sel === s ? null : s; son('prise'); return ranger(); } if (sel) { const p = local(a, x, y, Y0); if (p) poser(sel, pres(p)); } } };
}
/* ── Maquette ── */
export function vueMaquette(a: App): Vue {
  const m = creerMaquette(), g = new THREE.Group(); let dessus = false, saut = 0; const carnet = document.createElement('div'); carnet.className = 'carnet'; const ch = () => a.e.maquette.traces[a.e.maquette.visite];
  const dess = () => { const e = a.e.maquette, l = lieux(ch())!; m.pont.visible = e.pont; m.encoches.visible = !e.pont; dessinerTrace(m, ch(), [], e.visite); const p = LIEUX[l.at(-1)!]; m.pion.position.set(p.x, 0.25, p.y); m.pion.visible = !(e.visite === 2 && ch().length === 5 && dessus); a.s.salir(); carnet.replaceChildren(); const t = document.createElement('h3'); t.textContent = 'Carnet de route'; const ul = document.createElement('ol'); if (!ch().length) { const p2 = document.createElement('p'); p2.textContent = 'Départ de la ville.'; carnet.append(t, p2); return; } ch().forEach((i) => { const li = document.createElement('li'), L = LIAISONS[i]; li.textContent = `${L.type === 'ferry' ? 'Ferry' : 'Pont'} · ${L.prix} CHF`; li.className = L.type; ul.append(li); }); carnet.append(t, ul); ul.scrollTop = 1e6; };
  const fait = () => { dess(); a.sauver(); a.outils(); }; const NOM = ['Promenade π', 'Promenade φ', 'Promenade ✴\uFE0E'];
  return { cle: 'maquette', get indice() { return P.enMain(a.e, 'jetonEtoile') ? 'finale' : P.enMain(a.e, 'pontAmovible') ? 'nouveauPont' : 'maquette'; }, objet: 'maquette', pose: () => (dessus ? poseEtabli(a, 5.2, 4.1, [0, 12, 0.02], [0, 0.2, 0]) : poseEtabli(a, 5.4, 3.9, [0, 9.2, 6.2], [0, 0.2, 0])),
    entrer() { a.poserEtabli(g); m.g.position.set(0, 0, 0); m.g.rotation.set(0, 0, 0); m.g.visible = true; g.add(m.g); document.body.append(carnet); dess(); }, quitter() { a.viderEtabli(); g.remove(m.g); carnet.remove(); m.traces.clear(); m.pion.position.set(LIEUX.V.x, 0.25, 0); m.pion.visible = true; },
    outils() { const v = a.e.maquette.visite, dispo = [true, a.e.lieu.jetonPhi === 'main', a.e.lieu.jetonEtoile === 'main']; const l: Outil[] = []; if (dispo[1]) dispo.forEach((d, i) => d && l.push({ nom: NOM[i], actif: v === i, faire: () => { a.e.maquette.visite = i as 0; son('papier'); fait(); } })); l.push({ nom: 'Dernier pas', off: !ch().length, faire: () => { ch().pop(); son('prise'); fait(); } }, { nom: 'Effacer le tracé', off: !ch().length, faire: () => { ch().length = 0; son('prise'); fait(); } }, { nom: dessus ? 'Vue oblique' : 'Vue du dessus', faire: () => { dessus = !dessus; dess(); a.recadrer(); a.outils(); } }); return l; },
    clic(t) { const l = tag(t, 'lien:') as LiaisonId | undefined; if (!l) return; if (P.franchir(a.e, l)) { son('bois'); saut = 0.25; fait(); } else { son('refus'); a.dire(ch().length >= 40 ? 'Le tracé est trop long. Efface-le pour repartir.' : 'Cette liaison ne part pas de l’endroit où se trouve le pion.'); } },
    appliquer(it, t) { if (it !== 'pontAmovible' || !t?.tags.includes('item:maquette')) return false; if (!t.tags.includes('encoches')) { a.dire('Le petit pont ne tient pas à cet endroit.'); son('refus'); return true; } if (P.poserPont(a.e)) { son('bois'); a.choisir(null); dess(); a.change(); } return true; },
    maj(dt) { if (saut <= 0) return false; saut = Math.max(0, saut - dt); m.pion.position.y = 0.25 + Math.sin((saut / 0.25) * Math.PI) * 0.18; return true; } };
}
export { position };
/* ── Cylindre ── */
export function vueCylindre(a: App): Vue {
  const o = objet('cylindre'), tb = o.userData.tambour as THREE.Group, corps = tb.parent!, N = CYLINDRE.length; let ang = angleCylindre(a.e.cylindre), pris = false; const fixer = (k: number) => { a.e.cylindre = ((k % N) + N) % N; a.sauver(); }; corps.rotation.x = -0.86; let but = ang;
  const pas = (d: number) => { but = angleCylindre(Math.round(but / ((2 * Math.PI) / N)) + d); fixer(Math.round((but / (2 * Math.PI)) * N)); son('cran'); };
  return { cle: 'cylindre', get indice() { return a.e.lieu.jetonPhi === 'main' ? 'nouveauPont' : 'ponts'; }, objet: 'cylindre', pose: () => poseEtabli(a, 3.5, 2.1, [0, 7.2, 6.2], [0, 0.55, 0]), entrer() { a.poserEtabli(o); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); tb.rotation.x = ang; }, quitter() { a.viderEtabli(); },
    outils: () => [{ nom: '▲ Tourner', faire: () => pas(-1) }, { nom: '▼ Tourner', faire: () => pas(1) }], prise() { return (pris = true); }, glisse(_x, _y, _dx, dy) { if (!pris) return; const c = Math.round((but / (2 * Math.PI)) * N); but += dy * 0.0075; ang = but; if (Math.round((but / (2 * Math.PI)) * N) !== c) son('cran'); }, lache() { pris = false; pas(0); }, roulette(d) { pas(d > 0 ? 1 : -1); }, touche(k) { if (k === 'ArrowUp') return pas(-1), true; if (k === 'ArrowDown') return pas(1), true; return false; },
    maj(dt) { if (Math.abs(ang - but) < 1e-4 && Math.abs(tb.rotation.x - ang) < 1e-4) return false; ang += (but - ang) * Math.min(1, dt * 12); if (Math.abs(ang - but) < 1e-3) ang = but; tb.rotation.x = ang; return true; } };
}
/* ── Parchemin déchiré ── */
export function vueDemis(a: App): Vue {
  const g = new THREE.Group(), L = 3.6, H = (L * PARCH.h) / PARCH.w, ids = (['demi1', 'demi2'] as const).filter((d) => P.enMain(a.e, d)), pos: Record<string, THREE.Vector3> = { demi1: v3(-0.45, 0, 0.12), demi2: v3(0.55, 0.01, -0.22) }, d = dechirure(); let pris: string | null = null, ec = v3(0, 0, 0), sel: string | null = null; const ech = L / 1.15;
  const sous = (p: THREE.Vector3) => ids.find((k) => { const q = p.clone().sub(pos[k]), u = (q.x / L + 0.5) * PARCH.w, v = (q.z / H + 0.5) * PARCH.h; if (u < 0 || v < 0 || u > PARCH.w || v > PARCH.h) return false; const b = d[Math.min(d.length - 1, Math.round(v / 20))][0]; return k === 'demi1' ? u < b : u > b; }) ?? null;
  const maj = () => { for (const k of ids) { const o = objet(k); o.position.copy(pos[k]); if (k === sel) o.position.y += 0.05; } a.s.salir(); }; const joindre = () => { if (ids.length < 2 || Math.hypot(pos.demi1.x - pos.demi2.x, pos.demi1.z - pos.demi2.z) > 0.17) return; if (P.reunirParchemin(a.e)) { son('papier'); a.retour(); a.change(); a.lecteur.ouvrir('parchemin'); } };
  return { cle: 'demis', indice: 'parchemin', objet: ids[0], pose: () => poseEtabli(a, 5.4, 3.4, [0, 10, 1.4], [0, 0.1, 0]), entrer() { a.poserEtabli(g); for (const k of ids) { const o = objet(k); o.scale.setScalar(ech); o.rotation.set(0, 0, 0); o.visible = true; g.add(o); } maj(); }, quitter() { a.viderEtabli(); for (const k of ids) objet(k).scale.setScalar(1); g.clear(); },
    outils: () => [{ nom: ids.length > 1 ? 'Deux moitiés' : 'Le bord droit est arraché'.replace('droit', ids[0] === 'demi1' ? 'droit' : 'gauche'), info: true, faire() {} }],
    prise(_t, x, y) { const p = local(a, x, y, Y0); pris = p && sous(p); if (!pris) return false; ec = pos[pris].clone().sub(p!); return true; }, glisse(x, y) { const p = pris && local(a, x, y, Y0); if (!p) return; pos[pris!].set(THREE.MathUtils.clamp(p.x + ec.x, -2.6, 2.6), pos[pris!].y, THREE.MathUtils.clamp(p.z + ec.z, -1.6, 1.6)); maj(); }, lache() { pris = null; son('papier'); joindre(); },
    clic(_t, x, y) { const p = local(a, x, y, Y0); if (!p) return; const k = sous(p); if (sel && k !== sel) { const w = sel; sel = null; pos[w].set(pos[w === 'demi1' ? 'demi2' : 'demi1'].x, pos[w].y, pos[w === 'demi1' ? 'demi2' : 'demi1'].z); maj(); return joindre(); } sel = k === sel ? null : k; maj(); } };
}
/** Vue adaptée à chaque objet de l'inventaire. */
export function vuePour(a: App, id: ItemId): Vue | null {
  if (id in CONTENANTS) return vueBoite(a, id as BoxId); if (id in PLATEAUX) return vueTangram(a, id as PlateauId);
  if (id in PIECES) { const p = (['platE', 'plat6', 'plat2'] as PlateauId[]).find((k) => P.enMain(a.e, k)); return p ? vueTangram(a, p) : null; }
  if (id[0] === 's' && id.length === 2) return vueLanguettes(a); if (id === 'demi1' || id === 'demi2') return vueDemis(a); if (id === 'maquette') return vueMaquette(a); if (id === 'cylindre') return vueCylindre(a); if (id === 'carre' || (id === 'sachet' && P.enMain(a.e, 'carre'))) return vueCarre(a); return vueObjet(a, id);
}
export type { Boite }; void hauteurPlot; void EP_PIECE;
