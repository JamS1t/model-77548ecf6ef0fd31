import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createDevice, DeviceRig } from './device';
import * as choreo from '../choreo';

export interface FrameCtx {
  ex: number;
  gl: number;
}

export interface WorldAPI {
  onFrame: (cb: (ctx: FrameCtx) => void) => void;
  projectPart: (name: 'lens' | 'core' | 'shell' | 'grip', out: { x: number; y: number }) => void;
  invalidate: () => void;
  reducedMotion: () => boolean;
}

const damp = (cur: number, target: number, rate: number, dt: number) =>
  cur + (target - cur) * (1 - Math.exp(-rate * dt));

function makeSprite(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

export function createWorld(canvas: HTMLCanvasElement): WorldAPI {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  let mobile = window.matchMedia('(max-width: 900px)').matches || window.innerWidth / window.innerHeight < 0.85;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.6 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0x050507, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050507, 0.036);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 60);
  camera.position.set(0, 0.12, 7.6);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.5;

  const key = new THREE.DirectionalLight(0xfff2e0, 2.6);
  key.position.set(3.5, 4.5, 2.5);
  const rim = new THREE.DirectionalLight(0xa9c4ff, 1.5);
  rim.position.set(-4, 2, -4);
  scene.add(key, rim);

  const rig: DeviceRig = createDevice();
  scene.add(rig.root);
  choreo.setMobile(mobile);

  const P_COUNT = mobile ? 160 : 340;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(P_COUNT * 3);
  const pSpeed = new Float32Array(P_COUNT);
  for (let i = 0; i < P_COUNT; i++) {
    const r = 4 + Math.random() * 10;
    const a = Math.random() * Math.PI * 2;
    pPos[i * 3] = Math.cos(a) * r;
    pPos[i * 3 + 1] = (Math.random() * 2 - 1) * 8;
    pPos[i * 3 + 2] = Math.sin(a) * r;
    pSpeed[i] = 0.08 + Math.random() * 0.22;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.05,
    map: makeSprite(),
    color: 0xffdcae,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
  });
  const points = new THREE.Points(pGeo, pMat);
  scene.add(points);

  const composer = new EffectComposer(renderer);
  try {
    composer.renderTarget1.samples = mobile ? 0 : 4;
    composer.renderTarget2.samples = mobile ? 0 : 4;
  } catch {
    /* older three */
  }
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2),
    0.32,
    0.55,
    0.86
  );
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const KEYS = choreo.KEYS;
  const cur: Record<string, number> = {};
  for (const k of KEYS) cur[k] = choreo.sample(0)[k];

  let mx = 0, my = 0, mxS = 0, myS = 0;
  let yawAuto = 0;
  let yawUser = 0;
  let yawVel = 0;
  let hoverT = 0;
  let hovered = false;
  let dragging = false;
  let lastX = 0;
  let time = 0;
  const frameCbs: ((ctx: FrameCtx) => void)[] = [];

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const deviceWorld = new THREE.Vector3();

  function isInteractive(t: EventTarget | null): boolean {
    if (!(t instanceof Element)) return false;
    return !!t.closest('a,button,input,label,textarea,select,#nav,#menu,#modal,.card,dl,.speclist');
  }

  window.addEventListener('pointermove', (e: PointerEvent) => {
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
    ndc.set(mx, -my);
    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      yawUser += dx * 0.0052;
      yawVel = dx * 0.0052 * 60;
    }
  }, { passive: true });

  if (coarse) {
    mx = 0;
    my = 0;
  }

  window.addEventListener('pointerdown', (e: PointerEvent) => {
    if (isInteractive(e.target)) return;
    dragging = true;
    lastX = e.clientX;
    document.body.classList.add('dragging');
  }, { passive: true });

  window.addEventListener('pointerup', () => {
    dragging = false;
    document.body.classList.remove('dragging');
  }, { passive: true });
  window.addEventListener('pointercancel', () => {
    dragging = false;
    document.body.classList.remove('dragging');
  }, { passive: true });

  function resize(): void {
    mobile = window.matchMedia('(max-width: 900px)').matches || window.innerWidth / window.innerHeight < 0.85;
    choreo.setMobile(mobile);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.6 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    bloom.setSize(window.innerWidth / 2, window.innerHeight / 2);
    choreo.invalidate();
  }
  let rzT = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(rzT);
    rzT = window.setTimeout(resize, 80);
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) clock.getDelta();
  });

  const clock = new THREE.Clock();
  const tmpV = new THREE.Vector3();

  function tick(): void {
    requestAnimationFrame(tick);
    if (document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;

    const target = choreo.sample(window.scrollY);

    cur.cx = damp(cur.cx, target.cx, 3.4, dt);
    cur.cy = damp(cur.cy, target.cy, 3.4, dt);
    cur.cz = damp(cur.cz, target.cz, 3.4, dt);
    cur.ly = damp(cur.ly, target.ly, 3.4, dt);
    cur.dx = damp(cur.dx, target.dx, 3.4, dt);
    cur.dy = damp(cur.dy, target.dy, 3.4, dt);
    cur.s = damp(cur.s, target.s, 3.4, dt);
    cur.rx = damp(cur.rx, target.rx, 3.4, dt);
    cur.ry = damp(cur.ry, target.ry, 2.6, dt);
    cur.ex = damp(cur.ex, target.ex, 3.0, dt);
    cur.gl = damp(cur.gl, target.gl, 5.0, dt);
    cur.dim = damp(cur.dim, target.dim, 3.4, dt);

    if (!reduced) yawAuto += dt * 0.11;
    if (!dragging) {
      yawUser += yawVel * dt;
      yawVel *= Math.exp(-dt * 2.6);
    }

    if (coarse) { mx = 0; my = 0; }
    mxS = damp(mxS, mx, 4.5, dt);
    myS = damp(myS, my, 4.5, dt);

    rig.root.getWorldPosition(deviceWorld);
    raycaster.setFromCamera(ndc, camera);
    const distSq = raycaster.ray.distanceSqToPoint(deviceWorld);
    hovered = !isInteractive(document.activeElement) && distSq < Math.max(1.05, 1.25 * cur.s) ** 2;
    hoverT = damp(hoverT, hovered ? 1 : 0, 6, dt);
    document.body.classList.toggle('devhover', hovered && !dragging);

    rig.root.position.set(cur.dx + mxS * 0.22, cur.dy - myS * 0.14, 0);
    rig.root.scale.setScalar(cur.s);
    rig.root.rotation.y = cur.ry + yawAuto + yawUser;
    rig.body.rotation.x = cur.rx - myS * 0.07;
    rig.update(dt, cur.ex, cur.gl, hoverT, time);

    points.rotation.y += dt * 0.008;
    const arr = pGeo.attributes.position.array as Float32Array;
    const rise = 0.5 + cur.gl * 0.9;
    for (let i = 0; i < P_COUNT; i++) {
      arr[i * 3 + 1] += pSpeed[i] * dt * rise;
      if (arr[i * 3 + 1] > 8) arr[i * 3 + 1] = -8;
    }
    pGeo.attributes.position.needsUpdate = true;
    points.position.x = mxS * 0.45;
    points.position.y = -myS * 0.3;
    pMat.opacity = 0.28 + cur.gl * 0.22;

    key.intensity = 2.6 * (1 - cur.dim * 0.55);
    rim.intensity = 1.5 * (1 - cur.dim * 0.4);
    scene.environmentIntensity = 0.85 * (1 - cur.dim * 0.75);
    renderer.toneMappingExposure = 1.12 * (1 - cur.dim * 0.52);
    bloom.strength = 0.28 + cur.gl * 0.34;

    camera.position.set(cur.cx + mxS * 0.42, cur.cy - myS * 0.26, cur.cz);
    camera.lookAt(0, cur.ly, 0);

    composer.render();

    const ctx = { ex: cur.ex, gl: cur.gl };
    for (const cb of frameCbs) cb(ctx);
  }

  tick();

  const api: WorldAPI = {
    onFrame(cb) {
      frameCbs.push(cb);
    },
    projectPart(name, out) {
      rig.parts[name].getWorldPosition(tmpV);
      tmpV.project(camera);
      out.x = (tmpV.x * 0.5 + 0.5) * window.innerWidth;
      out.y = (-tmpV.y * 0.5 + 0.5) * window.innerHeight;
    },
    invalidate: choreo.invalidate,
    reducedMotion: () => reduced
  };
  return api;
}
