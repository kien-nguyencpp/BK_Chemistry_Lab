/**
 * Bình tam giác (erlen) 3D cho trang chủ.
 * Dựng hình bằng LatheGeometry (không cần file model), kính dùng MeshPhysicalMaterial
 * với ánh sáng RoomEnvironment có sẵn trong three (không tải HDR từ mạng).
 * Tương tác lấy ý tưởng từ ModelViewer của React Bits: xuất hiện "rise", trôi nhẹ,
 * tự xoay, kéo để xoay/nghiêng có quán tính, nghiêng theo con trỏ, nhấp đúp để về góc ban đầu.
 */
/* eslint-disable react/no-unknown-property */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const V = (x, y) => new THREE.Vector2(x, y);
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* Mặt cắt thành bình (bán kính, chiều cao) – đáy bo tròn, thân côn, cổ thẳng, miệng loe */
const OUTER = [V(0, 0), V(0.92, 0), V(1.0, 0.04), V(1.04, 0.12), V(0.34, 1.62), V(0.3, 1.72), V(0.3, 2.32), V(0.36, 2.36), V(0.37, 2.42), V(0.31, 2.44)];
const T = 0.035; // độ dày thành kính
/* bán kính trong ở độ cao y (cho dung dịch) */
const innerR = (y) => (y <= 0.12 ? 1.0 - T : y <= 1.62 ? THREE.MathUtils.lerp(1.04, 0.34, (y - 0.12) / 1.5) - T * 1.6 : 0.3 - T);

