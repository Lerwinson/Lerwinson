/* ============================================================
   Parametric 3D furniture viewer (Three.js + WebGL)
   Real-time rebuild on dimension/material/color change,
   360° orbit, zoom, exploded view, measurement overlays.
   Desarrollado por Lerwinson Mendoza © 2026
   ============================================================ */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const M = (cm) => (cm || 0) / 100; // cm -> meters

/* ---------- material factory ---------- */
function makeMaterial(kind, color) {
  const c = new THREE.Color(color || '#0066FF');
  switch (kind) {
    case 'metal':
      return new THREE.MeshStandardMaterial({ color: c, metalness: 0.9, roughness: 0.28 });
    case 'wood':
      return new THREE.MeshStandardMaterial({ color: c, metalness: 0.05, roughness: 0.7 });
    case 'fabric':
    default:
      return new THREE.MeshStandardMaterial({ color: c, metalness: 0.0, roughness: 0.95 });
  }
}

function box(w, h, d, mat, name) {
  const g = new THREE.BoxGeometry(w, h, d, 1, 1, 1);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = true; m.name = name || 'part';
  return m;
}

/* round-ish cushion: box with slight scale to fake softness */
function cushion(w, h, d, mat, name) {
  const m = box(w, h, d, mat, name);
  return m;
}

/* ---------- text sprite for measurements ---------- */
function makeLabel(text) {
  const canvas = document.createElement('canvas');
  const pad = 16; const fs = 48;
  const ctx = canvas.getContext('2d');
  ctx.font = `bold ${fs}px Sora, sans-serif`;
  const w = ctx.measureText(text).width;
  canvas.width = w + pad * 2; canvas.height = fs + pad;
  ctx.font = `bold ${fs}px Sora, sans-serif`;
  ctx.fillStyle = 'rgba(0,102,255,0.92)';
  roundRect(ctx, 0, 0, canvas.width, canvas.height, 14); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  const scale = 0.0023;
  spr.scale.set(canvas.width * scale, canvas.height * scale, 1);
  return spr;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/* ============================================================
   Build a furniture group from a spec.
   spec = { type, dims{...cm}, seats, colors{primary,secondary,wood,metal}, parts{legs,arms,back} }
   ============================================================ */
export function buildFurniture(spec) {
  const g = new THREE.Group();
  const d = spec.dims || {};
  const colors = spec.colors || {};
  const fabric = makeMaterial('fabric', colors.primary || '#0066FF');
  const fabric2 = makeMaterial('fabric', colors.secondary || colors.primary || '#001F4D');
  const wood = makeMaterial('wood', colors.wood || '#6b4a2b');
  const metal = makeMaterial('metal', colors.metal || '#9aa3ad');
  const legMat = (spec.parts?.legs === 'metal') ? metal : wood;

  const type = spec.type || 'sofa';
  const L = M(d.length || 200), H = M(d.height || 85), D = M(d.depth || 90);
  const seatH = M(d.seatHeight || 45);
  const backH = M(d.backHeight || 78);
  const armH = M(d.armHeight || 60);
  const th = M((d.thickness || 18) * 1.4); // visual thickness

  const addPart = (mesh, dir) => { mesh.userData.explodeDir = dir || new THREE.Vector3(0, 1, 0); g.add(mesh); return mesh; };

  if (type === 'table') {
    const topH = th * 1.3;
    const top = box(L, topH, D, wood, 'top'); top.position.y = H - topH / 2; addPart(top, new THREE.Vector3(0, 1, 0));
    const legR = Math.min(L, D) * 0.05; const lx = L / 2 - legR * 2, lz = D / 2 - legR * 2;
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach((p, i) => {
      const leg = box(legR * 2, H - topH, legR * 2, legMat, 'leg' + i);
      leg.position.set(p[0], (H - topH) / 2, p[1]); addPart(leg, new THREE.Vector3(Math.sign(p[0]) || 1, -1, Math.sign(p[1]) || 1).normalize());
    });
  } else if (type === 'bed') {
    const frame = box(L, seatH * 0.5, D, wood, 'frame'); frame.position.y = seatH * 0.25 + 0.08; addPart(frame, new THREE.Vector3(0, -1, 0));
    const mattress = cushion(L * 0.96, seatH * 0.55, D * 0.96, fabric, 'mattress'); mattress.position.y = seatH * 0.6; addPart(mattress, new THREE.Vector3(0, 1, 0));
    const head = box(L, backH, th, fabric2, 'headboard'); head.position.set(0, backH / 2, -D / 2 + th / 2); addPart(head, new THREE.Vector3(0, 0, -1));
  } else if (type === 'shelf') {
    const sideTh = th; const shelves = Math.max(2, Math.round(H / 0.42));
    const left = box(sideTh, H, D, wood, 'left'); left.position.set(-L / 2 + sideTh / 2, H / 2, 0); addPart(left, new THREE.Vector3(-1, 0, 0));
    const right = box(sideTh, H, D, wood, 'right'); right.position.set(L / 2 - sideTh / 2, H / 2, 0); addPart(right, new THREE.Vector3(1, 0, 0));
    for (let i = 0; i <= shelves; i++) {
      const y = (i / shelves) * (H - sideTh) + sideTh / 2;
      const sh = box(L, sideTh * 0.8, D, wood, 'shelf' + i); sh.position.set(0, y, 0); addPart(sh, new THREE.Vector3(0, 1, 0));
    }
  } else {
    /* ----- sofa / chair (modular) ----- */
    const hasArms = spec.parts?.arms !== false && type !== 'chair' ? true : (spec.parts?.arms === true);
    const armW = hasArms ? Math.min(L * 0.12, 0.22) : 0;
    const innerL = L - armW * 2;
    const seats = Math.max(1, spec.seats || Math.round(innerL / 0.65));
    const seatDepth = D - th;

    // base
    const base = box(L, seatH * 0.7, D, fabric2, 'base'); base.position.y = seatH * 0.35 + 0.05; addPart(base, new THREE.Vector3(0, -1, 0));

    // seat cushions
    const cw = innerL / seats;
    for (let i = 0; i < seats; i++) {
      const x = -innerL / 2 + cw * (i + 0.5);
      const seat = cushion(cw * 0.96, seatH * 0.4, seatDepth * 0.92, fabric, 'seat' + i);
      seat.position.set(x, seatH * 0.85, th * 0.4);
      addPart(seat, new THREE.Vector3((i - (seats - 1) / 2) * 0.6, 1, 0.3));
      // back cushions
      const bch = backH - seatH;
      const back = cushion(cw * 0.96, bch * 0.9, th * 1.6, fabric, 'back' + i);
      back.position.set(x, seatH + bch / 2, -D / 2 + th * 1.1);
      addPart(back, new THREE.Vector3((i - (seats - 1) / 2) * 0.6, 0.4, -1));
    }
    // backrest structure
    const backStruct = box(innerL, backH, th, fabric2, 'backrest');
    backStruct.position.set(0, backH / 2, -D / 2 + th / 2); addPart(backStruct, new THREE.Vector3(0, 0, -1));

    // arms
    if (hasArms) {
      [-1, 1].forEach((s, i) => {
        const arm = box(armW, armH, D, fabric, 'arm' + i);
        arm.position.set(s * (L / 2 - armW / 2), armH / 2, 0);
        addPart(arm, new THREE.Vector3(s, 0.2, 0));
      });
    }

    // legs
    const legH = seatH * 0.45; const legR = 0.03;
    const lx = L / 2 - 0.12, lz = D / 2 - 0.12;
    [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]].forEach((p, i) => {
      const leg = box(legR * 2, legH, legR * 2, legMat, 'leg' + i);
      leg.position.set(p[0], legH / 2, p[1]);
      addPart(leg, new THREE.Vector3(Math.sign(p[0]) || 1, -1, Math.sign(p[1]) || 1).normalize());
    });
  }

  // center group on ground
  const bb = new THREE.Box3().setFromObject(g);
  const center = bb.getCenter(new THREE.Vector3());
  g.children.forEach((c) => { c.userData.home = c.position.clone(); });
  g.position.x -= center.x; g.position.z -= center.z;
  g.userData.size = bb.getSize(new THREE.Vector3());
  return g;
}

