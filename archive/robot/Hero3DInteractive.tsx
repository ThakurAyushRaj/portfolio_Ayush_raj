import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { appSignals } from '@/lib/appSignals';

// RobotExpressive by Tomás Laulhé (CC0), served from /public so it does not
// depend on a CDN copy of the three.js master branch.
const MODEL_URL = `${import.meta.env.BASE_URL}models/RobotExpressive.glb`;

type BaseState = 'Idle' | 'Walking' | 'Running';
type Face = 'Angry' | 'Surprised' | 'Sad';

interface Reaction {
  emote: string;
  text: string;
  face?: Face;
}

const CLICK_REACTIONS: Reaction[] = [
  { emote: 'Wave', text: 'Hello there! 👋' },
  { emote: 'ThumbsUp', text: 'Nice to meet you! 👍' },
  { emote: 'Jump', text: 'Wheee! 🚀', face: 'Surprised' },
  { emote: 'Yes', text: "Yep, I'm a real robot 🤖" },
  { emote: 'Dance', text: 'Dance break! 🎶' },
  { emote: 'Punch', text: 'Hi-yah! 🥋', face: 'Angry' },
];

const SECTION_REACTIONS: Record<string, Reaction> = {
  experience: { emote: 'Yes', text: "Here's where Ayush has worked 💼" },
  projects: { emote: 'ThumbsUp', text: "Check out Ayush's projects 🚀" },
  skills: { emote: 'Yes', text: 'The full tech toolkit 🛠️' },
  education: { emote: 'Wave', text: 'Always learning 🎓' },
  contact: { emote: 'Wave', text: 'Say hi to Ayush! 📬' },
};

const EMOTES = ['Wave', 'ThumbsUp', 'Jump', 'Yes', 'No', 'Punch', 'Dance'];
// Emotes that move the whole body; head tracking is toned down during them.
const BIG_EMOTES = new Set(['Jump', 'Dance', 'Punch']);
const FACES: Face[] = ['Angry', 'Surprised', 'Sad'];

// Pointing at or clicking one of these never counts as touching the robot:
// they either sit in front of it or have their own click behaviour.
const BLOCKING_SELECTOR = [
  'a', 'button', 'input', 'textarea', 'select', 'label', 'summary', 'img', 'video',
  'p', 'h1', 'h2', 'h3', 'h4', 'li', 'header', 'footer',
  '[role="button"]', '[contenteditable="true"]', '[class*="rounded"]',
  '.glass-panel', '.browser', '.glitch-card', '.glass-card', '.flip-card', '.resume-3d-card',
  '[data-robot-block]',
].join(',');

// How far (in page pixels) one left-right-left walk across the screen takes.
// Within a section the robot strolls a little as the page scrolls.
const STROLL_FREQ = 0.003;
const LOOK_PLANE_Z = 4;
const MAX_LOOK_ANGLE = 0.85;
const MAX_PIXEL_RATIO = 1.5;
// The robot's canvas is a window around it, sized in multiples of the robot's
// on-screen height: room for waving arms and the jump, and a little below the
// feet, which perspective draws slightly under the ground line.
const WINDOW_WIDTH = 1.45;
const WINDOW_HEIGHT = 1.45;
const WINDOW_FOOT_PAD = 0.14;
// Hologram entrance: the projector pad lights up, then a scan ring sweeps up
// and the robot materializes under it. A theme switch re-scans it top-down.
const SPAWN_DELAY = 0.35;
const REVEAL_TIME = 1.15;
const RESCAN_TIME = 0.85;
// The robot wears the site palette: brass and cream on ink in dark mode,
// bronze on paper in light mode, matching the cards and type around it.
const FAMILY = {
  dark: { fx: 0xd4b88f, main: 0xb88f55, grey: 0xe6ded0, black: 0x2a251f, rim: 0xd9b67c },
  light: { fx: 0x8a6a35, main: 0xb4884a, grey: 0xf7f1e6, black: 0x3a3228, rim: 0xfff1d6 },
};
// Each section has a side of the screen the robot stands on. Reaching a new
// section teleports it there: it dissolves top-down and re-materializes.
const SECTION_SIDE: Record<string, number> = {
  hero: 1, experience: -1, projects: 1, skills: -1, education: 1, contact: -1,
};
const WARP_OUT = 0.42;
const WARP_IN = 0.62;
// If the GPU cannot keep up, the robot is drawn at a lower resolution rather
// than at a lower frame rate: a slightly softer robot looks better than one
// that stutters.
const MIN_PIXEL_RATIO = 1;
const SLOW_FRAME_SECONDS = 1 / 48;
// Start WebGL setup once the splash entrance (about 1s) has played.
const ROBOT_INIT_DELAY_MS = 900;

const clamp = THREE.MathUtils.clamp;

// Frame-rate independent smoothing: the same feel at 60, 120 or 144 Hz.
const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

const dampAngle = (current: number, target: number, lambda: number, dt: number) => {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
};

const easeInOutSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

