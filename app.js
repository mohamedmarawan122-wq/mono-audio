import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ---------- procedural textures ---------- */
function canvasTex(size, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); draw(x, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4; return t;
}
const brushedTex = canvasTex(512, (x, s) => {
  x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 5200; i++) {
    const y = Math.random() * s, w = 20 + Math.random() * 200, h = Math.random() * 1.6;
    const v = 110 + Math.random() * 90;
    x.fillStyle = `rgba(${v},${v},${v},${0.10 + Math.random() * 0.22})`;
    x.fillRect(Math.random() * s, y, w, h);
  }
}, [3, 1]);
const leatherTex = canvasTex(512, (x, s) => {
  x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) {
    const r = 1 + Math.random() * 4, v = 60 + Math.random() * 150;
    x.beginPath(); x.arc(Math.random() * s, Math.random() * s, r, 0, 7);
    x.fillStyle = `rgba(${v},${v},${v},.25)`; x.fill();
  }
}, [4, 4]);

/* ---------- scene ---------- */
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x050506, 46, 120);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 300);
camera.position.set(0, 3.4, 46);
camera.lookAt(0, 0.2, 0);

/* lights: one studio setup */
const key = new THREE.DirectionalLight(0xfff1dd, 3.4);
key.position.set(14, 20, 16); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -26; key.shadow.camera.right = 26;
key.shadow.camera.top = 26; key.shadow.camera.bottom = -26;
key.shadow.camera.near = 1; key.shadow.camera.far = 90;
key.shadow.radius = 16; key.shadow.bias = -0.0006;
scene.add(key);
const fill = new THREE.DirectionalLight(0x9fb2ff, 0.55); fill.position.set(-16, 6, 12); fill.castShadow = false; scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 2.6); rim.position.set(-8, 10, -18); scene.add(rim);
scene.add(new THREE.HemisphereLight(0x2b2d36, 0x09090a, 0.55));

/* floor shadow catcher */
const floor = new THREE.Mesh(new THREE.CircleGeometry(70, 96), new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.12 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -11.2; floor.receiveShadow = true; scene.add(floor);

/* contact shadow catcher sitting just above the floor */
const contact = new THREE.Mesh(new THREE.CircleGeometry(26, 72), new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.55 }));
contact.rotation.x = -Math.PI / 2; contact.position.y = -11.19; contact.receiveShadow = true; scene.add(contact);

const aoTex = canvasTex(256, (x, s) => {
  const g = x.createRadialGradient(s/2, s/2, 0, s/2, s/2, s/2);
  g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.45, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, s, s);
});
const aoBlob = new THREE.Mesh(new THREE.PlaneGeometry(34, 20),
  new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, opacity: 0.85 }));
aoBlob.rotation.x = -Math.PI / 2; aoBlob.position.set(0, -11.18, 0.5); scene.add(aoBlob);

/* ---------- materials ---------- */
const matte = new THREE.MeshPhysicalMaterial({ color: 0x131316, roughness: 0.74, metalness: 0.02, clearcoat: 0.18, clearcoatRoughness: 0.7 });
const metal = new THREE.MeshStandardMaterial({ color: 0xc3c6ca, metalness: 1.0, roughness: 0.34, roughnessMap: brushedTex, envMapIntensity: 1.15 });
const leather = new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: 0.64, metalness: 0.0, bumpMap: leatherTex, bumpScale: 0.9 });
const accent = new THREE.MeshStandardMaterial({ color: 0xE8A33D, metalness: 0.65, roughness: 0.3, envMapIntensity: 1.2 });

/* ---------- headphone ---------- */
const phones = new THREE.Group(); scene.add(phones);
const R = 9.4;

// tube swept along a semicircle with a varying radius (tapers toward the ends)
function taperedArc(radius, rTop, rEnd, arc, segs = 180, radial = 30) {
  const pos = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, a = t * arc;
    const cx = Math.cos(a) * radius, cy = Math.sin(a) * radius;
    const k = Math.pow(Math.max(0, Math.sin(a)), 0.62);
    const r = rEnd + (rTop - rEnd) * k;
    const ux = Math.cos(a), uy = Math.sin(a);
    for (let j = 0; j <= radial; j++) {
      const th = (j / radial) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
      pos.push(cx + ux * r * c, cy + uy * r * c, r * sn);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) {
    const a0 = i * (radial + 1) + j, b0 = a0 + radial + 1;
    idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// speaker mesh texture for the recessed driver
const meshTex = canvasTex(512, (x, s) => {
  x.fillStyle = '#101012'; x.fillRect(0, 0, s, s);
  x.strokeStyle = 'rgba(150,150,160,0.30)'; x.lineWidth = 1.2;
  for (let i = 0; i <= s; i += 8) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, s); x.stroke();
    x.beginPath(); x.moveTo(0, i); x.lineTo(s, i); x.stroke();
  }
}, [3, 3]);
const driverMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.85, metalness: 0.15, map: meshTex, bumpMap: meshTex, bumpScale: 0.4 });
const stitchMat = new THREE.MeshStandardMaterial({ color: 0x6b5a44, roughness: 0.8 });

