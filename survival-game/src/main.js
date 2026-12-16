import { loadClips } from './game/clips.js';
import { loadCharacters } from './game/character.js';
import { Stage } from './engine/stage.js';
import { UI } from './ui/ui.js';
import { Game } from './game/game.js';
import { Account } from './net/account.js';
import { titleScreen } from './ui/signin.js';
import { attachAudio } from './audio/hooks.js';
import { Online } from './net/online.js';

const params = new URLSearchParams(location.search);
const loading = document.getElementById('loading');
const bar = loading.querySelector('.bar > div');
const step = loading.querySelector('.step');
const progress = (p, label) => { bar.style.width = `${Math.round(p * 100)}%`; if (label) step.textContent = label; };

async function start() {
  const quality = params.get('quality') || localStorage.getItem('lakebound-quality') || (matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600 ? 'balanced' : 'high');
  const stage = new Stage(document.getElementById('view'), { shot: params.has('shot'), quality });
  const ui = new UI(document.getElementById('ui'), stage);
  await Promise.all([loadCharacters(), loadClips()]);
  const game = new Game(stage, ui);
  window.game = game;
  // iPhone Safari scrolls the page up to make room for the keyboard and can leave it there,
  // shifting every button and window off the screen. The game never scrolls, so put it back.
  const unshift = () => { if (window.scrollX || window.scrollY) window.scrollTo(0, 0); };
  document.addEventListener('focusout', () => setTimeout(unshift, 50));
  window.visualViewport?.addEventListener('resize', () => setTimeout(unshift, 50));
  window.addEventListener('scroll', unshift);
  // Safari ignores user-scalable=no, so a two-finger camera zoom could also zoom the page itself.
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  await game.init(progress);
  ui.attach(game);
  if (!params.has('shot')) attachAudio(game);
  if (params.has('at')) { const [x, z] = params.get('at').split(',').map(Number); game.teleport(x, z); }
  if (params.has('hour')) game.player.d.flags.hour = +params.get('hour');
  if (params.has('yaw')) game.cam.yaw = +params.get('yaw');
  if (params.has('pitch')) game.cam.pitch = +params.get('pitch');
  if (params.has('dist')) game.cam.dist = +params.get('dist');
  loading.style.opacity = '0';
  setTimeout(() => loading.remove(), 700);

  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    game.update(dt);
    stage.render();
  };
  if (params.has('shot')) {
    // Deterministic stills for screenshots: step the world, then draw once.
    game.firstFrames = true;
    for (let i = 0; i < 40; i++) game.update(0.05);
    for (let i = 0; i < 60 && game.streamer.queue.length; i++) game.streamer.update(50);
    game.update(0.016);
    stage.render();
    if (params.get('net') === 'local') new Online(game, null, { local: true }).start();
    window.__ready = true;
    window.__step = (n = 1, dt = 0.05) => { for (let i = 0; i < n; i++) game.update(dt); stage.render(); };
  } else {
    stage.renderer.setAnimationLoop(loop);
    game.paused = true;
    const account = new Account();
    await titleScreen(game, account);
    game.paused = false;
    // Online worlds for signed-in players (?net=local tries it between tabs on this device).
    if (params.get('net') === 'local') new Online(game, account, { local: true }).start();
    else if (game.account?.user) new Online(game, account).start();
  }
}
start().catch((e) => { step.textContent = 'Something went wrong: ' + e.message; console.error(e); });
