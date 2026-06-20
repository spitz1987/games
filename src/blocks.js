import * as THREE from "three";
import { CONFIG } from "./config.js";

const TOP = CONFIG.table.topY;
const GAP = CONFIG.block.gap;

// 上に物を積める（上面が平ら）形状。柱の支え＝下の段に使う。
const FLAT = ["box", "triangle", "diamond", "pentagon", "hexagon", "cylinder", "star"];
// てっぺん専用（先がとがり、上には何も乗せない）。
const TOPPERS = ["cone", "pyramid"];
const ROUND = new Set(["cylinder", "cone"]); // 輪郭線を出すと汚いので省く形状

// 各形状を「1×1×1 の単位サイズ・中心原点」で作る。あとで w,h,d に拡縮する。
function unitGeometry(shape) {
  switch (shape) {
    case "triangle":
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 3);
    case "diamond":
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 4);
    case "pentagon":
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 5);
    case "hexagon":
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
    case "cylinder":
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 20);
    case "cone":
      return new THREE.CylinderGeometry(0.0001, 0.5, 1, 20);
    case "pyramid":
      return new THREE.CylinderGeometry(0.0001, 0.5, 1, 4);
    case "octahedron":
      return new THREE.OctahedronGeometry(0.6);
    case "star":
      return starGeometry();
    case "box":
    default:
      return new THREE.BoxGeometry(1, 1, 1);
  }
}

function starGeometry(points = 5, outer = 0.5, inner = 0.22) {
  const sh = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) sh.moveTo(x, y);
    else sh.lineTo(x, y);
  }
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); // 押し出し軸を縦(Y)に → 上から見ると星
  return geo;
}

// 形状を作り、バウンディングボックスが正確に w×h×d になるよう中心化＆拡縮。
function shapedGeometry(shape, w, h, d) {
  const geo = unitGeometry(shape);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const cx = (bb.max.x + bb.min.x) / 2;
  const cy = (bb.max.y + bb.min.y) / 2;
  const cz = (bb.max.z + bb.min.z) / 2;
  geo.translate(-cx, -cy, -cz); // 中心を原点へ
  const sx = w / (bb.max.x - bb.min.x);
  const sy = h / (bb.max.y - bb.min.y);
  const sz = d / (bb.max.z - bb.min.z);
  geo.scale(sx, sy, sz); // バウンディングボックス = w×h×d
  return geo;
}

// 半透明・多形状のブロックメッシュ。
export function makeBlockMesh(spec) {
  const color = spec.color === "red" ? CONFIG.colors.red : CONFIG.colors.blue;
  const geo = shapedGeometry(spec.shape, spec.w, spec.h, spec.d);
  const mat = new THREE.MeshStandardMaterial({
    color,
    transparent: true,
    opacity: 0.64,
    roughness: 0.2,
    metalness: 0.0,
    emissive: new THREE.Color(color).multiplyScalar(0.18),
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;

  if (!ROUND.has(spec.shape)) {
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({
        color: CONFIG.colors.edge,
        transparent: true,
        opacity: 0.5,
      })
    );
    mesh.add(edges); // 子なので raycast(非再帰)では拾われない
  }
  return mesh;
}

// ---- ステージ生成 ----
function rnd(a) {
  return (Math.random() * 2 - 1) * a;
}
function pick(arr) {
  return arr[(Math.random() * arr.length) | 0];
}

// 大きいブロックの「柱」を、テーブルに乗る位置(基部)に並べて山を作る。
// テーブルが小さいほど柱数が減り、ブロック総数を保つため柱が高くなる＝倒れやすい。
// ブロックは大きく、テーブルの縁からはみ出して積み上がる。
// 各段は真下に支えがあり開始時に崩れない。下の段は上面が平らな形、てっぺんだけ円錐・四角錐。
function buildPile(opt) {
  const s = [];
  const half = opt.half; // 現在のテーブル半径
  const cols = opt.cols;
  const total = opt.total; // 目標ブロック総数（全ステージほぼ一定）
  const redRatio = opt.redRatio;
  const topBias = opt.topBias ?? 0;
  const margin = opt.margin ?? 0.6; // 柱の中心をテーブル端からこれだけ内側に
  const lean = opt.lean ?? 0.1;

  const span = Math.max(0, half - margin); // 柱中心の最大半径（基部はテーブル上）
  const positions = [];
  for (let gx = 0; gx < cols; gx++) {
    for (let gz = 0; gz < cols; gz++) {
      const fx = cols > 1 ? gx / (cols - 1) - 0.5 : 0; // -0.5..0.5
      const fz = cols > 1 ? gz / (cols - 1) - 0.5 : 0;
      positions.push([fx * span * 2 + rnd(0.05), fz * span * 2 + rnd(0.05)]);
    }
  }
  const per = Math.max(1, Math.round(total / positions.length)); // 1柱あたりの段数

  for (const [bx, bz] of positions) {
    let cx = bx;
    let cz = bz;
    const rot = rnd(0.12); // 柱内で共通＝積んでも安定
    const n = Math.max(
      1,
      per + (Math.random() < 0.5 ? 0 : 1) - (Math.random() < 0.3 ? 1 : 0)
    );
    let surf = TOP;
    for (let l = 0; l < n; l++) {
      const isTop = l === n - 1;
      const shape = isTop && Math.random() < 0.45 ? pick(TOPPERS) : pick(FLAT);
      const bh = 1.3 + Math.random() * 0.7; // 大きい高さ
      const cy = surf + bh / 2 + GAP;
      const w = 1.5 + Math.random() * 0.5; // 大きい底面（テーブルからはみ出す）
      const d = 1.5 + Math.random() * 0.5;
      const isRed = Math.random() < redRatio + topBias * (l / Math.max(1, n - 1));
      s.push({
        shape,
        color: isRed ? "red" : "blue",
        x: cx,
        y: cy,
        z: cz,
        w,
        h: bh,
        d,
        rotY: rot,
      });
      surf += bh + GAP;
      cx += rnd(lean); // 次の段を少しずらす（自然な積み上げ）
      cz += rnd(lean);
    }
  }
  return s;
}

const HALF = CONFIG.tableHalfByStage;

// ステージ1：やさしい（大きいテーブル・低め・赤少なめ）
function buildStage1() {
  return buildPile({
    half: HALF[0],
    cols: 3,
    total: 18,
    redRatio: 0.3,
    margin: 0.8,
    lean: 0.1,
  });
}

// ステージ2：難しい（テーブル小・はみ出し増・赤多め）
function buildStage2() {
  return buildPile({
    half: HALF[1],
    cols: 3,
    total: 18,
    redRatio: 0.42,
    topBias: 0.15,
    margin: 0.45,
    lean: 0.1,
  });
}

// ステージ3：ほぼ不可能（テーブル極小・高い塔・はみ出し大・赤だらけ）
function buildStage3() {
  return buildPile({
    half: HALF[2],
    cols: 2,
    total: 18,
    redRatio: 0.5,
    topBias: 0.3,
    margin: 0.5,
    lean: 0.05,
  });
}

export function buildStage(n) {
  if (n === 1) return buildStage1();
  if (n === 2) return buildStage2();
  return buildStage3();
}