/* band: tapers from 0.98 at the crown to 0.58 at the yoke ends */
const band = new THREE.Mesh(taperedArc(R, 0.98, 0.58, Math.PI), matte);
band.castShadow = true; phones.add(band);

/* brushed metal edge running along the outside of the band */
const bandEdgeGeo = taperedArc(R + 0.02, 1.02, 0.62, Math.PI * 0.995);
bandEdgeGeo.scale(1, 1, 0.34);
const bandEdge = new THREE.Mesh(bandEdgeGeo, metal); phones.add(bandEdge);

/* leather inner lining, thinner than the shell so the metal edge reads */
const bandFill = new THREE.Mesh(taperedArc(R - 0.95, 0.62, 0.42, Math.PI * 0.98), leather);
bandFill.castShadow = true; phones.add(bandFill);
const bandInner = new THREE.Mesh(taperedArc(R - 0.52, 0.52, 0.34, Math.PI * 0.96), leather);
bandInner.castShadow = true; phones.add(bandInner);

/* stitched leather cushion sitting on the crown */
const topPad = new THREE.Mesh(new THREE.TorusGeometry(R - 0.34, 1.05, 28, 96, Math.PI * 0.62), leather);
topPad.rotation.z = (Math.PI - Math.PI * 0.62) / 2;
topPad.scale.set(1, 1, 1.08);
topPad.castShadow = true; phones.add(topPad);
const topPadSeam = new THREE.Mesh(new THREE.TorusGeometry(R - 0.34, 0.075, 8, 96, Math.PI * 0.62), stitchMat);
topPadSeam.rotation.z = (Math.PI - Math.PI * 0.62) / 2;
topPadSeam.scale.set(1, 1, 1.62);
phones.add(topPadSeam);

/* stitching along the inner band */
const stitchGeo = new THREE.BoxGeometry(0.09, 0.09, 0.26);
for (let i = 1; i < 44; i++) {
  const a = (i / 44) * Math.PI;
  const st = new THREE.Mesh(stitchGeo, stitchMat);
  const rad = R - 0.52 - 0.30;
  st.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0.34);
  st.rotation.z = a - Math.PI / 2; phones.add(st);
}

/* metal end caps where the band meets the yokes */
for (const side of [1, -1]) {
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.58, 1.2, 32), metal);
  cap.position.set(side * (R - 0.02), 0.05, 0); cap.castShadow = true; phones.add(cap);
}

