import * as CANNON from "cannon-es";
import { CONFIG } from "./config.js";

// cannon-es の物理ワールドとマテリアル、テーブル(静的)を生成。
export function createPhysics() {
  const world = new CANNON.World({
    gravity: new CANNON.Vec3(0, CONFIG.physics.gravity, 0),
  });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true; // 落ち着いたブロックを眠らせて安定＆軽量化
  world.solver.iterations = CONFIG.physics.solverIterations;
  world.defaultContactMaterial.friction = 0.5;

  const groundMat = new CANNON.Material("ground");
  const blockMat = new CANNON.Material("block");
  world.addContactMaterial(
    new CANNON.ContactMaterial(groundMat, blockMat, {
      friction: 0.55,
      restitution: 0.28, // テーブルで少し跳ねる
    })
  );
  world.addContactMaterial(
    new CANNON.ContactMaterial(blockMat, blockMat, {
      friction: 0.42, // 低めにして倒れた時にグラグラ滑る
      restitution: 0.34, // ブロック同士でよく跳ねる
    })
  );

  // テーブル天板（静的ボディ）。ステージごとにサイズ変更する。
  let tableBody = null;
  function setTableSize(half) {
    const t = CONFIG.table;
    if (tableBody) world.removeBody(tableBody);
    tableBody = new CANNON.Body({
      mass: 0,
      material: groundMat,
      shape: new CANNON.Box(new CANNON.Vec3(half, t.thickness / 2, half)),
    });
    tableBody.position.set(0, t.topY - t.thickness / 2, 0);
    world.addBody(tableBody);
  }

  return { world, groundMat, blockMat, setTableSize };
}

// ブロック1個分の剛体を生成（サイズは spec ごとに可変）。
export function makeBlockBody(blockMat, spec) {
  const body = new CANNON.Body({
    mass: spec.w * spec.h * spec.d * CONFIG.block.density, // 体積比の質量
    material: blockMat,
    shape: new CANNON.Box(new CANNON.Vec3(spec.w / 2, spec.h / 2, spec.d / 2)),
    allowSleep: true,
  });
  body.sleepSpeedLimit = 0.15;
  body.sleepTimeLimit = 0.4;
  body.position.set(spec.x, spec.y, spec.z);
  body.quaternion.setFromEuler(0, spec.rotY || 0, 0);
  return body;
}
