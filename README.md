# ブロッククラッシュ 3D

テーブルに積まれた半透明ブロックの山から、**青をタップして潰し**、**赤を落とさない/潰さない**ように全部消すと
クリアの 3D 物理パズル（スマホ・タッチ対応）。ステージが上がるほどテーブルが小さくなり難しくなります。

- 技術: [Three.js](https://threejs.org/)（描画）+ [cannon-es](https://github.com/pmndrs/cannon-es)（物理）。**ビルド不要**（CDN + import map）。
- 操作: タップで潰す / ドラッグで視点回転 / ピンチ・ホイールでズーム。

## ローカルで遊ぶ

静的サーバで配信して開くだけ:

```bash
python3 -m http.server 8000
# ブラウザで http://localhost:8000 を開く
```

旧ブロック崩しは `http://localhost:8000/breakout/` にあります。

## GitHub Pages へ自動デプロイ

`main` ブランチへ push すると `.github/workflows/deploy.yml` が走り、自動で GitHub Pages に公開されます。

初回のみ GitHub 側で設定が必要です:

1. リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** に設定。
2. `main` へ push（または Actions タブから手動実行）。
3. 公開 URL: `https://<ユーザー名>.github.io/<リポジトリ名>/`

## 構成

```
index.html          エントリ（HUD・チュートリアル・import map）
styles.css
src/                config / scene / physics / blocks / input / game / main
breakout/           旧ブロック崩し（おまけ）
.github/workflows/  GitHub Pages デプロイ
```