function buildCup(side) {
  const g = new THREE.Group();

  /* cup shell */
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.35, 2.5, 72), matte);
  shell.rotation.z = Math.PI / 2; shell.castShadow = true; g.add(shell);
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(3.78, 3.92, 0.36, 72), matte);
  outer.rotation.z = Math.PI / 2; outer.position.x = side * 1.32; outer.castShadow = true; g.add(outer);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.44, 0.10, 16, 72), accent);
  ring.rotation.y = Math.PI / 2; ring.position.x = side * 1.52; g.add(ring);
  const capDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.16, 48), metal);
  capDisc.rotation.z = Math.PI / 2; capDisc.position.x = side * 1.56; g.add(capDisc);

  /* cushion: a real torus with a seam, not a flat disc */
  const cushion = new THREE.Mesh(new THREE.TorusGeometry(2.78, 1.32, 30, 80), leather);
  cushion.rotation.y = Math.PI / 2;
  cushion.position.x = -side * 1.62;
  cushion.scale.set(1, 1, 1.0);
  cushion.castShadow = true; g.add(cushion);
  const seam = new THREE.Mesh(new THREE.TorusGeometry(2.78, 0.055, 8, 80), stitchMat);
  seam.rotation.y = Math.PI / 2; seam.position.x = -side * 2.82; g.add(seam);
  const seamInner = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.05, 8, 64), stitchMat);
  seamInner.rotation.y = Math.PI / 2; seamInner.position.x = -side * 2.62; g.add(seamInner);

  /* gold accent on the pad face too, so both cups carry it */
  const padGold = new THREE.Mesh(new THREE.TorusGeometry(3.98, 0.055, 10, 80), accent);
  padGold.rotation.y = Math.PI / 2; padGold.position.x = -side * 2.06; g.add(padGold);

  /* recessed driver behind the cushion opening */
  const driver = new THREE.Mesh(new THREE.CircleGeometry(2.62, 64), driverMat);
  driver.rotation.y = side * Math.PI / 2; driver.position.x = -side * 0.95; g.add(driver);
  const driverRim = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.11, 12, 64), matte);
  driverRim.rotation.y = Math.PI / 2; driverRim.position.x = -side * 0.95; g.add(driverRim);

  /* yoke: two prongs, a crossbar, a hinge pin and a neck into the band */
  const prongGeo = new THREE.BoxGeometry(0.52, 3.3, 0.5);
  for (const zSide of [1, -1]) {
    const prong = new THREE.Mesh(prongGeo, metal);
    prong.position.set(side * 0.15, 4.0, zSide * 2.55);
    prong.castShadow = true; g.add(prong);
    const fillet = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), metal);
    fillet.position.set(side * 0.15, 2.45, zSide * 2.55); g.add(fillet);
  }
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 5.6), metal);
  cross.position.set(side * 0.15, 5.5, 0); cross.castShadow = true; g.add(cross);
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 5.55, 28), metal);
  hinge.rotation.x = Math.PI / 2; hinge.position.set(side * 0.15, 5.5, 0); g.add(hinge);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 1.1, 24), metal);
  neck.position.set(side * 0.1, 6.25, 0); g.add(neck);
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 5.8, 16), accent);
  bolt.rotation.x = Math.PI / 2; bolt.position.set(side * 0.15, 5.5, 0); g.add(bolt);

  return g;
}
for (const side of [1, -1]) {
  const cup = buildCup(side);
  cup.position.set(side * (R - 0.4), -5.6, 0);
  phones.add(cup);
}
phones.rotation.x = -0.06;

/* ---------- interaction ---------- */
let drag = false, px = 0, vel = 0.0, spin = 0;
const el = renderer.domElement;
el.addEventListener('pointerdown', e => { drag = true; px = e.clientX; });
addEventListener('pointerup', () => drag = false);
addEventListener('pointermove', e => {
  if (!drag) return;
  const d = (e.clientX - px) / innerWidth; px = e.clientX;
  phones.rotation.y += d * 4.2; vel = d * 4.2;
});

/* ---------- cart ---------- */
const ACCENT = { 'اسود': 0x1b1714, 'رمادي': 0x4a4a4d };
let colorName = 'اسود', qty = 1, cart = [];
try { cart = JSON.parse(localStorage.getItem('mono_cart') || '[]'); } catch (e) { cart = []; }
const money = n => n.toLocaleString('ar-EG');
const PRICE = 4900;

function saveCart() { localStorage.setItem('mono_cart', JSON.stringify(cart)); paintCount(); }
function paintCount() {
  document.getElementById('cartCount').textContent = cart.reduce((a, i) => a + i.qty, 0);
}
document.querySelectorAll('#colors .opt').forEach(o => {
  o.addEventListener('click', () => {
    document.querySelectorAll('#colors .opt').forEach(x => x.setAttribute('aria-pressed', 'false'));
    o.setAttribute('aria-pressed', 'true'); colorName = o.dataset.c;
    leather.color.setHex(ACCENT[colorName]);
  });
});
document.getElementById('plus').onclick = () => { qty = Math.min(9, qty + 1); document.getElementById('q').textContent = qty; };
document.getElementById('minus').onclick = () => { qty = Math.max(1, qty - 1); document.getElementById('q').textContent = qty; };
document.getElementById('add').onclick = () => {
  const line = cart.find(i => i.color === colorName);
  if (line) line.qty += qty; else cart.push({ id: 'mono-one', name: 'MONO ONE', color: colorName, qty });
  saveCart(); openSheet('cart');
};

/* ---------- sheet views ---------- */
const sheet = document.getElementById('sheet'), panel = document.getElementById('panel');
function closeSheet() { sheet.classList.remove('on'); panel.innerHTML = ''; }
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
document.getElementById('openCart').onclick = () => openSheet('cart');