/* ============================================================
   Viewer controller
   ============================================================ */
export function createViewer(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 100);
  camera.position.set(2.6, 1.9, 3.2);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 1.2; controls.maxDistance = 10;
  controls.maxPolarAngle = Math.PI / 1.95;
  controls.target.set(0, 0.55, 0);

  // lights
  const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x0a0f1c, 0.85); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(4, 7, 5);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5; key.shadow.camera.far = 30;
  key.shadow.camera.left = -5; key.shadow.camera.right = 5; key.shadow.camera.top = 5; key.shadow.camera.bottom = -5;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x4f8bff, 0.6); fill.position.set(-5, 3, -3); scene.add(fill);
  const rim = new THREE.PointLight(0x0066ff, 12, 12); rim.position.set(-2, 2.5, -3); scene.add(rim);

  // ground
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x0a1626, roughness: 1, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(6, 64), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.position.y = 0; scene.add(ground);
  const grid = new THREE.GridHelper(12, 24, 0x1f4f8f, 0x123); grid.material.opacity = 0.35; grid.material.transparent = true; scene.add(grid);

  let furniture = null;
  let measureGroup = null;
  let explode = 0; let measuring = false; let autoRotate = false;

  function clearFurniture() {
    if (furniture) { scene.remove(furniture); disposeObj(furniture); furniture = null; }
    if (measureGroup) { scene.remove(measureGroup); disposeObj(measureGroup); measureGroup = null; }
  }

  function setSpec(spec, o = {}) {
    clearFurniture();
    furniture = buildFurniture(spec);
    scene.add(furniture);
    // frame camera to size
    const size = furniture.userData.size || new THREE.Vector3(2, 1, 1);
    const maxd = Math.max(size.x, size.y, size.z);
    controls.target.set(0, size.y * 0.45, 0);
    const keepCam = o.keepCamera ?? opts.keepCamera;
    if (!keepCam) {
      camera.position.set(maxd * 1.3, size.y * 1.1 + 0.6, maxd * 1.5);
    }
    controls.minDistance = maxd * 0.7;
    controls.maxDistance = maxd * 5;
    buildMeasure(spec);
    applyExplode();
    setMeasure(measuring);
    return furniture;
  }

  function buildMeasure(spec) {
    if (measureGroup) { scene.remove(measureGroup); disposeObj(measureGroup); }
    measureGroup = new THREE.Group();
    const d = spec.dims || {};
    const size = furniture.userData.size;
    const x = size.x / 2, y = size.y, z = size.z / 2;
    const lineMat = new THREE.LineBasicMaterial({ color: 0x0066ff });
    const mkLine = (a, b) => new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), lineMat);
    // width line (X) along front bottom
    measureGroup.add(mkLine(new THREE.Vector3(-x, 0.01, z + 0.12), new THREE.Vector3(x, 0.01, z + 0.12)));
    const wLbl = makeLabel(`${d.length || '—'} cm`); wLbl.position.set(0, 0.12, z + 0.12); measureGroup.add(wLbl);
    // height line (Y)
    measureGroup.add(mkLine(new THREE.Vector3(x + 0.12, 0, z), new THREE.Vector3(x + 0.12, y, z)));
    const hLbl = makeLabel(`${d.height || '—'} cm`); hLbl.position.set(x + 0.12, y / 2, z); measureGroup.add(hLbl);
    // depth line (Z)
    measureGroup.add(mkLine(new THREE.Vector3(x + 0.12, 0.01, -z), new THREE.Vector3(x + 0.12, 0.01, z)));
    const dLbl = makeLabel(`${d.depth || '—'} cm`); dLbl.position.set(x + 0.12, 0.12, 0); measureGroup.add(dLbl);
    measureGroup.visible = false;
    scene.add(measureGroup);
  }

  function applyExplode() {
    if (!furniture) return;
    furniture.children.forEach((c) => {
      const home = c.userData.home; if (!home) return;
      const dir = c.userData.explodeDir || new THREE.Vector3(0, 1, 0);
      c.position.copy(home).addScaledVector(dir, explode * 0.55);
    });
  }

  function setExplode(v) { explode = Math.max(0, Math.min(1, v)); applyExplode(); }
  function setMeasure(on) { measuring = !!on; if (measureGroup) measureGroup.visible = measuring; }
  function setAutoRotate(on) { autoRotate = !!on; controls.autoRotate = autoRotate; controls.autoRotateSpeed = 1.6; }
  function reset() { explode = 0; applyExplode(); controls.reset(); }

  // resize handling
  function resize() {
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || canvas.parentElement.clientHeight || w * 0.62;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas.parentElement);
  resize();

  let raf;
  function loop() { raf = requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); }
  loop();

  function dispose() {
    cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
    clearFurniture(); renderer.dispose();
  }

  return { setSpec, setExplode, setMeasure, setAutoRotate, reset, dispose, scene, camera, controls };
}

