// ゲーム全体の調整用パラメータ。数値を変えると挙動・見た目が変わる。
export const CONFIG = {
  // プレイ領域（XY平面）。衝突判定の基準となる境界。
  field: {
    halfWidth: 11, // 左右の壁は x = ±halfWidth の内側
    top: 13, //        上の壁の y 座標
    bottom: -15, //    これより下にボールが落ちるとミス
    depth: 1, //       見た目の奥行き（z 厚み）
  },

  // パドル（プレイヤーが操作するバー）
  paddle: {
    width: 4,
    height: 0.8,
    depth: 1.4,
    y: -12, //         パドルの固定 y 座標
    speed: 36, //      キーボード移動速度（units/秒）
    color: 0x44aaff,
    maxBounceAngle: Math.PI / 3, // 端で当てたときの最大反射角（60°）
  },

  // ボール
  ball: {
    radius: 0.5,
    speed: 18, //      初速（units/秒）
    maxSpeed: 30, //   速度上限
    speedup: 0.4, //   パドルに当たるごとに加速する量
    color: 0xffdd44,
  },

  // ブロック群（グリッド配置）
  blocks: {
    rows: 5,
    cols: 9,
    width: 2.0,
    height: 0.8,
    depth: 1.0,
    gap: 0.2, //       ブロック間の隙間
    topY: 11, //       最上段の中心 y
    score: 10, //      1個あたりの得点
    // 行ごとの色（上から下へ）
    rowColors: [0xff4d4d, 0xff944d, 0xffe24d, 0x4dff7a, 0x4d9bff],
  },

  // 残機
  lives: 3,
};
