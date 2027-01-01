import { describe, expect, it } from 'vitest';
import * as D from '../src/data';
import * as T from '../src/logic/tangram';
import { optimum, lieux, IDS } from '../src/logic/ponts';
import { deformer, imageVersFeuille } from '../src/logic/anamorphose';
import * as N from '../src/logic/eneide';
import * as P from '../src/logic/partie';
import { INDICES } from '../src/ui/indices';

describe('directions', () => {
  it('se déduisent des positions', () => expect(D.cheminPolygones().join('')).toBe('GBDBGG'));
  it('un seul parcours dessiné respecte la règle, sans suite après 9', () => {
    const plus1 = D.FLECHES.filter(([a, b]) => b === a + 1);
    expect(plus1).toEqual([[3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]]);
    for (const [a, b] of D.FLECHES) D.directionEntre(D.POLYGONES.find((p) => p.cotes === a)!, D.POLYGONES.find((p) => p.cotes === b)!);
    expect(new Set(D.POLYGONES.map((p) => p.cotes)).size).toBe(9);
    expect(D.POLYGONES.some((p) => p.cotes === 10)).toBe(false);
  });
});

describe('carré des plots', () => {
  const valide = (g: D.Plot[][]) => {
    for (let i = 0; i < 4; i++) for (const l of [g[i], g.map((r) => r[i])]) if (new Set(l.map((p) => p.teinte)).size < 4 || new Set(l.map((p) => p.haut)).size < 4) return false;
    for (const l of [g.map((r, i) => r[i]), g.map((r, i) => r[3 - i])]) if (new Set(l.map((p) => p.teinte)).size < 4 || new Set(l.map((p) => p.haut)).size < 4) return false;
    return true;
  };
  it('5 040 permutations, une seule solution : 792', () => {
    const plots = D.TROUS.map(([r, c]) => D.CARRE[r - 1][c - 1]);
    expect([...D.SACHET].sort()).toEqual(plots.map((p) => p.n).sort());
    let essais = 0; const sols: D.Plot[][][] = [];
    const rec = (reste: D.Plot[], pris: D.Plot[]) => {
      if (!reste.length) {
        essais++;
        const g = D.CARRE.map((r) => [...r]);
        D.TROUS.forEach(([r, c], k) => (g[r - 1][c - 1] = pris[k]));
        if (valide(g)) sols.push(g);
        return;
      }
      reste.forEach((p, i) => rec(reste.filter((_, k) => k !== i), [...pris, p]));
    };
    rec(plots, []);
    expect(essais).toBe(5040);
    expect(sols.length).toBe(1);
    expect(D.TROUS_ROUGES.map(([r, c]) => sols[0][r - 1][c - 1].n).join('')).toBe('792');
    expect(sols[0][D.CASE_ROUGE[0] - 1][D.CASE_ROUGE[1] - 1].n).toBe(3);
  });
  it('somme 34 partout', () => {
    const g = D.CARRE.map((r) => r.map((p) => p.n)), s = (a: number[]) => a.reduce((x, y) => x + y);
    for (let i = 0; i < 4; i++) { expect(s(g[i])).toBe(34); expect(s(g.map((r) => r[i]))).toBe(34); }
    expect(s(g.map((r, i) => r[i]))).toBe(34); expect(s(g.map((r, i) => r[3 - i]))).toBe(34);
  });
});

it('solides : S − A + F = 2 pour chacun', () => {
  expect(Object.values(D.SOLIDES).map((s) => s.s - s.a + s.f).join('')).toBe('222');
  expect((D.SERRURES.l_solides as any).teintes).toEqual(Object.values(D.SOLIDES).map((s) => s.teinte));
});

it('languettes : pigments et casse réellement affichés donnent HORLOGE', () => {
  const mot = D.LANGUETTES.map((l, k) => {
    const t = D.PIGMENTS[l[k] as D.Pigment].texte, maj = [...t].filter((c) => c !== c.toLowerCase());
    expect(maj.length).toBe(1);
    return maj[0];
  }).join('');
  expect(mot).toBe('HORLOGE');
  D.LANGUETTES.forEach((l, k) => { expect(l.length).toBe(7); expect([...l].filter((c) => c !== '.')).toEqual([l[k]]); });
  expect([...D.CERCLES.filter((c) => c !== 'jaune'), ...D.MELANGES, D.CERCLE_SEUL].sort().join('')).toBe('ABCDEFG');
  expect(D.JAUNE.texte).toBe(D.JAUNE.texte.toLowerCase()); expect(D.MELANGES.length).toBe(D.CERCLES.length - 1);
  expect(`${D.HORLOGE.h}${D.HORLOGE.m}`).toBe((D.SERRURES.l_heure as any).code);
});

