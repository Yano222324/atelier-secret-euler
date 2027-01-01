import '@fontsource/eb-garamond/latin-400.css';
import '@fontsource/eb-garamond/latin-500.css';
import '@fontsource/eb-garamond/latin-600.css';
import '@fontsource/eb-garamond/latin-700.css';
import '@fontsource/eb-garamond/latin-400-italic.css';
import '@fontsource/eb-garamond/latin-600-italic.css';
import '@fontsource/eb-garamond/greek-600.css';
import '@fontsource/im-fell-english/latin-400.css';
import '@fontsource/im-fell-english/latin-400-italic.css';
import '@fontsource/la-belle-aurore/latin-400.css';
import './style.css';
import { Scene3D } from './gfx/scene';
import { App } from './app';

declare const __PROBE__: boolean;
const pause = () => new Promise((r) => setTimeout(r, 20));
async function lancer() {
  const f = (p: string, t = 'aé’1') => document.fonts.load(p, t);
  await Promise.all([f('400 20px "EB Garamond"'), f('500 20px "EB Garamond"'), f('600 20px "EB Garamond"'), f('700 20px "EB Garamond"'), f('italic 400 20px "EB Garamond"'), f('italic 600 20px "EB Garamond"'), f('600 20px "EB Garamond"', 'πφΣ'), f('400 20px "IM Fell English"'), f('italic 400 20px "IM Fell English"'), f('400 20px "La Belle Aurore"')]);
  await pause();
  const ch = document.getElementById('charge')!;
  let s: Scene3D;
  try { s = new Scene3D(document.getElementById('scene') as HTMLCanvasElement); } catch (e) { console.error(e); ch.textContent = 'Ce navigateur ne parvient pas à afficher la scène en 3D. Active l’accélération graphique ou essaie un autre navigateur.'; return; }
  s.taille(innerWidth, innerHeight);
  const app = new App(s);
  s.aller(s.salle.vues.salle, { x: 0, y: 0, w: innerWidth, h: innerHeight }, true); s.salle.maj(3); s.salir();
  await s.rd.compileAsync(s.sc, s.cam); s.rendre(); if (!app.aSauvegarde) { app.intro.montrer(); await s.rd.compileAsync(s.autre!.sc, s.autre!.cam); s.rendre(); } app.demarrer(); app.ui.maj(); app.ui.titre(); ch.classList.add('parti'); setTimeout(() => ch.remove(), 900);
  // Sonde de mise au point : positions à l'écran, lecture seule. Absente de la version publique.
  if (__PROBE__ || import.meta.env.DEV) (await import('./sonde')).brancher(app);
}
void lancer();
