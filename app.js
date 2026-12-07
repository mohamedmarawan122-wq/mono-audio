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
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 300);
camera.position.set(0, 3.4, 46);
camera.lookAt(0, 1.9, 0);

/* lights: one studio setup */
const key = new THREE.DirectionalLight(0xfff1dd, 3.4);
key.position.set(14, 20, 16); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -26; key.shadow.camera.right = 26;
key.shadow.camera.top = 26; key.shadow.camera.bottom = -26;
key.shadow.camera.near = 1; key.shadow.camera.far = 90;
key.shadow.radius = 6; key.shadow.bias = -0.0006;
scene.add(key);
const fill = new THREE.DirectionalLight(0x9fb2ff, 0.55); fill.position.set(-16, 6, 12); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 2.6); rim.position.set(-8, 10, -18); scene.add(rim);
scene.add(new THREE.HemisphereLight(0x2b2d36, 0x09090a, 0.55));

/* floor shadow catcher */
const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.34 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -8.2; floor.receiveShadow = true; scene.add(floor);

/* ---------- materials ---------- */
const matte = new THREE.MeshPhysicalMaterial({ color: 0x131316, roughness: 0.74, metalness: 0.02, clearcoat: 0.18, clearcoatRoughness: 0.7 });
const metal = new THREE.MeshStandardMaterial({ color: 0xc3c6ca, metalness: 1.0, roughness: 0.34, roughnessMap: brushedTex, envMapIntensity: 1.15 });
const leather = new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: 0.64, metalness: 0.0, bumpMap: leatherTex, bumpScale: 0.9 });
const accent = new THREE.MeshStandardMaterial({ color: 0xE8A33D, metalness: 0.65, roughness: 0.3, envMapIntensity: 1.2 });

/* ---------- headphone ---------- */
const phones = new THREE.Group(); scene.add(phones);
const R = 9.4;

const band = new THREE.Mesh(new THREE.TorusGeometry(R, 0.82, 28, 120, Math.PI), matte);
band.castShadow = true; phones.add(band);
const bandInner = new THREE.Mesh(new THREE.TorusGeometry(R - 0.34, 0.30, 20, 120, Math.PI), leather);
bandInner.castShadow = true; phones.add(bandInner);
const bandEdge = new THREE.Mesh(new THREE.TorusGeometry(R, 0.86, 12, 120, Math.PI * 0.99), metal);
bandEdge.scale.set(1.002, 1.002, 0.42); phones.add(bandEdge);

// stitching along the inner band
const stitchGeo = new THREE.BoxGeometry(0.10, 0.10, 0.30);
const stitchMat = new THREE.MeshStandardMaterial({ color: 0x6b5a44, roughness: 0.8 });
for (let i = 1; i < 46; i++) {
  const a = (i / 46) * Math.PI;
  const s = new THREE.Mesh(stitchGeo, stitchMat);
  s.position.set(Math.cos(a) * (R - 0.62), Math.sin(a) * (R - 0.62), 0.30);
  s.rotation.z = a - Math.PI / 2; phones.add(s);
}

function buildCup(side) {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.35, 2.5, 72), matte);
  shell.rotation.z = Math.PI / 2; shell.castShadow = true; g.add(shell);
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(3.75, 3.9, 0.34, 72), matte);
  outer.rotation.z = Math.PI / 2; outer.position.x = side * 1.32; outer.castShadow = true; g.add(outer);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.42, 0.10, 16, 72), accent);
  ring.rotation.y = Math.PI / 2; ring.position.x = side * 1.51; g.add(ring);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.16, 48), metal);
  cap.rotation.z = Math.PI / 2; cap.position.x = side * 1.55; g.add(cap);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.95, 3.72, 1.6, 64), leather);
  pad.rotation.z = Math.PI / 2; pad.position.x = -side * 1.9; pad.castShadow = true; g.add(pad);
  const padRing = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.16, 12, 64), leather);
  padRing.rotation.y = Math.PI / 2; padRing.position.x = -side * 2.65; g.add(padRing);
  const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 3.1, 24), metal);
  yoke.position.set(side * 0.2, 3.5, 0); yoke.castShadow = true; g.add(yoke);
  const hinge = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 20), metal);
  hinge.position.set(side * 0.2, 5.0, 0); g.add(hinge);
  return g;
}
for (const side of [1, -1]) {
  const cup = buildCup(side);
  cup.position.set(side * (R - 0.4), -3.0, 0);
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
  camera.position.set(0, 3.4, d); camera.lookAt(0, 1.9, 0);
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
