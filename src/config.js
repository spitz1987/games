// ゲーム全体の調整用パラメータ。
// ★成功率(80% / 30% / 0.05%)は「設計目標」。本物の物理＋ランダム生成なので
//   正確な確率は保証できないが、各ステージの「崩れやすさ」をここと blocks.js で調整できる。
export const CONFIG = {
  lives: 3, // 共通ライフ。赤を潰す/落とすたび-1、0でステージ1へ戻る

  // テーブル（静的）。top が天板の上面 y。
  table: {
    topY: 0,
    thickness: 0.6,
  },
  // ステージが上がるほどテーブルを小さく（＝はみ出し増・難化）。ブロック数は一定。
  tableHalfByStage: [4.2, 3.2, 2.3],

  // ブロック（サイズは generator で1個ずつランダム決定。ここは共通設定）
  block: {
    gap: 0.05, // 積むときの隙間（初期めり込み防止）
    density: 1.0, // 質量 = 体積 × density
  },

  physics: {
    gravity: -12,
    solverIterations: 14,
    failDropY: -1.2, // 赤の中心がこれより下＝テーブルから落ちた（失敗）
    graceSeconds: 1.5, // 生成直後、安定するまでの猶予（操作・失敗判定オフ）
    settleSeconds: 1.4, // 最後の青を消した後、崩れないか見届ける時間
  },

  colors: {
    red: 0xff3b3b,
    blue: 0x3b7bff,
    tableTop: 0x6b5640,
    tableLeg: 0x4a3a2c,
    edge: 0xffffff,
  },
};