function useThemeColors() {
  const read = () => {
    const cs = getComputedStyle(document.documentElement);
    const g = (n) => cs.getPropertyValue(n).trim() || '#888';
    return { a: g('--ctp-pink'), b: g('--ctp-mauve'), c: g('--ctp-sky'), dark: document.documentElement.dataset.theme === 'dark' };
  };
  const [c, setC] = useState(read);
  useEffect(() => {
    const mo = new MutationObserver(() => setC(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);
  return c;
}

/** Ánh sáng phòng dựng sẵn của three – không tải HDR từ mạng */
function addRoomLight({ gl, scene }) {
  const pm = new THREE.PMREMGenerator(gl);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
}

/* ---- Thông số vật lý (đơn vị cảnh, đã phóng đại cho dễ thấy) ---- */
const LEVEL = 0.8; // mực nước khi đứng yên (tính từ đáy)
const COM = 0.45; // độ cao khối tâm dung dịch – điểm dùng để tính gia tốc
const G = 6; // "trọng lực" – nhỏ để gia tốc của bình làm mặt nước nghiêng rõ
const K = 55; // độ cứng lò xo mặt thoáng -> tần số sóng sánh
const C = 4.2; // giảm chấn mặt thoáng
const MAX_TILT = 0.6; // rad – mặt thoáng nghiêng tối đa so với phương ngang
const BODY = { k: 48, c: 8.5 }; // lò xo nghiêng của bình (hơi nảy khi thả tay)
const SWIRL = { r: 0.1, w: 2.4, lean: 0.08 }; // lắc tròn như khi chuẩn độ
const H = 1 / 120; // bước mô phỏng cố định -> không giật khi khung hình dao động

const decay = (rate, dt) => 1 - Math.exp(-rate * dt);

/** Một bước mô phỏng: bình (lò xo) + mặt thoáng (con lắc tắt dần theo g − a) */
function step(m, P) {
  m.clock += H;
  m.idle += H;
  if (m.intro < 1) m.intro = m.reduce ? 1 : Math.min(1, m.intro + H / 1.4);

  // xoay quanh trục: kéo -> bám theo tay, thả -> quán tính
  if (m.reset !== null) {
    m.yaw += (m.reset - m.yaw) * decay(7, H);
    if (Math.abs(m.reset - m.yaw) < 0.001) m.reset = null;
    m.yawT = m.yaw;
  } else if (m.dragging) {
    const prev = m.yaw;
    m.yaw += (m.yawT - m.yaw) * decay(18, H);
    m.vel += ((m.yaw - prev) / H - m.vel) * decay(12, H);
  } else {
    m.yaw += m.vel * H;
    m.vel *= Math.exp(-4.5 * H);
    m.yawT = m.yaw;
  }
  const auto = !m.reduce && !m.dragging && m.idle > 1.5;
  m.spinSpeed += ((auto ? 0.3 : 0) - m.spinSpeed) * decay(2, H);
  m.yaw += m.spinSpeed * H;
  m.yawT += m.spinSpeed * H;
  m.swirl += ((auto ? 1 : 0) - m.swirl) * decay(1.5, H);
  m.tx += (m.gx - m.tx) * decay(5, H);
  m.ty += (m.gy - m.ty) * decay(5, H);

  // nghiêng bình: lò xo tắt dần về góc đích (kéo dọc = chúi trước/sau, kéo ngang = nghiêng theo hướng đẩy)
  if (!m.dragging) m.pitchT = 0;
  m.rollT *= Math.exp(-2.5 * H);
  m.pitchV += (BODY.k * (m.pitchT - m.pitch) - BODY.c * m.pitchV) * H;
  m.pitch += m.pitchV * H;
  m.rollV += (BODY.k * (m.rollT - m.roll) - BODY.c * m.rollV) * H;
  m.roll += m.rollV * H;

  // tư thế bình
  const ph = m.clock * SWIRL.w;
  const sw = m.swirl;
  const e = 1 - (1 - m.intro) ** 3;
  P.rx = 0.12 + m.tx + m.pitch + Math.sin(ph) * SWIRL.lean * sw;
  P.rz = -0.1 + m.ty + m.roll - Math.cos(ph) * SWIRL.lean * sw;
  P.fx = Math.cos(ph) * SWIRL.r * sw;
  P.fy = (1 - e) * -0.6 - 1.05;
  P.fz = Math.sin(ph) * SWIRL.r * sw;
  P.scale = 0.88 + 0.12 * e;

  // vị trí khối tâm dung dịch (tính giải tích, không qua con trỏ -> mượt)
  const sx = Math.sin(P.rz),
    cz = Math.cos(P.rz);
  const p = P.p.set(P.fx - COM * sx, P.fy + COM * cz * Math.cos(P.rx), P.fz + COM * cz * Math.sin(P.rx));
  if (!P.init) {
    P.p1.copy(p);
    P.p2.copy(p);
    P.init = true;
  }
  // gia tốc = sai phân bậc hai, lọc nhẹ
  P.tmp
    .copy(p)
    .addScaledVector(P.p1, -2)
    .add(P.p2)
    .divideScalar(H * H);
  P.acc.lerp(P.tmp, 0.12);
  P.p2.copy(P.p1);
  P.p1.copy(p);

  // hướng "trọng lực hiệu dụng" g − a, giới hạn mềm góc nghiêng
  const t = P.target.set(-P.acc.x, G - P.acc.y, -P.acc.z);
  if (t.y < 0.5) t.y = 0.5;
  const hz = Math.hypot(t.x, t.z);
  const ang = Math.atan2(hz, t.y);
  if (hz > 1e-6) {
    const lim = MAX_TILT * Math.tanh(ang / MAX_TILT);
    const k = (Math.tan(lim) * t.y) / hz;
    t.x *= k;
    t.z *= k;
  }
  t.normalize();
  if (m.reduce) t.set(0, 1, 0);

  // pháp tuyến mặt thoáng: lò xo tắt dần quanh hướng đích -> sóng sánh rồi lặng
  P.tmp.copy(P.n).sub(t).multiplyScalar(-K).addScaledVector(P.nv, -C);
  P.nv.addScaledVector(P.tmp, H);
  P.n.addScaledVector(P.nv, H).normalize();
}

function Flask({ colors, motionRef }) {
  const spin = useRef(null);
  const float = useRef(null);
  const tilt = useRef(null);
  const marker = useRef(null);
  const frontMat = useRef(null);
  const backMat = useRef(null);
  const bubbles = useRef([]);

  const glassGeo = useMemo(() => new THREE.LatheGeometry(OUTER, 96), []);
  // khối dung dịch chiếm cả lòng bình – phần trên mặt thoáng bị cắt bằng clipping plane
  const liquidGeo = useMemo(() => {
    const pts = [V(0, 0.03)];
    for (let i = 0; i <= 40; i++) {
      const y = 0.03 + (2.28 - 0.03) * (i / 40);
      pts.push(V(innerR(y), y));
    }
    pts.push(V(0, 2.28));
    return new THREE.LatheGeometry(pts, 80);
  }, []);
  const marks = useMemo(() => [0.45, 0.75, 1.05].map((y) => ({ y, r: innerR(y) + T * 1.7 })), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: 11 }, (_, i) => ({
        x: Math.cos(i * 2.4) * 0.5 * ((i % 3) / 3 + 0.3),
        z: Math.sin(i * 2.4) * 0.45 * ((i % 3) / 3 + 0.3),
        s: 0.022 + (i % 4) * 0.01,
        v: 0.14 + (i % 5) * 0.04,
        o: i / 11,
      })),
    [],
  );

  // trạng thái mô phỏng – tạo một lần, chỉ đọc/ghi trong vòng lặp khung hình
  const [P] = useState(() => ({
    plane: new THREE.Plane(new THREE.Vector3(0, -1, 0), 0),
    n: new THREE.Vector3(0, 1, 0), // pháp tuyến mặt thoáng (hướng lên)
    nv: new THREE.Vector3(), // "vận tốc" của pháp tuyến
    p: new THREE.Vector3(),
    p1: new THREE.Vector3(),
    p2: new THREE.Vector3(),
    acc: new THREE.Vector3(),
    tmp: new THREE.Vector3(),
    target: new THREE.Vector3(),
    wp: new THREE.Vector3(),
    ca: new THREE.Color(),
    cb: new THREE.Color(),
    init: false,
    rx: 0,
    rz: 0,
    fx: 0,
    fy: -1.65,
    fz: 0,
    scale: 0.88,
  }));
  const [planes] = useState(() => [P.plane]);

  useFrame((_, delta) => {
    const m = motionRef.current;
    // chạy mô phỏng theo bước cố định; tab ẩn lâu thì bỏ qua phần dư
    m.left = Math.min((m.left ?? 0) + delta, 0.1);
    while (m.left >= H) {
      step(m, P);
      m.left -= H;
    }

    float.current.position.set(P.fx, P.fy, P.fz);
    float.current.scale.setScalar(P.scale);
    tilt.current.rotation.set(P.rx, 0, P.rz);
    spin.current.rotation.y = m.yaw - 0.8 * (1 - m.intro) ** 3;

    // mặt phẳng cắt đi qua điểm mực nước trên trục bình, vuông góc với pháp tuyến mặt thoáng
    marker.current.getWorldPosition(P.wp);
    P.plane.setFromNormalAndCoplanarPoint(P.tmp.copy(P.n).negate(), P.wp);

    /* ---- màu chất chỉ thị đổi chậm ---- */
    const k = m.reduce ? 0 : (Math.sin(m.clock * 0.45) + 1) / 2;
    P.ca.set(colors.a).lerp(P.cb.set(colors.b), k);
    frontMat.current.color.copy(P.ca);
    backMat.current.color.copy(P.ca).lerp(P.cb.set('#ffffff'), colors.dark ? 0.2 : 0.4);

    /* ---- bọt khí: nổi lên, vỡ khi chạm mặt thoáng ---- */
    bubbles.current.forEach((b, i) => {
      if (!b) return;
      const sd = seeds[i];
      const t = (m.clock * sd.v + sd.o) % 1;
      b.position.set(sd.x * (1 - t * 0.5) + Math.sin(m.clock * 3 + i) * 0.015, 0.08 + t * (LEVEL + 0.1), sd.z * (1 - t * 0.5));
      b.updateWorldMatrix(true, false);
      b.getWorldPosition(P.wp);
      const under = P.plane.distanceToPoint(P.wp) > 0.03;
      b.scale.setScalar(m.reduce || !under ? 0 : sd.s * (0.6 + t * 0.6));
    });
  });

  return (
    <group ref={float}>
      <group ref={tilt}>
        <group ref={spin}>
          <object3D ref={marker} position={[0, LEVEL, 0]} />
          {/* mặt trong (nhìn qua mặt thoáng) – sáng hơn để đọc như mặt nước */}
          <mesh geometry={liquidGeo} renderOrder={1}>
            <meshBasicMaterial ref={backMat} side={THREE.BackSide} clippingPlanes={planes} transparent opacity={0.9} />
          </mesh>
          <mesh geometry={liquidGeo} renderOrder={2}>
            <meshPhysicalMaterial
              ref={frontMat}
              side={THREE.FrontSide}
              clippingPlanes={planes}
              roughness={0.12}
              clearcoat={0.8}
              clearcoatRoughness={0.1}
              envMapIntensity={0.9}
              transparent
              opacity={0.88}
            />
          </mesh>
          {seeds.map((_, i) => (
            <mesh key={i} ref={(el) => (bubbles.current[i] = el)} renderOrder={3}>
              <sphereGeometry args={[1, 12, 12]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.65} />
            </mesh>
          ))}
          {marks.map((mk) => (
            <mesh key={mk.y} position={[0, mk.y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[mk.r, 0.006, 6, 64, Math.PI * 0.55]} />
              <meshBasicMaterial color={colors.dark ? '#cdd6f4' : '#4c4f69'} transparent opacity={0.55} />
            </mesh>
          ))}
          <mesh geometry={glassGeo} renderOrder={4}>
            <meshPhysicalMaterial
              color={colors.dark ? '#ffffff' : '#c9cfe3'}
              roughness={0.04}
              metalness={0}
              transmission={1}
              thickness={0.12}
              ior={1.5}
              clearcoat={1}
              clearcoatRoughness={0.05}
              specularIntensity={1}
              envMapIntensity={1.4}
              transparent
              opacity={colors.dark ? 0.35 : 0.5}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export default function Erlen3D({ className = '' }) {
  const colors = useThemeColors();
  const wrap = useRef(null);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const motionRef = useRef({
    yaw: -0.5,
    yawT: -0.5,
    vel: 0,
    spinSpeed: 0,
    idle: 0,
    clock: 0,
    intro: 0,
    dragging: false,
    reset: null,
    tx: 0,
    ty: 0,
    gx: 0,
    gy: 0,
    pitch: 0,
    pitchV: 0,
    pitchT: 0,
    roll: 0,
    rollV: 0,
    rollT: 0,
    swirl: 0,
    reduce: calm(),
  });

  useEffect(() => {
    const io = new IntersectionObserver(([en]) => setVisible(en.isIntersecting));
    io.observe(wrap.current);
    return () => io.disconnect();
  }, []);

  const ptr = useRef(null);
  const m = motionRef.current;
  // con trỏ chỉ đặt "đích"; chuyển động thật do mô phỏng trong useFrame quyết định
  const handlers = {
    onPointerDown: (e) => {
      ptr.current = { x: e.clientX, y: e.clientY };
      m.dragging = true;
      m.reset = null;
      m.yawT = m.yaw;
      m.idle = 0;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      m.gx = (((e.clientY - r.top) / r.height) * 2 - 1) * 0.08;
      m.gy = (((e.clientX - r.left) / r.width) * 2 - 1) * 0.12;
      if (!ptr.current) return;
      const dx = e.clientX - ptr.current.x;
      const dy = e.clientY - ptr.current.y;
      m.yawT += dx * 0.0075;
      m.pitchT = THREE.MathUtils.clamp(m.pitchT + dy * 0.005, -0.5, 0.5);
      m.rollT = THREE.MathUtils.clamp(m.rollT - dx * 0.0035, -0.3, 0.3);
      m.idle = 0;
      ptr.current = { x: e.clientX, y: e.clientY };
    },
    onPointerUp: () => {
      ptr.current = null;
      m.dragging = false;
    },
    onPointerCancel: () => {
      ptr.current = null;
      m.dragging = false;
    },
    onPointerLeave: () => {
      m.gx = 0;
      m.gy = 0;
    },
    onDoubleClick: () => {
      m.reset = -0.5 + Math.round((m.yaw + 0.5) / (Math.PI * 2)) * Math.PI * 2;
      m.vel = 0;
    },
  };

  return (
    <div ref={wrap} className={`erlen3d ${ready ? 'is-ready' : ''} ${className}`} {...handlers} title="Kéo để xoay và nghiêng bình · nhấp đúp để về góc cũ">
      <Canvas
        frameloop={visible ? 'always' : 'never'}
        dpr={[1, 1.75]}
        camera={{ fov: 30, position: [0, 1.95, 7.7] }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
        onCreated={(st) => {
          addRoomLight(st);
          st.gl.localClippingEnabled = true;
          st.camera.lookAt(0, 0.05, 0);
          setReady(true);
        }}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 5, 4]} intensity={1.1} />
        <directionalLight position={[-4, 2, -3]} intensity={0.5} color={colors.c} />
        <Flask colors={colors} motionRef={motionRef} />
      </Canvas>
    </div>
  );
}