describe('pièces de bois', () => {
  for (const pl of Object.keys(D.POSES) as D.PlateauId[]) it(`${pl} : pavage exact`, () => {
    const poses = D.POSES[pl], ids = Object.keys(poses) as D.PieceId[];
    let s = 0;
    for (const id of ids) {
      const poly = T.polygone(id, poses[id]!);
      s += T.aire(poly);
      expect(T.verifierPose(pl, id, poses[id]!, poses)).toBe('dedans');
      const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
      expect([Math.min(...xs), Math.min(...ys)]).toEqual([poses[id]!.x, poses[id]!.y]);
    }
    expect(s).toBeCloseTo(D.PLATEAUX[pl].rects.reduce((a, r) => a + r[2] * r[3], 0), 9);
    for (const a of ids) for (const b of ids) if (a < b) expect(T.recouvrement(T.polygone(a, poses[a]!), T.polygone(b, poses[b]!))).toBeLessThan(1e-9);
  });
  it('refuse chevauchement et débordement', () => {
    expect(T.verifierPose('plat6', 'P', { x: 1, y: 0, r: 0 }, {})).toBe('refus');
    expect(T.verifierPose('plat6', 'D', { x: 0, y: 3, r: 1 }, D.POSES.plat6)).toBe('refus');
    expect(T.verifierPose('plat6', 'D', { x: 9, y: 3, r: 1 }, {})).toBe('dehors');
  });
  it('plateauVersLocal est l’inverse de versPlateau', () => {
    for (const id of P.PIECE_IDS) for (const r of [0, 1, 2, 3] as const) {
      const pose = { x: 1.3, y: 2.7, r }, m = T.plateauVersLocal(id, pose), q: D.Pt = [0.4, 1.1], [x, y] = T.versPlateau(id, pose, q);
      expect(m[0] * x + m[2] * y + m[4]).toBeCloseTo(q[0]); expect(m[1] * x + m[3] * y + m[5]).toBeCloseTo(q[1]);
    }
  });
});

describe('ponts', () => {
  it('minimum sans puis avec le nouveau pont', () => {
    const a = optimum(IDS.filter((i) => i !== 'CS')), b = optimum(IDS);
    expect(a.cout).toBe(43); expect([...a.sousTotaux]).toEqual(['23/20']);
    expect(b.cout).toBe(42); expect([...b.sousTotaux]).toEqual(['23/19']);
    expect((D.SERRURES.l_bocal as any).code).toBe('2320'); expect((D.SERRURES.l_bois as any).code).toBe('2319');
  });
  it('promenade finale : cinq ponts une fois, terminée par le trait N–C–S', () => {
    const ch: D.LiaisonId[] = ['VC', 'CO', 'ON', 'NC', 'CS'];
    expect(lieux(ch)!.join('')).toBe('VCONCS');
    const L = D.LIEUX;
    expect([L.O.y, L.C.y, L.V.y]).toEqual([0, 0, 0]); expect(L.N.x).toBe(L.C.x); expect(L.S.x).toBe(L.C.x);
    expect(L.N.y < L.C.y && L.C.y < L.S.y && L.O.x < L.C.x && L.C.x < L.V.x).toBe(true);
  });
});