const isBlocked = (target: EventTarget | null) =>
  target instanceof Element && target.closest(BLOCKING_SELECTOR) !== null;

const disposeObject = (root: THREE.Object3D) => {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
};

// Builds the robot scene and its interactions; returns the teardown.
function startRobot(
  container: HTMLDivElement,
  bubble: HTMLDivElement,
  bubbleText: HTMLSpanElement,
): () => void {

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tapWord = window.matchMedia('(hover: none)').matches ? 'Tap' : 'Click';
  const nowSec = () => performance.now() / 1000;
  let disposed = false;

  // ---------------------------------------------------------------- scene
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 8);
  // `camera` spans the whole stage and is what layout, hover hit-tests and
  // the speech bubble use. The canvas only covers a window around the robot
  // and slides along with it; viewCam renders just that window of the same
  // view. That is about a fifth of the pixels a full-screen canvas costs,
  // which is what keeps scrolling smooth on integrated graphics.
  const viewCam = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  viewCam.position.copy(camera.position);
  // Neither camera is in the scene and `camera` is never rendered, so its
  // world matrix (used by hit-tests and the bubble) is set here, once.
  camera.updateMatrixWorld();
  const win = { w: 1, h: 1, footPad: 0, left: NaN, top: NaN };

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    // No WebGL (old device, disabled GPU): skip the robot instead of
    // crashing the page, and let the splash screen stop waiting for it.
    console.warn('WebGL unavailable, robot disabled', error);
    appSignals.emit('robot-settled');
    return () => {};
  }
  let pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.style.cssText =
    'position:absolute;left:0;top:0;display:block;pointer-events:none;will-change:transform;';
  container.appendChild(canvas);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTexture = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  scene.environment = envTexture;

  scene.add(new THREE.AmbientLight(0xffffff, 0.4));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
  keyLight.position.set(5, 5, 5);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(FAMILY.dark.rim, 3);
  rimLight.position.set(-5, 5, -5);
  scene.add(rimLight);

  // ------------------------------------------------------------ hologram
  // The robot's materials keep this clipping plane for good, parked far above
  // the robot once it is revealed: adding or removing it later would
  // recompile the shaders in the middle of the animation.
  renderer.localClippingEnabled = true;
  const revealPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000);
  const fxMaterial = () =>
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const scanRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.016, 6, 80), fxMaterial());
  const scanSlice = new THREE.Mesh(new THREE.CircleGeometry(1, 80), fxMaterial());
  // The outer pad ring doubles as a page-progress gauge, like the scroll
  // dial: the lit arc grows from the front as the page scrolls.
  const gaugeMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(FAMILY.dark.fx) },
      uOpacity: { value: 0 },
      uProgress: { value: 0 },
    },
    vertexShader: `varying vec2 vP;
      void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; uniform float uProgress; varying vec2 vP;
      void main() {
        float a = atan(vP.x, -vP.y) / 6.2831853 + 0.5;
        float lit = step(a, uProgress);
        gl_FragColor = vec4(uColor, uOpacity * mix(0.22, 1.0, lit));
        #include <colorspace_fragment>
      }`,
  });
  const padOuter = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 96), gaugeMaterial);
  const padInner = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.57, 80), fxMaterial());
  const fxMeshes = [scanRing, scanSlice, padOuter, padInner];
  for (const mesh of fxMeshes) {
    mesh.rotation.x = -Math.PI / 2;
    mesh.renderOrder = 2;
    scene.add(mesh);
  }
  const fxOpacity = (mesh: THREE.Mesh, value: number) => {
    if (mesh.material === gaugeMaterial) gaugeMaterial.uniforms.uOpacity.value = value;
    else (mesh.material as THREE.MeshBasicMaterial).opacity = value;
  };
  const robotMaterials: Partial<Record<'main' | 'grey' | 'black', THREE.MeshStandardMaterial>> = {};
  let isLight = document.documentElement.classList.contains('light');
  const applyFxColor = () => {
    const palette = isLight ? FAMILY.light : FAMILY.dark;
    for (const mesh of fxMeshes) {
      if (mesh.material === gaugeMaterial) gaugeMaterial.uniforms.uColor.value.setHex(palette.fx);
      else (mesh.material as THREE.MeshBasicMaterial).color.setHex(palette.fx);
    }
    robotMaterials.main?.color.setHex(palette.main);
    robotMaterials.grey?.color.setHex(palette.grey);
    robotMaterials.black?.color.setHex(palette.black);
    rimLight.color.setHex(palette.rim);
  };
  applyFxColor();
  let scanStart = -1;
  let scanDuration = REVEAL_TIME;
  // 'reveal' clips bottom-up, 'hide' clips top-down (first half of a
  // warp), 'rescan' only sweeps the ring (theme switch).
  let scanMode: 'reveal' | 'hide' | 'rescan' = 'reveal';
  let padLevel = 0;
  let side = 1;
  let warpTo = 0;
  let queuedSide = 0;
  let gaugeProgress = 0;
  let maxScroll = 1;
  const measurePage = () => {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  };
  measurePage();
  const pageObserver = new ResizeObserver(measurePage);
  pageObserver.observe(document.body);
  const startScan = (mode: typeof scanMode, duration: number) => {
    scanMode = mode;
    scanDuration = duration;
    scanStart = nowSec();
  };
  const requestSide = (next: number) => {
    if (next === side && !warpTo) return;
    if (reducedMotion || !robot || spawnedAt === 0) {
      side = next;
      layoutChanged = true;
      return;
    }
    if (scanStart >= 0) {
      queuedSide = next;
      return;
    }
    warpTo = next;
    startScan('hide', WARP_OUT);
  };

  // --------------------------------------------------------------- layout
  // The robot is sized and placed from the visible area of the z = 0 plane,
  // so it stands on the bottom edge at any screen size.
  const layout = { halfW: 1, halfH: 1, baseX: 2.5, groundY: -3, scale: 1, stageW: 1, stageH: 1 };
  const model = { height: 1, halfWidth: 0.5, footY: 0, headTop: 0.5 };
  let layoutChanged = true;

  const updateLayout = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    layout.stageW = w;
    layout.stageH = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    viewCam.aspect = camera.aspect;

    const compact = w < 768 || camera.aspect < 0.85;
    layout.halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    layout.halfW = layout.halfH * camera.aspect;
    const targetHeight = layout.halfH * 2 * (compact ? 0.22 : 0.55);
    layout.scale = targetHeight / model.height;
    const halfWidth = model.halfWidth * layout.scale;
    layout.baseX = compact
      ? layout.halfW - halfWidth - 0.1
      : Math.min(layout.halfW * 0.6, layout.halfW - halfWidth - 0.3);
    // The feet sit in front of the z = 0 plane, so perspective draws them
    // lower than groundY; this margin keeps them above the bottom edge.
    layout.groundY = -layout.halfH * (compact ? 0.86 : 0.82);

    const robotPx = h * (compact ? 0.22 : 0.55);
    win.w = Math.min(w, Math.ceil(robotPx * WINDOW_WIDTH));
    win.h = Math.min(h, Math.ceil(robotPx * WINDOW_HEIGHT));
    win.footPad = Math.ceil(robotPx * WINDOW_FOOT_PAD);
    win.left = NaN; // re-place the window on the next frame
    renderer.setSize(win.w, win.h, false);
    canvas.style.width = `${win.w}px`;
    canvas.style.height = `${win.h}px`;
    layoutChanged = true;
  };
  updateLayout();

  // ---------------------------------------------------------------- robot
  let robot: THREE.Group | null = null;
  let mixer: THREE.AnimationMixer | null = null;
  const actions: Record<string, THREE.AnimationAction> = {};
  let current: THREE.AnimationAction | null = null;
  let headBone: THREE.Bone | null = null;
  let neckBone: THREE.Bone | null = null;
  const headRest = new THREE.Quaternion();
  const neckRest = new THREE.Quaternion();
  const faceMeshes: THREE.Mesh[] = [];
  const hitBox = new THREE.Box3();
  let spawnedAt = 0;

  let baseState: BaseState = 'Idle';
  let candidate: BaseState = 'Idle';
  let candidateSince = 0;
  let emote: string | null = null;
  let pending: { reaction: Reaction; until: number } | null = null;

  const fadeTo = (next: THREE.AnimationAction, duration: number) => {
    if (next === current) {
      next.reset().play();
      return;
    }
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(duration).play();
    current?.fadeOut(duration);
    current = next;
  };

  const playEmote = (name: string) => {
    const action = actions[name];
    if (!action) return;
    emote = name;
    fadeTo(action, 0.2);
  };

  const setBase = (state: BaseState) => {
    baseState = state;
    candidate = state;
    // Walking off mid-wave looks like sliding, so movement interrupts emotes.
    if (emote && state === 'Idle') return;
    emote = null;
    const action = actions[state];
    if (action) fadeTo(action, state === 'Idle' ? 0.4 : 0.25);
  };

  const onActionFinished = (event: { action: THREE.AnimationAction }) => {
    if (!emote || event.action !== actions[emote]) return;
    emote = null;
    const base = actions[baseState];
    if (base) fadeTo(base, 0.35);
  };

  // ----------------------------------------------------- face and bubble
  const face = { name: null as Face | null, amount: 0, until: 0 };
  const faceValues: Record<Face, number> = { Angry: 0, Surprised: 0, Sad: 0 };
  const setFace = (name: Face, amount: number, seconds: number) => {
    face.name = name;
    face.amount = amount;
    face.until = nowSec() + seconds;
  };

  let bubbleShown = false;
  let bubbleUntil = 0;
  let bubbleTrackUntil = 0;
  const say = (text: string, seconds = 2.6) => {
    bubbleText.textContent = text;
    bubble.classList.add('is-visible');
    bubbleShown = true;
    bubbleUntil = nowSec() + seconds;
  };

  // ---------------------------------------------------------- interaction
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const tapNdc = new THREE.Vector2();
  const localRay = new THREE.Ray();
  const inverseMatrix = new THREE.Matrix4();
  let pointerInside = false;
  let pointerBlocked = false;
  let blockCheckPending = false;
  let lastScrollAt = -10;
  const pointerClient = new THREE.Vector2();
  let pointerLeftWindow = false;
  let touchLookUntil = 0;
  let hovered = false;
  let hoverHintAt = 0;
  let boopAt = -10;
  let clickIndex = 0;
  const clickTimes: number[] = [];
  let lastActivity = nowSec();
  let leaveLineShown = false;
  let greeted = false;
  let boredCount = 0;

  const toNdc = (clientX: number, clientY: number, out: THREE.Vector2) =>
    out.set((clientX / layout.stageW) * 2 - 1, -(clientY / layout.stageH) * 2 + 1);

  const rayHitsRobot = (ray: THREE.Ray) => {
    if (!robot) return false;
    inverseMatrix.copy(robot.matrixWorld).invert();
    localRay.copy(ray).applyMatrix4(inverseMatrix);
    return localRay.intersectsBox(hitBox);
  };

  const isPaused = () => document.hidden || document.body.style.overflow === 'hidden';

  const setHover = (value: boolean) => {
    if (value === hovered) return;
    hovered = value;
    document.body.classList.toggle('robot-hover', value);
    const now = nowSec();
    if (value && greeted && !emote && !bubbleShown && now > hoverHintAt) {
      say(`${tapWord} me! 👆`, 1.6);
      hoverHintAt = now + 10;
    }
  };

  const reactToClick = () => {
    const now = nowSec();
    boopAt = now;
    lastActivity = now;
    clickTimes.push(now);
    while (clickTimes.length && now - clickTimes[0] > 1.6) clickTimes.shift();

    if (clickTimes.length >= 4) {
      clickTimes.length = 0;
      playEmote('No');
      setFace('Angry', 1, 1.6);
      say('Okay okay, easy! 😤');
      return;
    }

    const reaction = CLICK_REACTIONS[clickIndex++ % CLICK_REACTIONS.length];
    pending = null;
    playEmote(reaction.emote);
    if (reaction.face) setFace(reaction.face, 1, 1.2);
    else setFace('Surprised', 0.6, 0.35);
    say(reaction.text);
  };

  const queueReaction = (reaction: Reaction) => {
    say(reaction.text, 3);
    pending = { reaction, until: nowSec() + 5 };
  };

  const onPointerMove = (event: PointerEvent) => {
    lastActivity = nowSec();
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    pointerInside = true;
    pointerLeftWindow = false;
    pointerBlocked = isBlocked(event.target);
    blockCheckPending = false;
    pointerClient.set(event.clientX, event.clientY);
    toNdc(event.clientX, event.clientY, pointerNdc);
  };

  const onMouseOut = (event: MouseEvent) => {
    if (event.relatedTarget) return;
    pointerInside = false;
    pointerLeftWindow = true;
    if (robot && greeted && !leaveLineShown && !isPaused()) {
      leaveLineShown = true;
      say("Don't go yet! 🥺", 2.2);
    }
  };

  const onClick = (event: MouseEvent) => {
    lastActivity = nowSec();
    if (!robot || isPaused() || isBlocked(event.target)) return;
    toNdc(event.clientX, event.clientY, tapNdc);
    if (!pointerInside) {
      // Touch: look at where the finger tapped for a moment.
      pointerNdc.copy(tapNdc);
      touchLookUntil = nowSec() + 2.5;
    }
    raycaster.setFromCamera(tapNdc, camera);
    if (rayHitsRobot(raycaster.ray)) reactToClick();
  };

  const onKeyDown = () => {
    lastActivity = nowSec();
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('mouseout', onMouseOut);
  window.addEventListener('click', onClick);
  window.addEventListener('keydown', onKeyDown);

  // Section reactions: the robot comments once on each section you reach.
  const visitedSections = new Set<string>();
  let welcomedBack = false;
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = (entry.target as HTMLElement).id;
        if (SECTION_SIDE[id]) requestSide(SECTION_SIDE[id]);
        if (!robot || !greeted) continue;
        if (id === 'hero') {
          if (visitedSections.size > 0 && !welcomedBack) {
            welcomedBack = true;
            queueReaction({ emote: 'Wave', text: 'Welcome back! 👋' });
          }
          continue;
        }
        const reaction = SECTION_REACTIONS[id];
        if (!reaction || visitedSections.has(id)) continue;
        visitedSections.add(id);
        queueReaction(reaction);
      }
    },
    // A thin band across the middle of the screen: a section counts as
    // reached when it crosses the centre.
    { rootMargin: '-45% 0px -45% 0px' },
  );
  document.querySelectorAll('section[id]').forEach((section) => sectionObserver.observe(section));

  // ---------------------------------------------------------- load model
  const loader = new GLTFLoader();
  loader.load(
    MODEL_URL,
    (gltf) => {
      if (disposed) {
        disposeObject(gltf.scene);
        return;
      }
      const root = gltf.scene;

      mixer = new THREE.AnimationMixer(root);
      for (const clip of gltf.animations) actions[clip.name] = mixer.clipAction(clip);
      for (const name of EMOTES) {
        const action = actions[name];
        if (!action) continue;
        action.setLoop(name === 'Dance' ? THREE.LoopRepeat : THREE.LoopOnce, name === 'Dance' ? 2 : 1);
        action.clampWhenFinished = true;
      }
      mixer.addEventListener('finished', onActionFinished);

      root.traverse((obj) => {
        const bone = obj as THREE.Bone;
        if (bone.isBone) {
          if (!headBone && /^Head(_\d+)?$/.test(bone.name)) headBone = bone;
          if (!neckBone && /^Neck(_\d+)?$/.test(bone.name)) neckBone = bone;
        }
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const material of materials) {
            material.clippingPlanes = [revealPlane];
            const key = material.name.toLowerCase();
            if ((key === 'main' || key === 'grey' || key === 'black') && material instanceof THREE.MeshStandardMaterial) {
              robotMaterials[key] = material;
            }
          }
        }
        if (mesh.isMesh && mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
          if ('Surprised' in mesh.morphTargetDictionary) faceMeshes.push(mesh);
        }
      });

      current = actions.Idle ?? (gltf.animations[0] ? actions[gltf.animations[0].name] : null);
      current?.play();

      // Measure the robot in its idle pose (not the bind pose, which has
      // the arms out), to size it and to build the click/hover hit box.
      mixer.update(0);
      root.updateMatrixWorld(true);
      hitBox.setFromObject(root, true);
      const size = hitBox.getSize(new THREE.Vector3());
      model.height = size.y || 1;
      model.halfWidth = size.x / 2 || 0.5;
      model.footY = hitBox.min.y;
      if (headBone) {
        const headWorld = headBone.getWorldPosition(new THREE.Vector3());
        model.headTop = hitBox.max.y - headWorld.y;
        headRest.copy(headBone.quaternion);
      }
      if (neckBone) neckRest.copy(neckBone.quaternion);

      robot = root;
      updateLayout();
      applyFxColor();
      robot.position.set(
        side * layout.baseX,
        layout.groundY - model.footY * layout.scale,
        0,
      );
      robot.scale.setScalar(reducedMotion ? layout.scale : 0.0001);
      scene.add(robot);
      // Compile the robot's shaders now, in parallel where the GPU driver
      // allows, so its first frame at the splash reveal does not stall.
      renderer
        .compileAsync(scene, camera)
        .catch(() => undefined)
        .finally(() => appSignals.emit('robot-settled'));
    },
    undefined,
    (error) => {
      console.warn('Robot model failed to load', error);
      appSignals.emit('robot-settled');
    },
  );

  // ----------------------------------------------------------- frame loop
  const lookTarget = new THREE.Vector3(0, 0.5, LOOK_PLANE_Z);
  const desiredLook = new THREE.Vector3();
  const headPos = new THREE.Vector3();
  const lookDir = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const anchor = new THREE.Vector3();
  const lookQ = new THREE.Quaternion();
  const partQ = new THREE.Quaternion();
  const parentQ = new THREE.Quaternion();
  const localQ = new THREE.Quaternion();

  // Rotate a bone by a world-space rotation, whatever its local axes are.
  const rotateBoneInWorld = (bone: THREE.Object3D, q: THREE.Quaternion) => {
    if (!bone.parent) return;
    bone.parent.getWorldQuaternion(parentQ);
    localQ.copy(parentQ).invert().multiply(q).multiply(parentQ);
    bone.quaternion.premultiply(localQ);
  };

  let smoothScroll = window.scrollY;
  let lastScrollY = window.scrollY;
  let vxSmooth = 0;
  let yaw = -0.35;
  // Walking direction only flips on clear movement, so the tiny back-and-forth
  // of a scroll settling does not spin the robot around.
  let facing = 1;
  let perfFrames = 0;
  let perfTime = 0;
  let lookWeight = 1;
  let hoverAmount = 0;
  let lastTime = nowSec();
  let frameId = 0;

  const tick = () => {
    frameId = requestAnimationFrame(tick);
    const now = nowSec();
    const dt = Math.min(now - lastTime, 0.1);
    lastTime = now;

    // Nothing to draw while the tab is hidden or a modal covers the page.
    // This also keeps the modal's own backdrop blur cheap.
    if (isPaused()) {
      setHover(false);
      return;
    }
    if (!robot || !mixer || dt <= 0) return;
    // The splash covers the page until it opens; drawing the robot under it
    // would only take GPU time from the splash animation. The robot pops in
    // as the splash opens, so its entrance is actually seen.
    if (!appSignals.has('splash-reveal')) return;
    if (spawnedAt === 0) {
      spawnedAt = now;
      if (!reducedMotion) {
        revealPlane.constant = -1000; // hidden until the scan reaches it
        scanStart = now + SPAWN_DELAY;
        scanDuration = REVEAL_TIME;
        scanMode = 'reveal';
      }
    }

    // ---- scroll-driven walk
    const scrollY = window.scrollY;
    if (scrollY !== lastScrollY) {
      lastScrollY = scrollY;
      lastActivity = now;
      lastScrollAt = now;
      blockCheckPending = true;
    }
    smoothScroll = damp(smoothScroll, scrollY, 4.5, dt);
    const prevX = robot.position.x;
    const stroll = reducedMotion ? 0 : Math.sin(smoothScroll * STROLL_FREQ) * layout.halfW * 0.1;
    const x = side * layout.baseX + stroll;
    robot.position.x = x;
    const vx = layoutChanged ? 0 : (x - prevX) / dt;
    layoutChanged = false;
    vxSmooth = damp(vxSmooth, vx, 10, dt);
    const speed = Math.abs(vxSmooth);

    let desired: BaseState = baseState;
    if (baseState === 'Idle') {
      if (speed > 0.3) desired = speed > 3.2 ? 'Running' : 'Walking';
    } else if (baseState === 'Walking') {
      if (speed > 3.2) desired = 'Running';
      else if (speed < 0.12) desired = 'Idle';
    } else if (speed < 2.2) {
      desired = speed < 0.12 ? 'Idle' : 'Walking';
    }
    if (desired !== baseState) {
      if (candidate !== desired) {
        candidate = desired;
        candidateSince = now;
      } else if (now - candidateSince > 0.12) {
        setBase(desired);
      }
    } else {
      candidate = baseState;
    }
    if (baseState === 'Walking' && actions.Walking) {
      actions.Walking.timeScale = clamp(speed / 1.6, 0.75, 1.8);
    } else if (baseState === 'Running' && actions.Running) {
      actions.Running.timeScale = clamp(speed / 4.5, 0.85, 1.5);
    }

    // ---- body facing: walk direction while moving, the cursor when idle
    const lookActive = pointerInside || now < touchLookUntil;
    const robotNdcX = x / layout.halfW;
    let targetYaw: number;
    if (Math.abs(vxSmooth) > 0.25) facing = Math.sign(vxSmooth);
    if (baseState !== 'Idle' && !emote) {
      targetYaw = facing * 1.15;
    } else if (lookActive) {
      targetYaw = clamp((pointerNdc.x - robotNdcX) * 0.6, -0.6, 0.6);
    } else {
      targetYaw = -clamp(robotNdcX, -1, 1) * 0.35;
    }
    yaw = dampAngle(yaw, targetYaw, baseState === 'Idle' ? 6 : 8, dt);
    robot.rotation.y = yaw;

    // ---- scale: grow on hover, "boing" on click
    hoverAmount = damp(hoverAmount, hovered ? 1 : 0, 10, dt);
    const sinceBoop = now - boopAt;
    const jiggle = sinceBoop < 1.2 ? Math.exp(-sinceBoop * 6) * Math.sin(sinceBoop * 26) : 0;
    const s = layout.scale * (1 + hoverAmount * 0.035);
    robot.scale.set(s * (1 + jiggle * 0.06), s * (1 - jiggle * 0.09), s * (1 + jiggle * 0.06));
    robot.position.y = layout.groundY - model.footY * robot.scale.y;
    robot.updateMatrixWorld();

    // ---- greeting, section reactions and idle fidgets
    if (!greeted && now - spawnedAt > (reducedMotion ? 0.3 : SPAWN_DELAY + REVEAL_TIME * 0.85)) {
      greeted = true;
      lastActivity = now;
      if (!reducedMotion) playEmote('Wave');
      say(`Hi! I'm Ayush's bot 👋 ${tapWord} me!`, 3.4);
    }
    if (pending && now > pending.until) pending = null;
    if (pending && baseState === 'Idle' && !emote && scanStart < 0) {
      const { reaction } = pending;
      pending = null;
      playEmote(reaction.emote);
      if (reaction.face) setFace(reaction.face, 1, 1.2);
    }
    if (greeted && !reducedMotion && !emote && baseState === 'Idle' && now - lastActivity > 18) {
      lastActivity = now;
      playEmote(['Yes', 'ThumbsUp', 'Wave'][boredCount % 3]);
      if (boredCount === 0) say(window.scrollY < 200 ? 'Psst… scroll down 👇' : 'Still there? 👀', 2.8);
      boredCount += 1;
    }

    // ---- skeletal animation
    // Reset head and neck first: the look-at below is layered on top of the
    // clip each frame and must not build up on clips that skip those bones.
    if (headBone) headBone.quaternion.copy(headRest);
    if (neckBone) neckBone.quaternion.copy(neckRest);
    mixer.update(dt);

    // ---- head and neck follow the cursor
    if (lookActive) {
      raycaster.setFromCamera(pointerNdc, camera);
      const ray = raycaster.ray;
      const t = (LOOK_PLANE_Z - ray.origin.z) / ray.direction.z;
      desiredLook.copy(ray.direction).multiplyScalar(t).add(ray.origin);
    } else {
      desiredLook.set(x * 0.3, pointerLeftWindow ? -1.5 : 0.4, LOOK_PLANE_Z);
    }
    lookTarget.x = damp(lookTarget.x, desiredLook.x, 7, dt);
    lookTarget.y = damp(lookTarget.y, desiredLook.y, 7, dt);
    lookTarget.z = LOOK_PLANE_Z;

    const lookWeightTarget = emote
      ? BIG_EMOTES.has(emote) ? 0.2 : 0.6
      : baseState === 'Idle' ? 1 : 0.45;
    lookWeight = damp(lookWeight, lookWeightTarget, 5, dt);

    if (headBone && lookWeight > 0.01) {
      headBone.getWorldPosition(headPos);
      lookDir.subVectors(lookTarget, headPos).normalize();
      forward.set(0, 0, 1).applyQuaternion(robot.quaternion);
      lookQ.setFromUnitVectors(forward, lookDir);
      const angle = 2 * Math.acos(clamp(lookQ.w, -1, 1));
      const amount = Math.min(1, MAX_LOOK_ANGLE / Math.max(angle, 1e-4)) * lookWeight;
      const neckShare = neckBone ? 0.4 : 0;
      if (neckBone) {
        partQ.identity().slerp(lookQ, amount * neckShare);
        rotateBoneInWorld(neckBone, partQ);
      }
      partQ.identity().slerp(lookQ, amount * (1 - neckShare));
      rotateBoneInWorld(headBone, partQ);
    }

    // ---- facial expression
    for (const name of FACES) {
      let target = face.name === name && now < face.until ? face.amount : 0;
      if (name === 'Sad' && pointerLeftWindow) target = Math.max(target, 0.8);
      faceValues[name] = damp(faceValues[name], target, 8, dt);
      for (const mesh of faceMeshes) {
        const index = mesh.morphTargetDictionary?.[name];
        if (index !== undefined && mesh.morphTargetInfluences) {
          mesh.morphTargetInfluences[index] = faceValues[name];
        }
      }
    }

    // ---- hover (mouse only)
    // While the page scrolls under a still cursor, the element below it
    // changes without a pointermove, so hover waits for the scroll to settle
    // and then checks once what is under the cursor.
    const scrolling = now - lastScrollAt < 0.35;
    if (!scrolling && blockCheckPending && pointerInside) {
      blockCheckPending = false;
      pointerBlocked = isBlocked(document.elementFromPoint(pointerClient.x, pointerClient.y));
    }
    let hit = false;
    if (pointerInside && !pointerBlocked && !scrolling) {
      raycaster.setFromCamera(pointerNdc, camera);
      hit = rayHitsRobot(raycaster.ray);
    }
    setHover(hit);

    // ---- hologram scan ring and projector pad
    const heightW = model.height * robot.scale.y;
    const ringR = model.halfWidth * robot.scale.x * 1.35;
    let scanGlow = 0;
    if (scanStart >= 0 && now >= scanStart) {
      const t = (now - scanStart) / scanDuration;
      if (t >= 1) {
        scanStart = -1;
        fxOpacity(scanRing, 0);
        fxOpacity(scanSlice, 0);
        if (scanMode === 'hide') {
          // Dissolved: jump to the new side and materialize there.
          side = warpTo;
          warpTo = 0;
          layoutChanged = true;
          revealPlane.constant = -1000;
          startScan('reveal', WARP_IN);
        } else {
          revealPlane.constant = 1000;
          if (queuedSide && queuedSide !== side) {
            warpTo = queuedSide;
            startScan('hide', WARP_OUT);
          }
          queuedSide = 0;
        }
      } else {
        const e = easeInOutSine(t);
        const up = scanMode === 'reveal';
        const y = layout.groundY + heightW * 1.04 * (up ? e : 1 - e);
        if (scanMode !== 'rescan') revealPlane.constant = y;
        scanGlow = Math.min(1, t * 6, (1 - t) * 6);
        scanRing.position.set(x, y, 0);
        scanRing.scale.setScalar(ringR);
        scanSlice.position.set(x, y, 0);
        scanSlice.scale.setScalar(ringR);
        fxOpacity(scanRing, 0.95 * scanGlow);
        fxOpacity(scanSlice, (isLight ? 0.2 : 0.12) * scanGlow);
      }
    }
    gaugeProgress = damp(gaugeProgress, clamp(scrollY / maxScroll, 0, 1), 6, dt);
    gaugeMaterial.uniforms.uProgress.value = gaugeProgress;
    const padOn = (reducedMotion || now - spawnedAt > SPAWN_DELAY * 0.4) && !(scanStart >= 0 && scanMode === 'hide');
    padLevel = damp(padLevel, padOn ? 1 : 0, 3.5, dt);
    const padPulse = reducedMotion ? 1 : 0.8 + 0.2 * Math.sin(now * 2.2);
    const padBase = (isLight ? 0.55 : 0.4) * padLevel * padPulse + scanGlow * 0.35;
    padOuter.position.set(x, layout.groundY + 0.01, 0.15);
    padOuter.scale.setScalar(ringR * 0.85);
    padInner.position.copy(padOuter.position);
    padInner.scale.setScalar(ringR * 0.85);
    padInner.rotation.z = reducedMotion ? 0 : now * 0.6;
    fxOpacity(padOuter, Math.min(1, padBase * 1.6));
    fxOpacity(padInner, padBase * 0.75);

    // ---- draw only the window around the robot, snapped to device pixels
    const dpr = window.devicePixelRatio || 1;
    const centerPx = ((x / layout.halfW) * 0.5 + 0.5) * layout.stageW;
    const groundPx = (0.5 - (layout.groundY / layout.halfH) * 0.5) * layout.stageH;
    const left = Math.round((centerPx - win.w / 2) * dpr) / dpr;
    const top = Math.round((groundPx + win.footPad - win.h) * dpr) / dpr;
    if (left !== win.left || top !== win.top) {
      win.left = left;
      win.top = top;
      viewCam.setViewOffset(layout.stageW, layout.stageH, left, top, win.w, win.h);
      canvas.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    }
    renderer.render(scene, viewCam);

    // ---- keep the frame rate steady on slower GPUs
    // Measured after the entrance (shader warm-up stalls are not the GPU's
    // steady speed). Only ever steps down, so it cannot oscillate.
    if (now - spawnedAt > 2.5 && pixelRatio > MIN_PIXEL_RATIO) {
      perfFrames += 1;
      perfTime += dt;
      if (perfFrames >= 90) {
        if (perfTime / perfFrames > SLOW_FRAME_SECONDS) {
          pixelRatio = Math.max(MIN_PIXEL_RATIO, pixelRatio - 0.25);
          renderer.setPixelRatio(pixelRatio);
        }
        perfFrames = 0;
        perfTime = 0;
      }
    }

    // ---- speech bubble follows the robot's head
    if (bubbleShown && now > bubbleUntil) {
      bubbleShown = false;
      bubble.classList.remove('is-visible');
      bubbleTrackUntil = now + 0.35;
    }
    if ((bubbleShown || now < bubbleTrackUntil) && headBone) {
      headBone.getWorldPosition(anchor);
      anchor.y += model.headTop * robot.scale.y + 0.12;
      anchor.project(camera);
      const bx = clamp((anchor.x * 0.5 + 0.5) * layout.stageW, 130, layout.stageW - 130);
      const by = Math.max((-anchor.y * 0.5 + 0.5) * layout.stageH, 110);
      bubble.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
    }
  };
  frameId = requestAnimationFrame(tick);

  const resizeObserver = new ResizeObserver(updateLayout);
  resizeObserver.observe(container);

  // A theme switch recolors the hologram and sweeps a scan down the robot.
  const themeObserver = new MutationObserver(() => {
    const light = document.documentElement.classList.contains('light');
    if (light === isLight) return;
    isLight = light;
    applyFxColor();
    if (robot && spawnedAt > 0 && !reducedMotion && scanStart < 0) startScan('rescan', RESCAN_TIME);
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  return () => {
    disposed = true;
    cancelAnimationFrame(frameId);
    resizeObserver.disconnect();
    themeObserver.disconnect();
    pageObserver.disconnect();
    sectionObserver.disconnect();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('mouseout', onMouseOut);
    window.removeEventListener('click', onClick);
    window.removeEventListener('keydown', onKeyDown);
    document.body.classList.remove('robot-hover');
    bubble.classList.remove('is-visible');

    if (mixer) {
      mixer.removeEventListener('finished', onActionFinished);
      mixer.stopAllAction();
    }
    if (robot) disposeObject(robot);
    for (const mesh of fxMeshes) disposeObject(mesh);
    envTexture.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}

export const Hero3DInteractive: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const bubbleTextRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const bubble = bubbleRef.current;
    const bubbleText = bubbleTextRef.current;
    if (!container || !bubble || !bubbleText) return;

    // Setting up WebGL (renderer, environment map, shaders) blocks the main
    // thread for a moment. Doing it while the splash screen plays its
    // entrance made that entrance stutter, so it waits until the entrance
    // has finished. The model file itself is preloaded from index.html.
    let stop: (() => void) | undefined;
    const timer = window.setTimeout(
      () => {
        stop = startRobot(container, bubble, bubbleText);
      },
      appSignals.has('splash-reveal') ? 0 : ROBOT_INIT_DELAY_MS,
    );
    return () => {
      window.clearTimeout(timer);
      stop?.();
    };
  }, []);

  return (
    <>
      <div className="robot-stage pointer-events-none z-0 overflow-hidden select-none" aria-hidden="true">
        {/* Soft ambient glow behind the robot */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,240,255,0.04)_0%,transparent_100%)]" />
        <div ref={containerRef} className="absolute inset-0" />
      </div>
      <div ref={bubbleRef} className="robot-bubble" aria-hidden="true">
        <div className="robot-bubble__inner">
          <span ref={bubbleTextRef} />
        </div>
      </div>
    </>
  );
};