function openSheet(view) {
  sheet.classList.add('on');
  if (view === 'cart') return viewCart();
  if (view === 'checkout') return viewCheckout();
}
function viewCart() {
  if (!cart.length) {
    panel.innerHTML = `<h3>السلة</h3><p style="color:#9A9691;font-size:13.5px">السلة فاضية.</p>
      <button class="ghost" onclick="window.__close()">اقفل</button>`;
    return;
  }
  const total = cart.reduce((a, i) => a + i.qty * PRICE, 0);
  panel.innerHTML = `<h3>السلة</h3>` + cart.map((i, n) => `
    <div class="row">
      <div class="nm">${i.name}<div class="sm">${i.color} — ${i.qty} قطعة</div></div>
      <div style="font-weight:900">${money(i.qty * PRICE)}</div>
      <button class="ghost" style="width:auto;margin:0;padding:8px 12px" data-rm="${n}">شيل</button>
    </div>`).join('') + `
    <div class="row" style="border:0;padding-top:16px"><div class="nm">الإجمالي</div><div class="price">${money(total)} <small>جنيه</small></div></div>
    <button class="cta" id="toCheckout">كمّل الطلب</button>
    <button class="ghost" onclick="window.__close()">اقفل</button>`;
  panel.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { cart.splice(+b.dataset.rm, 1); saveCart(); viewCart(); });
  document.getElementById('toCheckout').onclick = () => openSheet('checkout');
}
function viewCheckout() {
  const total = cart.reduce((a, i) => a + i.qty * PRICE, 0);
  panel.innerHTML = `<h3>بيانات التوصيل</h3>
    <div class="field"><label>الاسم</label><input id="f_name" placeholder="اسمك بالكامل" autocomplete="name"></div>
    <div class="field"><label>الموبايل</label><input id="f_phone" inputmode="numeric" placeholder="01xxxxxxxxx" autocomplete="tel"></div>
    <div class="field"><label>المحافظة</label><input id="f_city" placeholder="القاهرة" autocomplete="address-level1"></div>
    <div class="field"><label>العنوان</label><textarea id="f_addr" rows="2" placeholder="الشارع، رقم العمارة، الدور"></textarea></div>
    <div class="row" style="border:0"><div class="nm">الإجمالي</div><div class="price">${money(total)} <small>جنيه</small></div></div>
    <button class="cta" id="place">أكد الطلب</button>
    <button class="ghost" onclick="window.__close()">اقفل</button>
    <div id="err" style="color:#e2603c;font-size:12.5px;margin-top:8px;min-height:16px"></div>`;
  document.getElementById('place').onclick = () => {
    const name = f_name.value.trim(), phone = f_phone.value.trim().replace(/\s/g, ''), city = f_city.value.trim(), addr = f_addr.value.trim();
    const err = document.getElementById('err');
    if (name.length < 3) return err.textContent = 'اكتب الاسم.';
    if (!/^01[0-9]{9}$/.test(phone)) return err.textContent = 'رقم الموبايل لازم ١١ رقم ويبدأ بـ 01.';
    if (!city) return err.textContent = 'اكتب المحافظة.';
    if (addr.length < 6) return err.textContent = 'اكتب العنوان بالتفصيل.';
    const ord = 'MONO-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    const lines = cart.reduce((a, i) => a + i.qty, 0);
    const totalNow = total;
    cart = []; saveCart();
    panel.innerHTML = `<div class="ok">
      <div class="tick">✓</div>
      <h4>تم تأكيد الطلب</h4>
      <p>${name}، طلبك (${lines} قطعة) اتحفظ وهيتواصل معاك للتأكيد على ${phone}.<br>التوصيل ٢-٤ ايام عمل.</p>
      <span class="ord">${ord}</span>
      <button class="cta" onclick="window.__close()">تمام</button></div>`;
  };
}
window.__close = closeSheet;

/* ---------- loop ---------- */
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const d = 46 * Math.max(1, 0.92 / (w / h));
  camera.position.set(0, 3.4, d); camera.lookAt(0, 0.2, 0);
}
addEventListener('resize', resize); resize();

let last = performance.now(), t0 = 0;
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t0 += dt;
  if (!drag) { phones.rotation.y += dt * 0.22; vel *= 0.94; }
  phones.rotation.y += vel * 0.0;
  phones.position.y = Math.sin(t0 * 0.7) * 0.35;
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
paintCount();
window.__ready = true;