describe('Énéide', () => {
  it('lit QUATRE, UN, NEUF sous les cercles', () => {
    const g = N.glyphes(42), c = N.cercles();
    expect(c.length).toBe(55);
    const mots = D.PARCHEMIN.map((s) => s.map((co) => {
      const j = N.rang(co), o = c.find((q) => q.n === co[0] && q.j === j)!;
      return g.find((k) => Math.abs(k.x - o.x) < 1e-9 && Math.abs(k.y - o.y) < 1e-9)!.c;
    }).join('').toUpperCase());
    expect(mots).toEqual(['QUATRE', 'UN', 'NEUF']);
  });
  it('dix lignes, NFC, aucune autre page ne donne trois nombres', () => {
    for (const p of D.ENEIDE) {
      const l = p.texte.split('\n');
      expect(l.length, `page ${p.page}`).toBe(10);
      expect(Math.max(...l.map((x) => [...x].length)), `page ${p.page}`).toBeLessThanOrEqual(N.GRILLE.colonnes);
      expect(p.texte).toBe(p.texte.normalize('NFC'));
      if (p.page === 42) continue;
      const lg = N.lignes(p.page), un = D.PARCHEMIN[1].map((co) => lg[co[0]][D.colonne(co[0], N.rang(co))] ?? '').join('').toUpperCase();
      expect(un).not.toBe('UN');
    }
  });
});

it('anamorphose : la feuille contient tout le dessin et l’image se retrouve par réflexion', () => {
  const A = D.ANAMORPHOSE;
  for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) {
    const p = imageVersFeuille(i / 20, j / 20)!;
    expect(Math.abs(p.x), `u${i} v${j}`).toBeLessThan(A.feuille.w / 2); expect(Math.abs(p.z), `u${i} v${j}`).toBeLessThan(A.feuille.h / 2);
  }
  // damier : un point de l'image se retrouve au bon endroit de la feuille
  const S = 64, src = { data: new Uint8ClampedArray(S * S * 4), width: S, height: S };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) src.data.set([x * 4, y * 4, 0, 255], (y * S + x) * 4);
  const o = deformer(src, 400, 310), p = imageVersFeuille(0.7, 0.4)!, k = (Math.round((p.z / A.feuille.h + 0.5) * 310) * 400 + Math.round((p.x / A.feuille.w + 0.5) * 400)) * 4;
  expect(Math.abs(o.data[k] - 0.7 * 63 * 4)).toBeLessThan(8); expect(Math.abs(o.data[k + 1] - 0.6 * 63 * 4)).toBeLessThan(8);
});

