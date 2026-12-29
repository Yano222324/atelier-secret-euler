import { DEPART, LIAISONS, type LiaisonId, type Lieu } from '../data';

export const IDS = Object.keys(LIAISONS) as LiaisonId[];
export function autreRive(id: LiaisonId, lieu: Lieu): Lieu | null {
  const l = LIAISONS[id];
  return l.a === lieu ? l.b : l.b === lieu ? l.a : null;
}
/** Suite des lieux visités depuis la ville ; null si le chemin est rompu. */
export function lieux(chemin: LiaisonId[], depart: Lieu = DEPART): Lieu[] | null {
  const out = [depart];
  for (const id of chemin) {
    const n = autreRive(id, out[out.length - 1]);
    if (!n) return null;
    out.push(n);
  }
  return out;
}
export const position = (chemin: LiaisonId[]) => lieux(chemin)!.at(-1)!;
/** Dijkstra sur (lieu courant, ensemble des liaisons déjà parcourues). Sert aux vérifications. */
export function optimum(ids: LiaisonId[]): { cout: number; sousTotaux: Set<string>; exemple: LiaisonId[] } {
  const plein = (1 << ids.length) - 1;
  type Etat = { cout: number; ferry: number; pont: number; lieu: Lieu; vu: number; ch: LiaisonId[] };
  let file: Etat[] = [{ cout: 0, ferry: 0, pont: 0, lieu: DEPART, vu: 0, ch: [] }];
  const meilleur = new Map<string, number>(), deja = new Set<string>();
  let best = Infinity, exemple: LiaisonId[] = [];
  const sousTotaux = new Set<string>();
  while (file.length) {
    file.sort((a, b) => a.cout - b.cout);
    const e = file.shift()!;
    if (e.cout > best) break;
    if (e.vu === plein) {
      if (best === Infinity) exemple = e.ch;
      best = e.cout;
      sousTotaux.add(`${e.ferry}/${e.pont}`);
      continue;
    }
    ids.forEach((id, i) => {
      const vers = autreRive(id, e.lieu);
      if (!vers) return;
      const l = LIAISONS[id], vu = e.vu | (1 << i), cout = e.cout + l.prix;
      const cle = `${vers}|${vu}`, sig = `${cle}|${cout}|${e.ferry + (l.type === 'ferry' ? l.prix : 0)}`;
      if (cout > (meilleur.get(cle) ?? Infinity) || deja.has(sig)) return;
      meilleur.set(cle, cout);
      deja.add(sig);
      file.push({ cout, ferry: e.ferry + (l.type === 'ferry' ? l.prix : 0), pont: e.pont + (l.type === 'pont' ? l.prix : 0), lieu: vers, vu, ch: [...e.ch, id] });
    });
  }
  return { cout: best, sousTotaux, exemple };
}
