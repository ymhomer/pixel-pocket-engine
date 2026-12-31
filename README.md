# Pixel Pocket Engine v0.2.0
**GBC-inspired 2D pixel graphics engine for reusable browser games and AI coding agents.**

![Original indexed-pixel asset atlas](Asset-Atlas.png)

## Quick start (English)

- Open `Pixel-Pocket-Lab.html` locally to inspect layers, paint tile maps, edit indexed sprites and palettes, and export project JSON or PNG.
- Open `Pocket-Worlds-Game.html` for a playable, standalone demo using the same engine.
- Integrate `src/engine.js` and your project JSON in a browser game. See the API and schema below.
- For coding agents: read [AGENTS.md](AGENTS.md) and [SCENE-SPEC.md](SCENE-SPEC.md) before creating new scenes or assets.
- Run `node --test test/engine.test.js` and `node build.mjs` with Node.js 18+; no npm dependencies required.

The engine uses an indexed 8×8 tile grid, 160×144 logical viewport, independent layer buffers, sprite animation, collision, and a camera. It includes 41 original assets, 11 palette banks, and two sample worlds. This is a GBC-inspired web rendering prototype, not a Game Boy emulator or a full game-development framework.

## 中文說明


這不是個別網頁遊戲的畫圖腳本，而是一套共用的渲染核心、資料規格、圖塊和角色資產、驗證器，以及用來檢查圖層與編輯素材的工具。所有示範場景使用完全同一個 Engine。

## 開啟
- `Pixel-Pocket-Lab.html`：完整單檔版，直接在瀏覽器開啟，不需伺服器。
- `lab.html`：原始碼分檔的 Scene Lab（圖層/素材/像素/調色盤編輯）。
- `game.html`：獨立遊戲範例，同一套 renderer，不包含編輯器。
- 修改 scene 後按 EXPORT JSON；匯入檔案會驗證，沒有執行任意 JavaScript。
- `examples/project.json` 是可編輯的資料原版；`examples/project.js` 是 browser file:// 包裝版。改 JSON 後用 `node build.mjs` 更新包裝與單檔版本。

## 架構
```
AI / Game Logic
     | declarative JSON + stable API
Project data (palette banks; indexed sprites; animations; scene layers)
     | PixelPocket.validate(project)
PixelPocket.Engine
     | cache render assets / camera / collision / timing
Tile Maps + Entities + Foreground + Screen-space HUD
     | isolated per-layer transparent buffers
Canvas compositor (native 160 × 144)
     | nearest-neighbor integer CSS scaling
Browser (DOM buttons, keyboard, touch)
```

### 核心特徵
- 8×8 tile、每個資產選一個四色調色盤；背景像素四色 0–3，sprite 只有 '.' 透明加 1–3 三個可見色。
- 8×8 至 64×64 sprite 由多圖塊的方式呈現，不等於真實 GBC 的單 OAM sprite。
- Native 160×144 Canvas，預設 1–6x CSS 整數倍放大；無漸層/模糊或向量縮放的遊戲畫面。DPR 非整數時不能保證物理像素完美對齊。
- 41 個原創資產、11 組可編輯顏色（全 project 共用，不模擬硬體 palette bank 上限）、3 組動畫、2 個 24×20 tile 場景。
- 每個圖層都有獨立透明 buffer；可隱藏/solo；獨立世界與 HUD coordinate；實際 layer compositing。
- 地圖/角色畫格/動畫/tile collision/camera/pixel editing/project round trip；控制邏輯和視覺分離。
- 這是 v0.2 原型，不是 Game Boy ROM 模擬器、物理引擎或完整 RPG 製作器。不包含音樂、多人、腳本語言、存檔、AI 尋路、商用資產。若要做更大遊戲，應增加美術圖庫、方向動畫、地圖編輯歷史和效能驗收。

## 嵌入自己的遊戲
```html
<canvas id="view" style="image-rendering:pixelated"></canvas>
<script src="src/engine.js"></script>
<script src="examples/project.js"></script>
<script>
const engine=new PixelPocket.Engine(document.querySelector('#view'), PocketProject);
engine.selectScene('village');
engine.render(0);
engine.move('player',8,0);
engine.start(); // optional real-time animation
</script>
```

`Engine(canvas, data, {width,height})`：可配置 viewport，預設160×144。範例用 project.js 避免 file:// fetch 限制；網站部署時可載入 JSON 再傳入 Engine。
 
## 公開 API
| API | 功能 |
|---|---|
| validate(project) | 驗證資料，錯誤則 throw |
| loadProject(project, sceneId?) | 複製且驗證後載入 |
| selectScene(id) | 切換場景 |
| render(timeMs?) | 將每個獨立 buffer 合成，指定時間可重現影格 |
| asset(id) | 取得未縮放的原生 indexed asset canvas |
| layerCanvas(id) | 查看 layer buffer，包括隱藏層 |
| setVisible(id, bool) | 控制合成的可見性，不改物理碰撞 |
| setTile(layer,x,y,artId/null) | 格子座標編輯 Tile Map |
| setPixel(art,x,y,index) | 修改資產像素並失效快取 |
| setPalette(id,colors) | 修改四色調色盤 |
| setArtPalette(art,palette) | 指定 asset palette bank |
| entity(id) | 取得 entity 的資料物件；引擎使用 integer x/y |
| move(id,dx,dy) | 整數像素移動並檢查 tile/entity collision |
| setCamera(x,y) | clamp 至場景邊界 |
| start(callback?) / stop() | RAF loop；callback(dt,engine)，dt ≤50ms |
| fit(container,maxScale?) | 依容器寬度採整數 CSS 放大 |
| exportProject() / exportPNG() | JSON/string 或 native PNG data URL |

## 測試
`node --test test/engine.test.js`（Node 18+）無 npm 依賴。Browser Lab 也可手動測試套用調色、圖層、tile 實時畫圖、編輯像素、切換場景。生成原始素材可選用 Python + Pillow 執行 examples/build_assets.py；一般使用不需要 Python。

參考 GBC 原生圖形：RGBDS rgbgfx (https://rgbds.gbdev.io/docs/v0.8.0/rgbgfx.1)；Pan Docs (https://gbdev.io/pandocs/Graphics.html)。
