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
  { emote: 'Yes', text: "Yep, I'm fully 3D 🤖" },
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
const SCROLL_PATH_FREQ = 0.0014;
const LOOK_PLANE_Z = 4;
const MAX_LOOK_ANGLE = 0.85;
const MAX_PIXEL_RATIO = 1.5;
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

const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;';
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
  const rimLight = new THREE.DirectionalLight(0x00f0ff, 3);
  rimLight.position.set(-5, 5, -5);
  scene.add(rimLight);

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
    renderer.setSize(w, h, false);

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
        if (!entry.isIntersecting || !robot || !greeted) continue;
        const id = (entry.target as HTMLElement).id;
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
      robot.position.set(
        reducedMotion ? layout.baseX : layout.baseX * Math.cos(window.scrollY * SCROLL_PATH_FREQ),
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
    if (spawnedAt === 0) spawnedAt = now;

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
    const x = reducedMotion ? layout.baseX : layout.baseX * Math.cos(smoothScroll * SCROLL_PATH_FREQ);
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
    if (baseState !== 'Idle' && !emote) {
      targetYaw = Math.sign(vxSmooth) * 1.15;
    } else if (lookActive) {
      targetYaw = clamp((pointerNdc.x - robotNdcX) * 0.6, -0.6, 0.6);
    } else {
      targetYaw = -clamp(robotNdcX, -1, 1) * 0.35;
    }
    yaw = dampAngle(yaw, targetYaw, baseState === 'Idle' ? 6 : 8, dt);
    robot.rotation.y = yaw;

    // ---- scale: pop-in on load, grow on hover, "boing" on click
    const spawn = reducedMotion ? 1 : easeOutBack(clamp((now - spawnedAt) / 0.7, 0, 1));
    hoverAmount = damp(hoverAmount, hovered ? 1 : 0, 10, dt);
    const sinceBoop = now - boopAt;
    const jiggle = sinceBoop < 1.2 ? Math.exp(-sinceBoop * 6) * Math.sin(sinceBoop * 26) : 0;
    const s = layout.scale * Math.max(spawn, 0.0001) * (1 + hoverAmount * 0.035);
    robot.scale.set(s * (1 + jiggle * 0.06), s * (1 - jiggle * 0.09), s * (1 + jiggle * 0.06));
    robot.position.y = layout.groundY - model.footY * robot.scale.y;
    robot.updateMatrixWorld();

    // ---- greeting, section reactions and idle fidgets
    if (!greeted && now - spawnedAt > 0.55) {
      greeted = true;
      lastActivity = now;
      if (!reducedMotion) playEmote('Wave');
      say(`Hi! I'm Ayush's bot 👋 ${tapWord} me!`, 3.4);
    }
    if (pending && now > pending.until) pending = null;
    if (pending && baseState === 'Idle' && !emote) {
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

    renderer.render(scene, camera);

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

  return () => {
    disposed = true;
    cancelAnimationFrame(frameId);
    resizeObserver.disconnect();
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