function disposeObj(obj) {
  obj.traverse?.((c) => {
    if (c.geometry) c.geometry.dispose();
    if (c.material) { (Array.isArray(c.material) ? c.material : [c.material]).forEach((m) => { m.map?.dispose?.(); m.dispose?.(); }); }
  });
}

/* helper: convert a product record into a viewer spec */
export function productToSpec(p) {
  const cat = p.category || 'Sofás';
  let type = 'sofa';
  if (cat === 'Mesas') type = 'table';
  else if (cat === 'Camas') type = 'bed';
  else if (cat === 'Almacenaje') type = 'shelf';
  else if (cat === 'Sillas') type = 'chair';
  return {
    type,
    dims: { ...p.dimensions },
    seats: p.seats || 3,
    colors: { primary: p.materials?.color1 || '#0066FF', secondary: p.materials?.color2 || '#001F4D', wood: woodHex(p.materials?.wood), metal: '#9aa3ad' },
    parts: { legs: (p.materials?.metal && p.materials.metal !== 'Ninguno') ? 'metal' : 'wood', arms: type !== 'chair', back: 'straight' },
  };
}

export function woodHex(name) {
  const map = { 'Roble': '#b5895a', 'Nogal': '#5a3d28', 'Pino': '#d8b783', 'Cedro': '#9c6b4a', 'Caoba': '#6e3326', 'MDF': '#caa97f', 'Contrachapado': '#c9a878', 'Teca': '#a9763f' };
  return map[name] || '#8a5a32';
}
