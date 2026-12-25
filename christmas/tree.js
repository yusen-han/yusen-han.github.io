import * as THREE from 'three';

const canvas = document.getElementById('tree');
const note = document.getElementById('scene-note');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (err) {
  if (note) note.hidden = false;
  throw err;
}

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const motion = reduced ? 0 : 1;

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);

function radialTexture(stops, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const glowTex = radialTexture([
  [0, 'rgba(255,255,255,1)'],
  [0.22, 'rgba(255,255,255,0.9)'],
  [0.5, 'rgba(255,255,255,0.32)'],
  [1, 'rgba(255,255,255,0)'],
]);
const flakeTex = radialTexture([
  [0, 'rgba(255,255,255,1)'],
  [0.35, 'rgba(255,255,255,0.7)'],
  [1, 'rgba(255,255,255,0)'],
]);
const groundTex = radialTexture([
  [0, 'rgba(140,160,255,0.55)'],
  [0.32, 'rgba(110,120,255,0.24)'],
  [0.62, 'rgba(90,90,230,0.07)'],
  [1, 'rgba(0,0,0,0)'],
], 256);

const tree = new THREE.Group();
scene.add(tree);

const cones = [
  { r: 1.68, h: 1.85, baseY: 0.62, color: 0x0d4a2f },
  { r: 1.34, h: 1.7, baseY: 1.5, color: 0x105539 },
  { r: 1.02, h: 1.55, baseY: 2.4, color: 0x126142 },
  { r: 0.72, h: 1.4, baseY: 3.25, color: 0x156d4a },
];

for (let i = 0; i < cones.length; i++) {
  const c = cones[i];
  const geo = new THREE.ConeGeometry(c.r, c.h, 11, 1);
  const mat = new THREE.MeshStandardMaterial({
    color: c.color,
    roughness: 0.72,
    metalness: 0.06,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = c.baseY + c.h / 2;
  mesh.rotation.y = i * 0.55;
  tree.add(mesh);
}

const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.17, 0.25, 0.8, 12),
  new THREE.MeshStandardMaterial({ color: 0x2a1a11, roughness: 0.95 }),
);
trunk.position.y = 0.4;
tree.add(trunk);

function starShape(outer, inner) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

const starGeo = new THREE.ExtrudeGeometry(starShape(0.36, 0.155), {
  depth: 0.09,
  bevelEnabled: true,
  bevelThickness: 0.03,
  bevelSize: 0.03,
  bevelSegments: 2,
});
starGeo.center();
const starMat = new THREE.MeshStandardMaterial({
  color: 0xffdc7a,
  emissive: 0xffb02e,
  emissiveIntensity: 2.1,
  metalness: 0.35,
  roughness: 0.3,
  flatShading: true,
});
const star = new THREE.Mesh(starGeo, starMat);
star.position.set(0, 4.98, 0);
tree.add(star);

const starGlowMat = new THREE.SpriteMaterial({
  map: glowTex,
  color: 0xffc247,
  blending: THREE.AdditiveBlending,
  transparent: true,
  depthWrite: false,
  opacity: 0.85,
  toneMapped: false,
});
const starGlow = new THREE.Sprite(starGlowMat);
starGlow.position.set(0, 4.98, -0.02);
starGlow.scale.setScalar(2.1);
tree.add(starGlow);

const palette = [0xfff1c9, 0xffd166, 0xff5d5d, 0x7fe7ff, 0xff8ad8];
const bulbs = [];

cones.forEach((cone, ci) => {
  const count = [24, 20, 16, 11][ci];
  for (let i = 0; i < count; i++) {
    const f = ((i + 0.5) / count) * 0.86 + 0.03;
    const angle = i * 2.399963 + ci * 1.3 + Math.random() * 0.4;
    const radius = cone.r * (1 - f) + 0.07;
    const y = cone.baseY + f * cone.h;
    const color = palette[Math.floor(Math.random() * palette.length)];

    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.95,
      toneMapped: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    const base = 0.32 + Math.random() * 0.14;
    sprite.scale.setScalar(base);
    tree.add(sprite);

    bulbs.push({
      sprite,
      mat,
      base,
      phase: Math.random() * Math.PI * 2,
      speed: 1.2 + Math.random() * 2.2,
    });
  }
});

for (let ci = 0; ci < cones.length; ci++) {
  const cone = cones[ci];
  const points = [];
  const steps = 90;
  const turns = 1.9 + ci * 0.15;
  const startAngle = ci * 1.1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const f = 0.05 + t * 0.9;
    const y = cone.baseY + f * cone.h;
    const radius = cone.r * (1 - f) + 0.05;
    const angle = startAngle + t * turns * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 220, 0.012, 5, false),
    new THREE.MeshBasicMaterial({ color: 0xffdf9a, toneMapped: false }),
  );
  tree.add(tube);
}

function createGift(size, boxColor, ribbonColor, x, z, rotY) {
  const gift = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(size, size, size),
    new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.5, metalness: 0.08 }),
  );
  gift.add(box);
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.35,
    metalness: 0.25,
    emissive: ribbonColor,
    emissiveIntensity: 0.08,
  });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.03, size * 1.03, size * 0.13), ribbonMat);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.13, size * 1.03, size * 1.03), ribbonMat);
  gift.add(r1, r2);
  gift.position.set(x, size / 2, z);
  gift.rotation.y = rotY;
  tree.add(gift);
}