describe('partie', () => {
  const code = (e: P.Etat, l: D.LockId, c: string) => { e.serrures[l].molettes = [...c].map(Number); return P.essayer(e, l); };
  const ouvrir = (e: P.Etat, b: D.BoxId) => { expect(P.ouvrirCouvercle(e, b), b).toBe(true); for (const i of P.contenu(e, b)) expect(P.prendre(e, i)).toBe(true); };
  const debut = (reflet1: boolean) => {
    const e = P.nouvellePartie();
    ouvrir(e, 'classeur'); ouvrir(e, 'tiroir'); for (const i of ['s6', 's1', 's4', 'eneide'] as D.ItemId[]) P.prendre(e, i);
    expect(P.ouvrirCouvercle(e, 'mallette')).toBe(false); expect(P.prendre(e, 'billet')).toBe(false); expect(code(e, 'l_plots', '792')).toBe(false);
    for (const d of D.cheminPolygones()) P.gesteLevier(e, 'l_dir', d);
    expect(P.essayer(e, 'l_dir')).toBe(true); ouvrir(e, 'mallette');
    expect(code(e, 'l_plots', '791')).toBe(false); expect(code(e, 'l_plots', '792')).toBe(true); ouvrir(e, 'boxPlots');
    const [a, b] = reflet1 ? (['l_reflet', 'l_solides'] as const) : (['l_solides', 'l_reflet'] as const), c = { l_reflet: '329', l_solides: '222' };
    expect(code(e, a, c[a])).toBe(true); expect(P.ouvrirCouvercle(e, 'boxDouble')).toBe(false);
    expect(code(e, b, c[b])).toBe(true); ouvrir(e, 'boxDouble');
    expect(P.appliquerCle(e, 'l_ponts', 'cle1')).toBe(false); expect(P.appliquerCle(e, 'l_coffre', 'cle1')).toBe(true);
    expect(P.ouvrirCouvercle(e, 'coffre')).toBe(true); expect(P.prendre(e, 'cle2')).toBe(true);
    expect(e.decouverte.at(-1)).toBe('f56');
    expect(P.appliquerCle(e, 'l_ponts', 'cle2')).toBe(true); // avant 715
    for (const i of P.contenu(e, 'coffre')) P.prendre(e, i);
    return e;
  };
  const A = [(e: P.Etat) => { code(e, 'l_heure', '715'); ouvrir(e, 'boxHeure'); }, (e: P.Etat) => { code(e, 'l_carres', '1991'); ouvrir(e, 'boxCarres'); }, (e: P.Etat) => { code(e, 'l_livre', '507'); ouvrir(e, 'livre'); }];
  const B = [(e: P.Etat) => ouvrir(e, 'ponts'), (e: P.Etat) => { expect(P.franchir(e, 'CS')).toBe(false); code(e, 'l_bocal', '2320'); ouvrir(e, 'bocal'); expect(P.poserPont(e)).toBe(true); }, (e: P.Etat) => { code(e, 'l_bois', '2319'); ouvrir(e, 'boxBois'); }];
  const ordres = { 'A puis B': [...A, ...B], 'B puis A': [...B, ...A], alterne: [A[0], B[0], A[1], B[1], B[2], A[2]] };
  for (const [nom, etapes] of Object.entries(ordres)) for (const r of [true, false]) it(`parcours ${nom}, 329 ${r ? 'avant' : 'après'} 222`, () => {
    let e = debut(r);
    for (const f of etapes) { f(e); e = P.restaurer(P.serialiser(e))!; }
    expect(P.reunirParchemin(e)).toBe(true); expect(e.lieu.demi1).toBe('absent');
    expect(code(e, 'l_finale', '419')).toBe(true); ouvrir(e, 'finale');
    expect(code(e, 'l_ecrits', '643')).toBe(false); expect(e.victoire).toBe(false);
    expect(code(e, 'l_ecrits', '634')).toBe(true); expect(e.victoire).toBe(false); expect(P.lireEcrits(e)).toBe(false);
    ouvrir(e, 'boxEcrits'); expect(e.victoire).toBe(false); expect(P.lireEcrits(e)).toBe(true); expect(e.victoire).toBe(true);
    expect(e.decouverte.indexOf('f56')).toBeLessThan(e.decouverte.indexOf('f34'));
  });
  it('sauvegarde illisible ou d’une autre version : ignorée', () => {
    expect(P.restaurer('{')).toBeNull(); expect(P.restaurer('{"version":0}')).toBeNull(); expect(P.restaurer(null)).toBeNull();
  });
  it('les noms publics ne révèlent aucun code', () => {
    const noms = [...Object.values(D.OBJETS), ...Object.values(D.CONTENANTS)].map((o) => o.nom).join(' ');
    expect(noms).not.toMatch(/792|329|222|715|1991|507|2320|2319|419|634|horloge/i);
  });
});

describe('aides', () => {
  const tout = Object.entries(INDICES).map(([k, t]) => [k, t.join(' ').toLowerCase()] as const);
  it('les indices ne donnent jamais une réponse', () => {
    const codes = Object.values(D.SERRURES).flatMap((s) => (s.type === 'molettes' ? [s.code] : [])), interdits = ['horloge', 'quatre, un', ...D.CYLINDRE.map((c) => c.date)];
    for (const [k, t] of tout) { expect(t.match(/\d{2,}/), k).toBeNull(); for (const c of [...codes, ...interdits]) expect(t.includes(c), `${k} : ${c}`).toBe(false); }
  });
  it('chaque énigme a trois niveaux', () => { for (const [k, t] of Object.entries(INDICES)) if (k !== 'lecture') expect(t.length, k).toBe(3); });
  it('la progression ne nomme que les boîtes déjà vues', () => {
    const e = P.nouvellePartie(), a = P.progression(e); expect(a.boites.map((b) => b.id)).toEqual(['mallette', 'coffre', 'ponts', 'finale']); expect([a.total, a.ouvertes, a.cachees]).toEqual([13, 0, 8]);
    e.serrures.l_dir.ouverte = true; P.ouvrirCouvercle(e, 'mallette'); const b = P.progression(e); expect(b.boites.map((x) => x.id)).toContain('boxDouble'); expect([b.ouvertes, b.cachees]).toEqual([1, 6]);
    for (const s of Object.values(e.serrures)) s.ouverte = true; expect(P.progression(e).ouvertes).toBe(13);
  });
});