createGift(0.62, 0xb3261e, 0xf3e7c9, 1.15, 0.55, 0.4);
createGift(0.48, 0x1f6f78, 0xffd166, -1.05, 0.62, -0.35);
createGift(0.42, 0xe8dcc4, 0xb3261e, 0.25, 1.05, 0.2);
createGift(0.34, 0x4b2e83, 0xffd166, -0.45, -1.15, 0.8);

const mound = new THREE.Mesh(
  new THREE.CylinderGeometry(2.02, 2.5, 0.2, 56),
  new THREE.MeshStandardMaterial({ color: 0x111a2c, roughness: 0.95, metalness: 0 }),
);
mound.position.y = -0.1;
scene.add(mound);

const groundGlow = new THREE.Mesh(
  new THREE.PlaneGeometry(9, 9),
  new THREE.MeshBasicMaterial({
    map: groundTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  }),
);
groundGlow.rotation.x = -Math.PI / 2;
groundGlow.position.y = 0.006;
scene.add(groundGlow);

scene.add(new THREE.HemisphereLight(0x8fa8ff, 0x140c08, 0.55));
const keyLight = new THREE.DirectionalLight(0xdfe8ff, 1.4);
keyLight.position.set(4, 8, 6);
scene.add(keyLight);
const warmLight = new THREE.PointLight(0xffa95c, 26, 12, 2);
warmLight.position.set(-3.4, 2.0, 2.6);
scene.add(warmLight);
const coolLight = new THREE.PointLight(0x6fb8ff, 22, 12, 2);
coolLight.position.set(3.6, 3.2, 2.2);
scene.add(coolLight);
const starLight = new THREE.PointLight(0xffc46b, 35, 9, 2);
starLight.position.set(0, 5.0, 0.6);
scene.add(starLight);

const snowCount = window.innerWidth < 700 ? 700 : 1500;
const snowPositions = new Float32Array(snowCount * 3);
const snowSpeeds = new Float32Array(snowCount);
const snowPhases = new Float32Array(snowCount);
for (let i = 0; i < snowCount; i++) {
  const i3 = i * 3;
  snowPositions[i3] = (Math.random() - 0.5) * 24;
  snowPositions[i3 + 1] = Math.random() * 16;
  snowPositions[i3 + 2] = Math.random() * 16 - 10;
  snowSpeeds[i] = 0.5 + Math.random() * 0.9;
  snowPhases[i] = Math.random() * Math.PI * 2;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
const snow = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({
    size: 0.085,
    map: flakeTex,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xdfe9ff,
    sizeAttenuation: true,
    toneMapped: false,
  }),
);
scene.add(snow);

function resize() {
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  renderer.setSize(w, h, false);
  const aspect = w / h;
  camera.aspect = aspect;
  if (window.innerWidth >= 1160 && aspect >= 1.25) {
    camera.fov = 38;
    camera.position.set(0, 3.0, 9.9);
    camera.lookAt(0, 2.62, 0);
  } else if (h < 520 && aspect > 1.5) {
    camera.fov = 42;
    camera.position.set(0, 4.8, 16);
    camera.lookAt(0, 4.6, 0);
  } else if (aspect < 0.7) {
    camera.fov = 44;
    camera.position.set(0, 4.35, 17);
    camera.lookAt(0, 4.0, 0);
  } else {
    camera.fov = 42;
    camera.position.set(0, 4.3, 15.4);
    camera.lookAt(0, 4.0, 0);
  }
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

let dragging = false;
let lastX = 0;
let lastMove = 0;

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  lastX = e.clientX;
  canvas.setPointerCapture(e.pointerId);
  canvas.style.cursor = 'grabbing';
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX;
  lastX = e.clientX;
  tree.rotation.y += dx * 0.008;
  lastMove = performance.now();
});

function endDrag(e) {
  if (!dragging) return;
  dragging = false;
  canvas.style.cursor = 'grab';
  if (e && e.pointerId !== undefined && canvas.hasPointerCapture(e.pointerId)) {
    canvas.releasePointerCapture(e.pointerId);
  }
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

let last = performance.now();

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const t = now / 1000;

  if (!dragging && now - lastMove > 1500) {
    tree.rotation.y += dt * 0.16 * motion;
  }

  for (const b of bulbs) {
    const tw = 0.5 + 0.5 * Math.sin(t * b.speed * motion + b.phase);
    b.mat.opacity = 0.4 + 0.6 * tw;
    b.sprite.scale.setScalar(b.base * (0.8 + 0.35 * tw));
  }

  star.rotation.z = Math.sin(t * 0.8 * motion) * 0.06;
  star.scale.setScalar(1 + 0.04 * Math.sin(t * 2.4 * motion));
  starMat.emissiveIntensity = 1.9 + 0.7 * Math.sin(t * 2.6 * motion);
  starGlowMat.opacity = 0.75 + 0.2 * Math.sin(t * 2.6 * motion);

  if (motion) {
    const pos = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      const i3 = i * 3;
      pos[i3 + 1] -= snowSpeeds[i] * dt;
      pos[i3] += Math.sin(t * 0.7 + snowPhases[i]) * dt * 0.22;
      if (pos[i3 + 1] < -0.3) {
        pos[i3 + 1] = 14 + Math.random() * 2;
        pos[i3] = (Math.random() - 0.5) * 24;
        pos[i3 + 2] = Math.random() * 16 - 10;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
