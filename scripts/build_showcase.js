#!/usr/bin/env node
/**
 * I-Ching Card Forge · Structured Clean-Slate Studio & No-Repeat Draw Engine (V2.2)
 *
 * Structured 3-Column Control Bar (clean, orderly, 100% data-driven — zero hardcoded styles):
 *   Col 1: 1. 卦象与风格专场切换 (Views + Auto-grouped Hexagram & Style filter pills + Card Backs gallery)
 *   Col 2: 2. 统一牌背自由换装 & 动态卡框 / 闪膜切换 (Deck-matched unified backs + Dynamic frame/foil controls)
 *   Col 3: 3. 当前卦象 · 动爻变卦实时模拟 (Live 6-Yao moving-line buttons linked across all styles for ANY of the 64 hexagrams!)
 *
 * Usage:
 *   node scripts/build_showcase.js [--manifest examples/empty_deck.json] [--out dist/showcase.html]
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      const v = argv[i + 1];
      if (!v || v.startsWith('--')) args[k] = true;
      else { args[k] = v; i++; }
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const manifestPath = path.resolve(args.manifest || path.join(ROOT, 'examples', 'empty_deck.json'));
const outPath = path.resolve(args.out || path.join(ROOT, 'dist', 'showcase.html'));

const kb = JSON.parse(fs.readFileSync(path.join(ROOT, 'knowledge', 'iching_64.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const manifestDir = path.dirname(manifestPath);
const outDir = path.dirname(outPath);
function relPath(p) {
  if (!p || /^https?:\/\//i.test(p) || /^data:/i.test(p)) return p || '';
  return path.relative(outDir, path.resolve(manifestDir, p)).replace(/\\/g, '/');
}

const normalizedManifest = {
  ...manifest,
  cardBacks: (manifest.cardBacks || []).map(b => ({ ...b, image: relPath(b.image) })),
  cards: (manifest.cards || []).map(c => ({ ...c, image: relPath(c.image) })),
};

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${normalizedManifest.title || 'I-Ching Card Forge · 开放式防重复抽卡工作台'}</title>
<style>
  :root {
    --bg: #080b14;
    --panel: rgba(15, 20, 34, 0.92);
    --border: rgba(218, 178, 84, 0.32);
    --gold: #dfc074;
    --gold-hi: #fff2be;
    --bone: #f2ead8;
    --muted: #98a5c0;
    --jade: #57e0a0;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; color: var(--bone);
    background:
      radial-gradient(circle at 50% 10%, rgba(36, 58, 118, 0.30), transparent 52%),
      radial-gradient(circle at 84% 86%, rgba(150, 56, 46, 0.16), transparent 45%),
      linear-gradient(180deg, #070912 0%, #0e1324 55%, #070910 100%);
    font-family: "Microsoft YaHei", "PingFang SC", "Noto Serif SC", serif;
    overflow-x: hidden;
  }
  .bg-rings {
    position: fixed; inset: 0; pointer-events: none; z-index: 0; overflow: hidden;
    display: grid; place-items: center; opacity: 0.10;
  }
  .bg-rings svg { width: 1100px; height: 1100px; animation: slowSpin 110s linear infinite; }
  @keyframes slowSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

  .wrap { position: relative; z-index: 2; max-width: 1380px; margin: 0 auto; padding: 20px 24px 74px; }

  header {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
    gap: 14px; border-bottom: 1px solid rgba(223,192,116,0.28); padding-bottom: 14px; margin-bottom: 16px;
  }
  .title-block h1 {
    margin: 0; font-size: 22px; letter-spacing: 2.5px;
    background: linear-gradient(90deg, #fff3c7, #d4a940, #9cd4ff);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  }
  .title-block p { margin: 5px 0 0; font-size: 12.5px; color: #a7b3cd; max-width: 720px; }

  /* Structured 3-Column Primary Control Bar */
  .toolbar {
    display: grid; grid-template-columns: repeat(3, minmax(290px, 1fr));
    gap: 14px; margin-bottom: 16px;
  }
  @media (max-width: 1020px) { .toolbar { grid-template-columns: 1fr; } }

  .ctrl-box {
    background: var(--panel); border: 1px solid rgba(212,169,64,0.34);
    border-radius: 10px; padding: 12px 14px; backdrop-filter: blur(10px);
    box-shadow: 0 10px 28px rgba(0,0,0,0.40);
    display: flex; flex-direction: column; gap: 8px;
  }
  .ctrl-head {
    display: flex; justify-content: space-between; align-items: center; gap: 8px;
  }
  .ctrl-box h3 { margin: 0; font-size: 12.5px; letter-spacing: 1.3px; color: var(--gold); }
  .sub-label { font-size: 10.5px; color: #8c98b4; letter-spacing: 0.6px; }
  .btn-group { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }

  .pill, select.ctrl-input, input.ctrl-input {
    padding: 5.5px 10.5px; border-radius: 5px; font-size: 12px;
    border: 1px solid rgba(212,169,64,0.34); background: rgba(24,30,48,0.85);
    color: #d7deee; transition: all 0.16s; font-family: inherit;
  }
  .pill { cursor: pointer; }
  .pill:hover { border-color: var(--gold-hi); color: #fff; }
  .pill.active {
    background: linear-gradient(135deg, rgba(212,169,64,0.38), rgba(138,100,32,0.58));
    border-color: var(--gold-hi); color: #fff8df; font-weight: bold;
    box-shadow: 0 0 12px rgba(212,169,64,0.30);
  }
  .pill.gacha {
    background: linear-gradient(135deg, #e2b655, #9c661a);
    border-color: #fff0b8; color: #16100a; font-weight: bold;
  }
  .pill.gacha:hover { filter: brightness(1.12); box-shadow: 0 0 16px rgba(255,215,120,0.50); }
  .pill:disabled { opacity: 0.42; cursor: not-allowed; }
  .pill.subtle { font-size: 11.5px; padding: 4.5px 9px; border-color: rgba(212,169,64,0.24); }
  input[type="color"] { width: 30px; height: 26px; padding: 0; border: 1px solid var(--border); background: transparent; border-radius: 4px; cursor: pointer; }

  /* Compact Anti-Repeat Deck Status Strip */
  .deck-bar {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
    padding: 10px 16px; border-radius: 8px; margin-bottom: 14px;
    background: linear-gradient(90deg, rgba(30,79,168,0.20), rgba(18,22,36,0.90) 55%, rgba(212,169,64,0.14));
    border: 1px solid rgba(212,169,64,0.34);
  }
  .deck-bar strong { color: var(--gold-hi); font-size: 13.5px; letter-spacing: 0.8px; }
  .deck-bar .meta { font-size: 12px; color: #aeb9d4; }
  .drawn-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
  .chip {
    font-size: 11px; padding: 3px 9px; border-radius: 99px;
    background: rgba(87,224,160,0.14); color: #9effd0; border: 1px solid rgba(87,224,160,0.42);
  }

  /* Collapsible Utility Drawers (Add Card / Dynamic Frame & Unified Back Customizer) */
  .drawer-panel {
    display: none; background: var(--panel); border: 1px solid rgba(212,169,64,0.45);
    border-radius: 10px; padding: 14px 16px; margin-bottom: 16px;
  }
  .drawer-panel.show { display: block; }
  .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; align-items: end; }
  .field { display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #b8c3da; }

  /* Row Banner per Hexagram Group */
  .hex-row-section { margin-bottom: 32px; }
  .row-banner {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 10px; padding: 10px 16px; margin-bottom: 16px; border-radius: 8px;
    background: linear-gradient(90deg, rgba(30,79,168,0.22), rgba(22,20,38,0.88) 55%, rgba(229,85,79,0.18));
    border: 1px solid rgba(212,169,64,0.36);
  }
  .row-banner strong { font-size: 15.5px; color: var(--gold-hi); letter-spacing: 1.8px; }
  .row-banner span { font-size: 12px; color: #d1d8e8; }

  /* Clean Empty State */
  .empty-canvas {
    border: 1px dashed rgba(212,169,64,0.40); border-radius: 14px;
    background: rgba(14, 18, 30, 0.72); padding: 48px 28px; text-align: center;
    max-width: 820px; margin: 22px auto;
  }
  .empty-canvas h2 { margin: 0 0 10px; font-size: 19px; color: var(--gold-hi); letter-spacing: 2px; }
  .empty-canvas p { margin: 0 auto 22px; max-width: 590px; font-size: 13px; color: #b4bfd6; line-height: 1.75; }

  /* Galleries & Fan Hand */
  .gallery-3col {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(296px, 1fr));
    gap: 24px; align-items: start; justify-items: center;
  }
  .gallery-3col.gacha-3 { grid-template-columns: repeat(3, minmax(280px, 1fr)); }
  @media (max-width: 960px) { .gallery-3col.gacha-3 { grid-template-columns: 1fr; } }

  .fan-stage {
    position: relative; min-height: 520px; display: flex; justify-content: center; align-items: center;
    padding: 40px 10px 60px; overflow: visible;
  }
  .fan-item {
    position: absolute; transform-origin: center 145%;
    transition: transform 0.35s cubic-bezier(.22,.85,.32,1), z-index 0.01s;
  }
  .fan-item:hover { z-index: 50 !important; }

  /* Card 3D & Holographic Foil Engine */
  .card-slot { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 300px; }
  .card-meta { width: 100%; display: flex; justify-content: space-between; align-items: center; font-size: 12px; gap: 6px; padding: 0 2px; }
  .badge {
    font-size: 10.5px; padding: 2px 8px; border-radius: 99px; font-weight: bold;
    border: 1px solid rgba(255,232,168,0.48); background: rgba(212,169,64,0.18); color: #fff2c4; white-space: nowrap;
  }
  .badge.locked { background: rgba(87,224,160,0.16); border-color: #57e0a0; color: #90ffd0; }

  .card-scene {
    width: 290px; height: 406px; perspective: 1200px; cursor: pointer;
    --mx: 50%; --my: 50%; --angle: 125deg; --foil-op: 0;
  }
  .card-3d {
    width: 100%; height: 100%; position: relative; transform-style: preserve-3d;
    transition: transform 0.72s cubic-bezier(.22,.85,.32,1); border-radius: 15px;
  }
  .card-3d.flipped { transform: rotateY(180deg); }
  .card-face {
    position: absolute; inset: 0; backface-visibility: hidden;
    border-radius: 15px; overflow: hidden;
    box-shadow: 0 22px 46px rgba(0,0,0,0.72), 0 0 20px rgba(212,169,64,0.18);
  }
  .card-front { background: #0c101c; transform-style: preserve-3d; }
  .card-back { transform: rotateY(180deg); background: #080b12; }

  .art-layer { position: absolute; inset: 0; transition: transform 0.2s ease-out; }
  .art-layer img, .art-layer svg, .back-img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .frame-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; transition: transform 0.2s ease-out; }

  .foil-layer, .glare-layer {
    position: absolute; inset: 0; pointer-events: none; border-radius: 15px;
    opacity: var(--foil-op); transition: opacity 0.28s ease;
  }
  .glare-layer {
    mix-blend-mode: overlay;
    background: radial-gradient(farthest-corner circle at var(--mx) var(--my),
      rgba(255,255,255,0.62) 6%, rgba(255,244,210,0.22) 28%, rgba(0,0,0,0.34) 88%);
  }
  .foil-matte .foil-layer { display: none; }
  .foil-matte .glare-layer { background: radial-gradient(circle at var(--mx) var(--my), rgba(255,248,225,0.20), transparent 62%); }
  .foil-cosmos .foil-layer {
    mix-blend-mode: color-dodge;
    background-image:
      radial-gradient(circle at 22% 24%, rgba(255,255,255,0.45) 0 1px, transparent 2px),
      radial-gradient(circle at 76% 32%, rgba(160,235,255,0.55) 0 1.4px, transparent 2.6px),
      repeating-linear-gradient(var(--angle),
        rgba(38,210,255,0.42) 0%, rgba(145,88,255,0.42) 18%, rgba(255,95,180,0.38) 36%,
        rgba(255,215,105,0.42) 54%, rgba(75,245,190,0.42) 72%, rgba(38,210,255,0.42) 90%);
    background-size: 72px 72px, 95px 95px, 240% 240%;
    background-position: var(--mx) var(--my);
    filter: brightness(0.92) contrast(1.25) saturate(1.3);
  }
  .foil-gold .foil-layer {
    mix-blend-mode: color-dodge;
    background-image:
      repeating-linear-gradient(var(--angle),
        rgba(120,86,20,0.08) 0%, rgba(255,232,145,0.52) 14%, rgba(212,162,48,0.18) 28%,
        rgba(255,246,200,0.58) 42%, rgba(130,90,22,0.10) 56%),
      radial-gradient(circle at var(--mx) var(--my), rgba(255,238,170,0.52), transparent 58%);
    background-size: 220% 220%, 100% 100%;
    background-position: var(--mx) var(--my), center;
  }
  .foil-rainbow .foil-layer {
    mix-blend-mode: color-dodge;
    background-image:
      repeating-linear-gradient(calc(var(--angle) + 25deg),
        #ff4e6a 0%, #ffb84e 14%, #fff176 28%, #5cf2a4 42%, #47caff 56%, #9b6bff 72%, #ff63d8 86%, #ff4e6a 100%);
    background-size: 280% 280%;
    background-position: var(--mx) var(--my);
    filter: brightness(0.84) contrast(1.32) saturate(1.5);
  }
  .foil-alt-parallax .foil-layer {
    mix-blend-mode: screen;
    background-image: repeating-linear-gradient(var(--angle),
      rgba(255,235,175,0.32) 0%, rgba(110,225,255,0.26) 28%, rgba(255,105,165,0.24) 56%, rgba(255,235,175,0.32) 84%);
    background-size: 200% 200%;
    background-position: var(--mx) var(--my);
  }
  .card-scene.foil-alt-parallax:hover .art-layer { transform: scale(1.06) translate3d(calc((var(--px,0)) * -10px), calc((var(--py,0)) * -10px), 0); }
  .card-scene.foil-alt-parallax:hover .frame-svg { transform: scale(1.01) translate3d(calc((var(--px,0)) * 7px), calc((var(--py,0)) * 7px), 0); }

  .card-note { font-size: 11.5px; color: var(--muted); text-align: center; line-height: 1.45; }

  /* Inspector & 64 Matrix */
  .inspector {
    margin-top: 22px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 10px; padding: 15px 18px; display: none;
  }
  .inspector.show { display: block; }
  .insp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  @media (max-width: 900px) { .insp-grid { grid-template-columns: 1fr; } }
  .insp-box { background: rgba(10,14,24,0.75); border: 1px solid rgba(212,169,64,0.22); border-radius: 8px; padding: 12px 14px; font-size: 12.5px; line-height: 1.65; }
  .insp-box h4 { margin: 0 0 8px; color: var(--gold-hi); font-size: 13.5px; }

  .matrix-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 8px; }
  .m-cell {
    background: rgba(16,21,36,0.86); border: 1px solid rgba(212,169,64,0.18);
    border-radius: 7px; padding: 7px 9px; font-size: 11px; cursor: pointer;
  }
  .m-cell:hover { border-color: var(--gold); }
  .m-cell.has-card { border-color: rgba(130,205,255,0.65); background: rgba(20,32,58,0.88); }
  .m-cell.is-locked { border-color: rgba(87,224,160,0.78); background: rgba(18,44,46,0.90); }
</style>
</head>
<body>

<div class="bg-rings">
  <svg viewBox="0 0 800 800" fill="none">
    <circle cx="400" cy="400" r="360" stroke="#d4a940" stroke-width="1.4" stroke-dasharray="10 8"/>
    <circle cx="400" cy="400" r="290" stroke="#d4a940" stroke-width="1"/>
    <circle cx="400" cy="400" r="220" stroke="#6fe7ff" stroke-width="1" stroke-dasharray="4 8"/>
  </svg>
</div>

<div class="wrap">
  <header>
    <div class="title-block">
      <h1 id="deckTitle">${normalizedManifest.title || 'I-Ching Card Forge · 开放式防重复抽卡工作台'}</h1>
      <p id="deckDesc">${normalizedManifest.description || '干净零预设自由工作台：按卦象与风格有条理陈列，动态生成配套边框与统一牌背，支持防重复无放回抽牌与全 64 卦动爻联动。'}</p>
    </div>
    <div class="btn-group">
      <label class="pill subtle" style="display:inline-flex;align-items:center;gap:4px;">
        📂 导入 deck.json
        <input type="file" id="importDeckInput" accept=".json" style="display:none;" />
      </label>
      <button class="pill subtle" id="toggleAddBtn">➕ 添卡</button>
      <button class="pill subtle" id="exportDeckBtn">💾 导出</button>
      <button class="pill gacha" id="draw3Btn">✦ 防重复三连抽</button>
      <button class="pill" id="draw1Btn">🎴 单抽</button>
      <button class="pill" id="reshuffleBtn">↺ 洗牌</button>
      <button class="pill" id="flipAllBtn">⟲ 翻面</button>
    </div>
  </header>

  <!-- STRUCTURED 3-COLUMN PRIMARY CONTROL BAR -->
  <div class="toolbar">
    <!-- Column 1 -->
    <div class="ctrl-box">
      <div class="ctrl-head">
        <h3>1. 卦象与风格专场切换</h3>
        <span class="sub-label" id="poolCountLabel">0 张卡</span>
      </div>
      <div class="btn-group" id="modeBtns">
        <button class="pill active" data-mode="gallery">★ 按卦分组全览</button>
        <button class="pill" data-mode="fan">🪭 扇形手牌</button>
        <button class="pill" data-mode="gacha">✦ 防重复抽牌台</button>
        <button class="pill" data-mode="backs">★ 牌背特写</button>
        <button class="pill" data-mode="matrix">📋 64 卦矩阵</button>
      </div>
      <div class="btn-group" id="dynamicScopeBtns"></div>
    </div>

    <!-- Column 2 -->
    <div class="ctrl-box">
      <div class="ctrl-head">
        <h3>2. 统一牌背自由换装 &amp; 动态卡框 / 闪膜切换</h3>
        <button class="pill subtle" id="toggleStyleBtn">🎨 精细调框</button>
      </div>
      <div class="btn-group" id="backBtns"></div>
      <div class="btn-group" id="foilBtns">
        <button class="pill active" data-foil="auto">闪膜跟随卡面</button>
        <button class="pill" data-foil="matte">哑光</button>
        <button class="pill" data-foil="gold">鎏金闪</button>
        <button class="pill" data-foil="cosmos">银河闪</button>
        <button class="pill" data-foil="rainbow">彩虹闪</button>
        <button class="pill" data-foil="alt-parallax">3D 破框</button>
      </div>
    </div>

    <!-- Column 3 -->
    <div class="ctrl-box">
      <div class="ctrl-head">
        <h3 id="yaoBoxTitle">3. 当前卦象 · 动爻变卦实时模拟</h3>
        <select class="ctrl-input" id="yaoHexSelect" style="padding:3px 7px;font-size:11px;max-width:138px;"></select>
      </div>
      <div class="btn-group" id="yaoBtns"></div>
    </div>
  </div>

  <!-- Collapsible Drawer A: Add Card -->
  <div class="drawer-panel" id="addCardPanel">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <strong style="color:var(--gold-hi);font-size:13.5px;">➕ 添加卡牌（自动按所选卦象色相与风格生成动态边框）</strong>
      <button class="pill subtle" onclick="document.getElementById('addCardPanel').classList.remove('show')">收起</button>
    </div>
    <div class="form-grid">
      <div class="field">
        <label>选择卦象（1~64 卦）</label>
        <select class="ctrl-input" id="addHexSelect"></select>
      </div>
      <div class="field">
        <label>风格 / 题材标签（自由输入）</label>
        <input class="ctrl-input" id="addStyleInput" placeholder="如：梦核泳池 / 伦勃朗油画 / 黑金线雕" />
      </div>
      <div class="field">
        <label>卡面图片（可选上传本地图）</label>
        <input class="ctrl-input" type="file" id="addImgInput" accept="image/*" />
      </div>
      <div class="field">
        <label>闪膜质感</label>
        <select class="ctrl-input" id="addFoilSelect">
          <option value="matte">哑光典藏</option>
          <option value="gold">鎏金浮雕闪</option>
          <option value="cosmos">银河星闪</option>
          <option value="rainbow">彩虹异化闪</option>
          <option value="alt-parallax">3D 破框视差</option>
        </select>
      </div>
      <div class="field">
        <button class="pill gacha" id="confirmAddCardBtn">✓ 加入防重复牌堆</button>
      </div>
    </div>
  </div>

  <!-- Collapsible Drawer B: Fine Frame & Unified Back Customizer -->
  <div class="drawer-panel" id="styleStudioPanel">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <strong style="color:var(--gold-hi);font-size:13.5px;">🎨 动态边框 &amp; 统一牌背精细定制工坊</strong>
      <button class="pill subtle" onclick="document.getElementById('styleStudioPanel').classList.remove('show')">收起</button>
    </div>
    <div class="form-grid" style="margin-bottom:10px;">
      <div class="field">
        <label>边框造型</label>
        <select class="ctrl-input" id="fsShape">
          <option value="rounded">圆润典雅 (rounded)</option>
          <option value="chamfered">切角几何 (chamfered)</option>
          <option value="sharp">利落方正 (sharp)</option>
          <option value="arch">梦核/建筑拱门 (arch)</option>
          <option value="double-fine">极细双线版画 (double-fine)</option>
        </select>
      </div>
      <div class="field">
        <label>角饰符号</label>
        <select class="ctrl-input" id="fsCorner">
          <option value="gem">上下卦釉色宝石</option>
          <option value="seal">上下卦古印方章</option>
          <option value="star">星芒徽记</option>
          <option value="bracket">现代角标</option>
          <option value="dot">极简圆点</option>
          <option value="none">无角饰</option>
        </select>
      </div>
      <div class="field">
        <label>铭牌基调</label>
        <select class="ctrl-input" id="fsPlateTone">
          <option value="dark">深邃暗底</option>
          <option value="light">温润浅底</option>
          <option value="frosted">半透磨砂</option>
        </select>
      </div>
      <div class="field">
        <label>字体气质</label>
        <select class="ctrl-input" id="fsFont">
          <option value="serif">东方衬线 / 楷宋</option>
          <option value="sans">现代无衬线</option>
          <option value="mono">机械等宽</option>
        </select>
      </div>
      <div class="field">
        <label>主框色 / 辅色</label>
        <div class="btn-group">
          <input type="color" id="fsPrimary" value="#E8C66D" title="边框主色" />
          <input type="color" id="fsSecondary" value="#1E4FA8" title="辅助色" />
          <button class="pill" id="applyFrameAllBtn">套用到当前范围</button>
        </div>
      </div>
    </div>
    <div style="border-top:1px solid rgba(212,169,64,0.22);padding-top:10px;" class="form-grid">
      <div class="field">
        <label>无图牌背动态纹样（自动同步主框色）</label>
        <select class="ctrl-input" id="backPatternSelect">
          <option value="astrolabe">浑天星盘 (astrolabe)</option>
          <option value="arch">拱门空间 (arch)</option>
          <option value="geometric">几何图腾 (geometric)</option>
          <option value="seal">古印方框 (seal)</option>
          <option value="minimal">极简留白 (minimal)</option>
        </select>
      </div>
      <div class="field">
        <label>上传自定义统一牌背图（自动加入上方第 2 栏）</label>
        <input class="ctrl-input" type="file" id="uploadBackInput" accept="image/*" />
      </div>
    </div>
  </div>

  <div class="deck-bar">
    <strong id="deckStatus">防重复无放回牌堆：当前 0 张（干净空工作台）</strong>
    <span class="meta">1. 选专场 → 2. 换牌背与动态边框 → 3. 实时演练动爻变卦 ｜ 抽牌严格不重复直至重新洗牌</span>
  </div>
  <div class="drawn-chips" id="drawnChips"></div>

  <div id="stageRoot"></div>

  <div class="inspector" id="inspector">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <strong id="inspTitle" style="font-size:15.5px;color:var(--gold-hi);letter-spacing:1.2px;"></strong>
      <button class="pill subtle" onclick="document.getElementById('inspector').classList.remove('show')">✕ 收起易理详情</button>
    </div>
    <div class="insp-grid" id="inspBody"></div>
  </div>
</div>

<script>
const KB = ${JSON.stringify(kb)};
let MANIFEST = ${JSON.stringify(normalizedManifest)};

const HEX_BY_ID = {};
KB.hexagrams.forEach(h => { HEX_BY_ID[h.id] = h; });

let currentMode = 'gallery';
let scopeFilter = 'all'; // 'all' | 'hex:<id>' | 'style:<styleId>'
let foilOverride = 'auto';
let activeBackId = MANIFEST.defaultBack || '';
let defaultBackPattern = 'astrolabe';
let flippedSet = new Set();

// Live moving-line state per hexagramId (-1 = 本卦, 0..5 = moving line 1..6)
let movingLineByHex = {};
let activeYaoHexId = 63;

// Strict No-Repeat Deck Draw State
let remainingUids = [];
let drawnHistory = [];
let lastDrawnUids = [];

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function resetDeck() {
  remainingUids = shuffle((MANIFEST.cards || []).map(c => c.uid));
  drawnHistory = [];
  lastDrawnUids = [];
  updateDeckBar();
}

function updateDeckBar() {
  const total = (MANIFEST.cards || []).length;
  const rem = remainingUids.length;
  document.getElementById('deckTitle').textContent = MANIFEST.title || 'I-Ching Card Forge · 开放式防重复抽卡工作台';
  document.getElementById('deckDesc').textContent = MANIFEST.description || '';
  document.getElementById('poolCountLabel').textContent = total + ' 张卡';
  document.getElementById('deckStatus').textContent = total === 0
    ? '防重复无放回牌堆：当前 0 张（干净空工作台，等待导入或由智能体写入卡组）'
    : '防重复无放回牌堆：剩余 ' + rem + ' / ' + total + ' 张（本轮已抽 ' + drawnHistory.length + ' 张，绝不重复）';
  document.getElementById('draw3Btn').disabled = rem === 0;
  document.getElementById('draw1Btn').disabled = rem === 0;
  document.getElementById('reshuffleBtn').disabled = total === 0;
  document.getElementById('flipAllBtn').disabled = total === 0;

  const chips = document.getElementById('drawnChips');
  if (!drawnHistory.length) {
    chips.innerHTML = '';
  } else {
    chips.innerHTML = '<span style="font-size:11.5px;color:#98a5c0;align-self:center;">本轮已抽（防重复锁定）：</span>' +
      drawnHistory.map((uid, i) => {
        const c = MANIFEST.cards.find(x => x.uid === uid);
        if (!c) return '';
        const h = HEX_BY_ID[c.hexId];
        return '<span class="chip">#' + (i + 1) + ' ' + h.name + ' · ' + c.styleId + '</span>';
      }).join('');
  }
}

function getFilteredCards() {
  const cards = MANIFEST.cards || [];
  if (scopeFilter === 'all') return cards;
  if (scopeFilter.startsWith('hex:')) {
    const id = parseInt(scopeFilter.slice(4), 10);
    return cards.filter(c => c.hexId === id);
  }
  if (scopeFilter.startsWith('style:')) {
    const st = scopeFilter.slice(6);
    return cards.filter(c => c.styleId === st);
  }
  return cards;
}

/* Column 1 dynamic scope pills (auto-built from current deck, ZERO hardcoded presets!) */
function renderScopePills() {
  const box = document.getElementById('dynamicScopeBtns');
  const cards = MANIFEST.cards || [];
  if (!cards.length) {
    box.innerHTML = '<span class="sub-label">导入或添卡后，此处自动按卦象与风格生成专场按钮</span>';
    return;
  }
  const hexIds = [...new Set(cards.map(c => c.hexId))].sort((a, b) => a - b);
  const styles = [...new Set(cards.map(c => c.styleId))];

  let html = \`<button class="pill subtle \${scopeFilter === 'all' ? 'active' : ''}" data-scope="all">全部 (\${cards.length})</button>\`;
  hexIds.forEach(id => {
    const h = HEX_BY_ID[id];
    const k = 'hex:' + id;
    html += \`<button class="pill subtle \${scopeFilter === k ? 'active' : ''}" data-scope="\${k}">No.\${h.code} \${h.name}</button>\`;
  });
  if (styles.length > 1) {
    styles.forEach(st => {
      const k = 'style:' + st;
      html += \`<button class="pill subtle \${scopeFilter === k ? 'active' : ''}" data-scope="\${k}">风格：\${st}</button>\`;
    });
  }
  box.innerHTML = html;
}

/* Column 2 dynamic unified card back switcher */
function renderBackPills() {
  const box = document.getElementById('backBtns');
  const backs = MANIFEST.cardBacks || [];
  let html = \`<button class="pill subtle \${activeBackId === '' ? 'active' : ''}" data-back="">按卡面同色自动统一</button>\`;
  backs.forEach(b => {
    html += \`<button class="pill subtle \${activeBackId === b.id ? 'active' : ''}" data-back="\${b.id}">\${b.image ? '🖼 ' : '✦ '}\${b.name}</button>\`;
  });
  html += \`<button class="pill subtle" id="quickUploadBackBtn">+ 上传牌背</button>\`;
  box.innerHTML = html;
  const qb = document.getElementById('quickUploadBackBtn');
  if (qb) qb.onclick = () => document.getElementById('uploadBackInput').click();
}

/* Column 3 live 6-Yao moving-line simulator (works for ALL 64 hexagrams!) */
function renderYaoBar() {
  const sel = document.getElementById('yaoHexSelect');
  const cards = MANIFEST.cards || [];
  const deckHexIds = [...new Set(cards.map(c => c.hexId))].sort((a, b) => a - b);
  const optionsIds = deckHexIds.length ? deckHexIds : KB.hexagrams.map(h => h.id);

  if (!optionsIds.includes(activeYaoHexId)) activeYaoHexId = optionsIds[0];

  sel.innerHTML = '';
  optionsIds.forEach(id => {
    const h = HEX_BY_ID[id];
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = \`No.\${h.code} \${h.name} \${h.symbol}\`;
    sel.appendChild(opt);
  });
  sel.value = String(activeYaoHexId);

  const h = HEX_BY_ID[activeYaoHexId];
  const mIdx = typeof movingLineByHex[h.id] === 'number' ? movingLineByHex[h.id] : -1;
  const countSameHex = cards.filter(c => c.hexId === h.id).length;
  document.getElementById('yaoBoxTitle').textContent =
    \`3. \${h.name} · 动爻变卦实时模拟\${countSameHex > 1 ? '（' + countSameHex + ' 风格联动）' : ''}\`;

  const box = document.getElementById('yaoBtns');
  box.innerHTML = '';
  const mkBtn = (label, idx) => {
    const b = document.createElement('button');
    b.className = 'pill subtle' + (mIdx === idx ? ' active' : '');
    b.textContent = label;
    b.onclick = () => {
      movingLineByHex[h.id] = idx;
      renderYaoBar();
      renderStage();
    };
    box.appendChild(b);
  };
  mkBtn('本卦·' + h.name, -1);
  h.deep.movingLines.forEach(ml => mkBtn(ml.lineTitle + '·' + ml.toName, ml.lineIndex));
}

function populateAddHexSelect() {
  const hexSel = document.getElementById('addHexSelect');
  if (hexSel.options.length) return;
  KB.hexagrams.forEach(h => {
    const opt = document.createElement('option');
    opt.value = h.id;
    opt.textContent = \`No.\${h.code} \${h.name} \${h.symbol}（上\${h.upper}下\${h.lower}）\`;
    hexSel.appendChild(opt);
  });
  hexSel.value = '63';
}

function deriveFrameFromHexAndText(hex, styleText) {
  const t = String(styleText || '').toLowerCase();
  const upCol = KB.trigrams[hex.upper].color;
  const loCol = KB.trigrams[hex.lower].color;
  const isLight = /白|青花|宣纸|水彩|素雅|浅|light|paper|porcelain/.test(t);
  const isDream = /梦核|阈限|玻璃|胶片|霓虹|dream|liminal/.test(t);
  const isGraphic = /极简|包豪斯|漆画|几何|赛博|平面|sharp|cyber|lacquer/.test(t);

  const plateTone = isDream ? 'frosted' : isLight ? 'light' : 'dark';
  const primaryColor = isLight ? (upCol === '#F3EFE6' ? '#1E4FA8' : upCol) : (isDream ? '#9BE7FF' : '#E8C66D');
  return {
    shape: isDream ? 'arch' : isGraphic ? 'chamfered' : isLight ? 'rounded' : 'double-fine',
    borderStyle: isGraphic ? 'bold-double' : 'double',
    primaryColor,
    secondaryColor: loCol,
    plateTone,
    plateBg: plateTone === 'light' ? 'rgba(246,242,233,0.92)' : plateTone === 'frosted' ? 'rgba(18,26,48,0.74)' : 'rgba(8,10,16,0.90)',
    titleColor: plateTone === 'light' ? '#1E1B18' : '#FFF4D4',
    subtitleColor: plateTone === 'light' ? '#6D5B47' : '#B9A77C',
    lineColor: plateTone === 'light' ? primaryColor : '#FFE08A',
    movingLineColor: '#FF4F86',
    cornerMotif: isDream ? 'star' : isGraphic ? 'bracket' : isLight ? 'seal' : 'gem',
    topEmblem: isDream ? 'crescent' : 'star',
    fontStyle: isGraphic || isDream ? 'sans' : 'serif',
  };
}

function getEffectiveHex(card) {
  const base = HEX_BY_ID[card.hexId];
  const mIdx = movingLineByHex[card.hexId];
  if (typeof mIdx === 'number' && mIdx >= 0 && mIdx <= 5) {
    const ml = base.deep.movingLines[mIdx];
    const target = HEX_BY_ID[ml.toId];
    return { order: 'No.' + target.code, name: target.name, upper: target.upper, lower: target.lower, bits: target.bits, moving: mIdx, tag: ml.lineTitle + '变·' + target.name, base, target };
  }
  return { order: 'No.' + base.code, name: base.name, upper: base.upper, lower: base.lower, bits: base.bits, moving: -1, tag: '本卦', base, target: base };
}

let svgUid = 0;

function buildHexLinesSVG(bitsStr, movingIdx, x, y, w, h, lineColor, movingColor) {
  const step = h / 5;
  let out = '';
  for (let i = 0; i < 6; i++) {
    const cy = y + h - i * step;
    const isMoving = i === movingIdx;
    const fill = isMoving ? (movingColor || '#ff4f86') : (lineColor || '#FFE08A');
    const bh = isMoving ? 3.8 : 3.0;
    if (bitsStr[i] === '1') {
      out += \`<rect x="\${x}" y="\${(cy - bh/2).toFixed(1)}" width="\${w}" height="\${bh}" rx="1.5" fill="\${fill}"/>\`;
    } else {
      const gap = w * 0.22;
      const seg = (w - gap) / 2;
      out += \`<rect x="\${x}" y="\${(cy - bh/2).toFixed(1)}" width="\${seg.toFixed(1)}" height="\${bh}" rx="1.5" fill="\${fill}"/>\`;
      out += \`<rect x="\${(x + seg + gap).toFixed(1)}" y="\${(cy - bh/2).toFixed(1)}" width="\${seg.toFixed(1)}" height="\${bh}" rx="1.5" fill="\${fill}"/>\`;
    }
  }
  return out;
}

function buildDynamicFrameSVG(spec, effHex) {
  const s = spec || deriveFrameFromHexAndText(effHex.target, '');
  const uid = 'df' + (++svgUid);
  const upCol = KB.trigrams[effHex.upper].color;
  const loCol = KB.trigrams[effHex.lower].color;
  const pCol = s.primaryColor || '#E8C66D';
  const fontFam = s.fontStyle === 'mono'
    ? 'Consolas, monospace'
    : s.fontStyle === 'sans'
      ? 'Microsoft YaHei, PingFang SC, sans-serif'
      : 'KaiTi, STKaiti, Noto Serif SC, serif';
  const plateTop = s.plateTone === 'light' ? 'rgba(246,242,233,0)' : 'rgba(6,8,14,0)';
  const plateEnd = s.plateBg || (s.plateTone === 'light' ? 'rgba(246,242,233,0.95)' : 'rgba(6,8,14,0.95)');
  const hexBoxFill = s.plateTone === 'light' ? 'rgba(255,252,246,0.92)' : 'rgba(10,13,22,0.88)';
  const lines = buildHexLinesSVG(effHex.bits, effHex.moving, 232, 355, 42, 34, s.lineColor || pCol, s.movingLineColor);
  const sub = \`\${effHex.order} · 上\${effHex.upper}下\${effHex.lower} · \${effHex.tag}\`;

  let outerBorder = '';
  if (s.shape === 'chamfered') {
    outerBorder = \`<polygon points="20,7 280,7 293,20 293,400 280,413 20,413 7,400 7,20" fill="none" stroke="\${pCol}" stroke-width="2.4"/>
      <polygon points="24,13 276,13 287,24 287,396 276,407 24,407 13,396 13,24" fill="none" stroke="\${pCol}" stroke-width="0.8" opacity="0.7"/>\`;
  } else if (s.shape === 'arch') {
    outerBorder = \`<path d="M12,408 L12,135 A138,124 0 0,1 288,135 L288,408 Z" fill="none" stroke="\${pCol}" stroke-width="1.8" opacity="0.9"/>
      <rect x="7" y="7" width="286" height="406" rx="12" fill="none" stroke="\${pCol}" stroke-width="0.9" opacity="0.55"/>\`;
  } else if (s.shape === 'sharp') {
    outerBorder = \`<rect x="7" y="7" width="286" height="406" fill="none" stroke="\${pCol}" stroke-width="2.8"/>
      <rect x="13" y="13" width="274" height="394" fill="none" stroke="\${s.secondaryColor || pCol}" stroke-width="0.9" opacity="0.8"/>\`;
  } else if (s.shape === 'double-fine') {
    outerBorder = \`<rect x="8" y="8" width="284" height="404" rx="9" fill="none" stroke="\${pCol}" stroke-width="1.4"/>
      <rect x="13" y="13" width="274" height="394" rx="6" fill="none" stroke="\${pCol}" stroke-width="0.6" opacity="0.72"/>\`;
  } else {
    outerBorder = \`<rect x="7" y="7" width="286" height="406" rx="12" fill="none" stroke="\${pCol}" stroke-width="2.4"/>
      <rect x="13" y="13" width="274" height="394" rx="8" fill="none" stroke="\${pCol}" stroke-width="0.9" opacity="0.72"/>\`;
  }

  let corners = '';
  if (s.cornerMotif === 'gem') {
    corners = \`<circle cx="22" cy="22" r="5" fill="\${upCol}" stroke="\${pCol}" stroke-width="1.4"/>
      <circle cx="278" cy="22" r="5" fill="\${upCol}" stroke="\${pCol}" stroke-width="1.4"/>
      <circle cx="22" cy="398" r="5" fill="\${loCol}" stroke="\${pCol}" stroke-width="1.4"/>
      <circle cx="278" cy="398" r="5" fill="\${loCol}" stroke="\${pCol}" stroke-width="1.4"/>\`;
  } else if (s.cornerMotif === 'seal') {
    corners = \`<rect x="18" y="18" width="23" height="23" rx="2" fill="\${upCol}" stroke="\${pCol}" stroke-width="1.2"/>
      <text x="29.5" y="34" text-anchor="middle" fill="#fff8eb" font-size="12" font-weight="bold" font-family="\${fontFam}">\${effHex.upper}</text>
      <rect x="259" y="18" width="23" height="23" rx="2" fill="\${loCol}" stroke="\${pCol}" stroke-width="1.2"/>
      <text x="270.5" y="34" text-anchor="middle" fill="#fff8eb" font-size="12" font-weight="bold" font-family="\${fontFam}">\${effHex.lower}</text>\`;
  } else if (s.cornerMotif === 'star') {
    corners = \`<path d="M22,15 L24,20 L29,22 L24,24 L22,29 L20,24 L15,22 L20,20 Z" fill="\${pCol}"/>
      <path d="M278,15 L280,20 L285,22 L280,24 L278,29 L276,24 L271,22 L276,20 Z" fill="\${pCol}"/>\`;
  } else if (s.cornerMotif === 'bracket') {
    corners = \`<path d="M18,32 L18,18 L32,18 M268,18 L282,18 L282,32 M18,388 L18,402 L32,402 M268,402 L282,402 L282,388" fill="none" stroke="\${pCol}" stroke-width="2"/>\`;
  } else if (s.cornerMotif === 'dot') {
    corners = \`<circle cx="20" cy="20" r="3" fill="\${upCol}" stroke="\${pCol}" stroke-width="1"/>
      <circle cx="280" cy="20" r="3" fill="\${upCol}" stroke="\${pCol}" stroke-width="1"/>
      <circle cx="20" cy="400" r="3" fill="\${loCol}" stroke="\${pCol}" stroke-width="1"/>
      <circle cx="280" cy="400" r="3" fill="\${loCol}" stroke="\${pCol}" stroke-width="1"/>\`;
  }

  let emblem = '';
  if (s.topEmblem === 'star') {
    emblem = \`<path d="M150,7 L152.5,12.5 L158,15 L152.5,17.5 L150,23 L147.5,17.5 L142,15 L147.5,12.5 Z" fill="\${pCol}"/>\`;
  } else if (s.topEmblem === 'crescent') {
    emblem = \`<circle cx="150" cy="17" r="6" fill="\${pCol}"/><circle cx="153" cy="15" r="5" fill="\${s.plateTone === 'light' ? '#F6F2E9' : '#080B12'}"/>\`;
  } else if (s.topEmblem === 'ring') {
    emblem = \`<circle cx="150" cy="15" r="6" fill="none" stroke="\${pCol}" stroke-width="1.4"/>\`;
  }

  return \`<svg class="frame-svg" viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="pl_\${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="\${plateTop}"/><stop offset="32%" stop-color="\${plateEnd}"/><stop offset="100%" stop-color="\${plateEnd}"/>
    </linearGradient></defs>
    <rect x="0" y="324" width="300" height="96" fill="url(#pl_\${uid})"/>
    <line x1="22" y1="340" x2="278" y2="340" stroke="\${pCol}" stroke-width="1" opacity="0.82"/>
    <text x="24" y="370" fill="\${s.titleColor || '#FFF4D4'}" font-size="21" font-weight="bold" letter-spacing="3" font-family="\${fontFam}">\${effHex.name}</text>
    <text x="25" y="391" fill="\${s.subtitleColor || '#B9A77C'}" font-size="10" letter-spacing="1.2">\${sub}</text>
    <rect x="224" y="348" width="58" height="48" rx="5" fill="\${hexBoxFill}" stroke="\${pCol}" stroke-width="1.1"/>
    \${lines}
    \${outerBorder}
    \${corners}
    \${emblem}
  </svg>\`;
}

function buildNeutralPlaceholderArt(card, effHex) {
  const s = card.frameSpec || deriveFrameFromHexAndText(effHex.target, card.styleId);
  const upC = KB.trigrams[effHex.upper].color;
  const loC = KB.trigrams[effHex.lower].color;
  const isLight = s.plateTone === 'light';
  const bg = isLight ? '#F4F0E6' : '#090C14';
  const ink = isLight ? '#231F1B' : (s.primaryColor || '#E8C66D');
  return \`<svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg">
    <rect width="300" height="420" fill="\${bg}"/>
    <circle cx="150" cy="170" r="76" fill="none" stroke="\${upC}" stroke-width="1.4" opacity="0.65"/>
    <circle cx="150" cy="170" r="56" fill="none" stroke="\${loC}" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.75"/>
    <text x="150" y="196" text-anchor="middle" fill="\${ink}" font-size="76">\${effHex.target.symbol}</text>
    <text x="150" y="276" text-anchor="middle" fill="\${ink}" font-size="11" letter-spacing="2.5" opacity="0.72">\${card.styleId || '待填卡图'}</text>
  </svg>\`;
}

function buildUnifiedCardBackHTML(card, forceBackObj) {
  const chosenId = forceBackObj ? forceBackObj.id : (activeBackId || (card && card.back) || MANIFEST.defaultBack || '');
  const backObj = forceBackObj || (MANIFEST.cardBacks || []).find(b => b.id === chosenId);

  if (backObj && backObj.image) {
    return \`<img class="back-img" src="\${backObj.image}" alt="\${backObj.name}" />\`;
  }

  const refSpec = (backObj && backObj.backSpec) || {};
  const fs = (card && card.frameSpec) || {};
  const isLight = refSpec.tone ? refSpec.tone === 'light' : fs.plateTone === 'light';
  const bg = refSpec.bgColor || (isLight ? '#F4F0E6' : '#080B12');
  const pCol = refSpec.primaryColor || fs.primaryColor || '#E8C66D';
  const sCol = refSpec.secondaryColor || fs.secondaryColor || '#1E4FA8';
  const pat = refSpec.pattern || defaultBackPattern || 'astrolabe';
  const label = (backObj && backObj.name) || (MANIFEST.title ? MANIFEST.title.slice(0, 12) : '易象秘典');

  let centerSVG = '';
  if (pat === 'arch') {
    centerSVG = \`<path d="M62,320 L62,165 A88,88 0 0,1 238,165 L238,320 Z" fill="none" stroke="\${pCol}" stroke-width="1.4"/>
      <path d="M90,320 L90,185 A60,60 0 0,1 210,185 L210,320 Z" fill="none" stroke="\${sCol}" stroke-width="1" stroke-dasharray="5 4"/>\`;
  } else if (pat === 'geometric') {
    centerSVG = \`<polygon points="150,92 232,210 150,328 68,210" fill="none" stroke="\${pCol}" stroke-width="1.5"/>
      <rect x="92" y="152" width="116" height="116" fill="none" stroke="\${sCol}" stroke-width="1.1"/>\`;
  } else if (pat === 'seal') {
    centerSVG = \`<rect x="78" y="138" width="144" height="144" rx="6" fill="none" stroke="\${pCol}" stroke-width="1.6"/>
      <rect x="94" y="154" width="112" height="112" rx="3" fill="none" stroke="\${sCol}" stroke-width="1" stroke-dasharray="8 4"/>\`;
  } else if (pat === 'minimal') {
    centerSVG = \`<circle cx="150" cy="210" r="68" fill="none" stroke="\${pCol}" stroke-width="1"/>
      <line x1="150" y1="88" x2="150" y2="332" stroke="\${pCol}" stroke-width="0.6" opacity="0.5"/>\`;
  } else {
    centerSVG = \`<circle cx="150" cy="210" r="84" fill="none" stroke="\${pCol}" stroke-width="1.4"/>
      <circle cx="150" cy="210" r="60" fill="none" stroke="\${sCol}" stroke-width="1" stroke-dasharray="5 4"/>
      <polygon points="150,116 216,210 150,304 84,210" fill="none" stroke="\${pCol}" stroke-width="0.9" opacity="0.72"/>\`;
  }

  return \`<svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;">
    <rect width="300" height="420" fill="\${bg}"/>
    <rect x="10" y="10" width="280" height="400" rx="12" fill="none" stroke="\${pCol}" stroke-width="2"/>
    <rect x="17" y="17" width="266" height="386" rx="8" fill="none" stroke="\${pCol}" stroke-width="0.7" opacity="0.7"/>
    \${centerSVG}
    <circle cx="150" cy="210" r="18" fill="none" stroke="\${pCol}" stroke-width="1.6"/>
    <text x="150" y="216" text-anchor="middle" fill="\${pCol}" font-size="17" font-family="KaiTi, serif">\${refSpec.centerGlyph || '易'}</text>
    <text x="150" y="384" text-anchor="middle" fill="\${pCol}" font-size="10.5" letter-spacing="3.5" opacity="0.82">\${label}</text>
  </svg>\`;
}

function createCardElement(card) {
  const effHex = getEffectiveHex(card);
  const foil = foilOverride === 'auto' ? (card.foil || 'matte') : foilOverride;
  const isFlipped = flippedSet.has(card.uid);
  const frameSpec = card.frameSpec || deriveFrameFromHexAndText(effHex.target, card.styleId);

  const slot = document.createElement('div');
  slot.className = 'card-slot';
  const artHtml = card.image
    ? \`<img src="\${card.image}" alt="\${card.title}" />\`
    : buildNeutralPlaceholderArt(card, effHex);

  slot.innerHTML = \`
    <div class="card-meta">
      <strong>\${card.title}</strong>
      <span class="badge \${card.locked ? 'locked' : ''}">\${card.locked ? '已锁定' : (card.styleId || '自定义')}</span>
    </div>
    <div class="card-scene foil-\${foil}" data-uid="\${card.uid}">
      <div class="card-3d \${isFlipped ? 'flipped' : ''}">
        <div class="card-face card-front">
          <div class="art-layer">\${artHtml}</div>
          \${buildDynamicFrameSVG(frameSpec, effHex)}
          <div class="foil-layer"></div>
          <div class="glare-layer"></div>
        </div>
        <div class="card-face card-back">
          \${buildUnifiedCardBackHTML(card)}
          <div class="glare-layer"></div>
        </div>
      </div>
    </div>
    <div class="btn-group" style="justify-content:center;">
      <button class="pill subtle" data-inspect="\${card.uid}">🔍 易理考据</button>
      <button class="pill subtle" data-focus-yao="\${card.hexId}">⚡ 切到第3栏变卦</button>
      <button class="pill subtle" data-del="\${card.uid}" title="移出工作台">✕</button>
    </div>
    <div class="card-note">\${card.note || card.subtitle || ''}</div>
  \`;

  const scene = slot.querySelector('.card-scene');
  const c3d = slot.querySelector('.card-3d');

  scene.addEventListener('mousemove', e => {
    const r = scene.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    const dx = px - 0.5, dy = py - 0.5;
    scene.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
    scene.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    scene.style.setProperty('--px', (dx * 2).toFixed(3));
    scene.style.setProperty('--py', (dy * 2).toFixed(3));
    scene.style.setProperty('--angle', (110 + dx * 75).toFixed(1) + 'deg');
    scene.style.setProperty('--foil-op', '0.92');
    const backShown = flippedSet.has(card.uid);
    c3d.style.transition = 'transform 0.08s ease-out';
    c3d.style.transform = backShown
      ? \`rotateY(\${180 + dx * 22}deg) rotateX(\${-dy * 18}deg)\`
      : \`rotateY(\${dx * 22}deg) rotateX(\${-dy * 18}deg)\`;
  });

  scene.addEventListener('mouseleave', () => {
    scene.style.setProperty('--foil-op', '0');
    const backShown = flippedSet.has(card.uid);
    c3d.style.transition = 'transform 0.55s cubic-bezier(.22,.85,.32,1)';
    c3d.style.transform = backShown ? 'rotateY(180deg)' : 'rotateY(0deg)';
  });

  scene.addEventListener('click', () => {
    if (flippedSet.has(card.uid)) flippedSet.delete(card.uid);
    else flippedSet.add(card.uid);
    const backShown = flippedSet.has(card.uid);
    c3d.style.transition = 'transform 0.72s cubic-bezier(.22,.85,.32,1)';
    c3d.classList.toggle('flipped', backShown);
    c3d.style.transform = backShown ? 'rotateY(180deg)' : 'rotateY(0deg)';
  });

  slot.querySelector('[data-inspect]').onclick = e => { e.stopPropagation(); openInspector(card.hexId); };
  slot.querySelector('[data-focus-yao]').onclick = e => {
    e.stopPropagation();
    activeYaoHexId = card.hexId;
    renderYaoBar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  slot.querySelector('[data-del]').onclick = e => {
    e.stopPropagation();
    MANIFEST.cards = MANIFEST.cards.filter(c => c.uid !== card.uid);
    resetDeck();
    renderAll();
  };
  return slot;
}

function openInspector(hexId) {
  const h = HEX_BY_ID[hexId];
  if (!h) return;
  document.getElementById('inspTitle').textContent = \`No.\${h.code} \${h.name} \${h.symbol}（上\${h.upper}下\${h.lower} · \${h.deep.palace}）—— 双层易理知识库\`;
  const m = h.brief.motifs;
  document.getElementById('inspBody').innerHTML = \`
    <div class="insp-box">
      <h4>表层 · 跨题材取材锚点（Brief）</h4>
      <div><strong>卦魂：</strong>\${h.brief.essence}</div>
      <div><strong>人物：</strong>\${m.character}</div>
      <div><strong>瑞兽：</strong>\${m.creature}</div>
      <div><strong>器物：</strong>\${m.artifact}</div>
      <div><strong>梦核：</strong>\${m.dreamcore}</div>
      <div><strong>抽象：</strong>\${m.abstract}</div>
    </div>
    <div class="insp-box">
      <h4>深层 · 易理考据与数学推导（Deep）</h4>
      <div><strong>八宫五行：</strong>\${h.deep.palace}（宫属\${h.deep.palaceElement}）｜\${h.deep.elementRelation}</div>
      <div><strong>自下而上六爻：</strong><code>\${h.bits}</code></div>
      <div><strong>错卦 / 综卦 / 互卦：</strong>\${h.deep.opposite.name} / \${h.deep.inverted.name} / \${h.deep.nuclear.name}</div>
      <div><strong>原典高光：</strong>\${h.deep.classicalQuote}</div>
    </div>
  \`;
  document.getElementById('inspector').classList.add('show');
}

function renderStage() {
  const root = document.getElementById('stageRoot');
  root.innerHTML = '';

  if (currentMode === 'matrix') {
    const grid = document.createElement('div');
    grid.className = 'matrix-grid';
    KB.hexagrams.forEach(h => {
      const cards = (MANIFEST.cards || []).filter(c => c.hexId === h.id);
      const hasLocked = cards.some(c => c.locked);
      const cell = document.createElement('div');
      cell.className = 'm-cell' + (hasLocked ? ' is-locked' : cards.length ? ' has-card' : '');
      cell.innerHTML = \`
        <div style="display:flex;justify-content:space-between;color:#98a6c4;"><span>No.\${h.code}</span><span style="font-size:16px;color:var(--gold-hi);">\${h.symbol}</span></div>
        <div style="font-size:13px;font-weight:bold;margin:3px 0;">\${h.name}</div>
        <div style="color:#a9b6d0;">\${hasLocked ? '✅ 已锁定(' + cards.length + ')' : cards.length ? '🧪 草案(' + cards.length + ')' : '空白待创'}</div>
      \`;
      cell.onclick = () => { activeYaoHexId = h.id; renderYaoBar(); openInspector(h.id); };
      grid.appendChild(cell);
    });
    root.appendChild(grid);
    return;
  }

  if (currentMode === 'backs') {
    const backs = MANIFEST.cardBacks || [];
    const sec = document.createElement('div');
    sec.className = 'hex-row-section';
    sec.innerHTML = \`<div class="row-banner"><strong>统一风格牌背特写库</strong><span>当前卡组已登记 \${backs.length} 款专属牌背（未上传图时自动按卡面主色生成同风矢量牌背）</span></div><div class="gallery-3col"></div>\`;
    const grid = sec.querySelector('.gallery-3col');
    const list = backs.length ? backs : [{ id: '__auto', name: '动态同色统一牌背（默认）', backSpec: { pattern: defaultBackPattern } }];
    list.forEach(b => {
      const slot = document.createElement('div');
      slot.className = 'card-slot';
      slot.innerHTML = \`
        <div class="card-meta"><strong>\${b.name}</strong><span class="badge">\${b.id === activeBackId ? '当前统一牌背' : '备选'}</span></div>
        <div class="card-scene"><div class="card-3d"><div class="card-face card-front">\${buildUnifiedCardBackHTML(MANIFEST.cards[0] || null, b)}</div></div></div>
        <button class="pill subtle" data-use-back="\${b.id === '__auto' ? '' : b.id}">设为全套统一牌背</button>
      \`;
      slot.querySelector('[data-use-back]').onclick = () => {
        activeBackId = b.id === '__auto' ? '' : b.id;
        MANIFEST.defaultBack = activeBackId;
        renderBackPills();
        renderStage();
      };
      grid.appendChild(slot);
    });
    root.appendChild(sec);
    return;
  }

  const visibleCards = getFilteredCards();

  if (!(MANIFEST.cards || []).length) {
    root.innerHTML = \`
      <div class="empty-canvas">
        <h2>干净空白工作台 · 零预设束缚</h2>
        <p>默认不内置任何固定风格或预塞卡牌，所有专场按钮、动态边框、统一牌背与动爻联动都会随你导入或生成的卡组自动生长。<br/>点击上方 <strong>📂 导入 deck.json</strong> 或 <strong>➕ 添卡</strong> 即可立刻开始体验。</p>
        <div class="btn-group" style="justify-content:center;">
          <button class="pill gacha" onclick="document.getElementById('addCardPanel').classList.add('show')">➕ 手动添卡 &amp; 上传本地图试玩</button>
          <button class="pill" onclick="document.getElementById('importDeckInput').click()">📂 导入智能体生成的 deck.json</button>
          <button class="pill" onclick="document.getElementById('styleStudioPanel').classList.add('show')">🎨 先调动态边框与统一牌背</button>
        </div>
      </div>\`;
    return;
  }

  if (currentMode === 'fan') {
    const stage = document.createElement('div');
    stage.className = 'fan-stage';
    const mid = (visibleCards.length - 1) / 2;
    visibleCards.forEach((c, idx) => {
      const item = document.createElement('div');
      item.className = 'fan-item';
      const offset = idx - mid;
      const angle = offset * Math.min(9.5, 42 / Math.max(visibleCards.length, 1));
      const tx = offset * Math.min(108, 420 / Math.max(visibleCards.length, 1));
      const ty = Math.abs(offset) * Math.abs(offset) * 9;
      const baseT = \`translateX(\${tx}px) translateY(\${ty}px) rotate(\${angle}deg)\`;
      item.style.transform = baseT;
      item.style.zIndex = String(10 + idx);
      item.addEventListener('mouseenter', () => { item.style.transform = \`translateX(\${tx}px) translateY(\${ty - 42}px) rotate(0deg) scale(1.06)\`; });
      item.addEventListener('mouseleave', () => { item.style.transform = baseT; });
      item.appendChild(createCardElement(c));
      stage.appendChild(item);
    });
    root.appendChild(stage);
    return;
  }

  if (currentMode === 'gacha') {
    const cards = lastDrawnUids.map(uid => MANIFEST.cards.find(c => c.uid === uid)).filter(Boolean);
    if (!cards.length) {
      root.innerHTML = '<div class="empty-canvas"><h2>防重复无放回抽牌台已就绪</h2><p>点击右上角金色按钮 <strong>「✦ 防重复三连抽」</strong> 或 <strong>「🎴 单抽」</strong>，每张卡在重新洗牌前绝不重复出现！</p></div>';
      return;
    }
    const sec = document.createElement('div');
    sec.className = 'hex-row-section';
    sec.innerHTML = \`<div class="row-banner"><strong>✦ 本次防重复抽牌结果（共 \${cards.length} 张）</strong><span>已自动移出剩余牌堆，不会重复抽到；再点三连抽可继续抽取剩余卡牌</span></div><div class="gallery-3col \${cards.length === 3 ? 'gacha-3' : ''}"></div>\`;
    const grid = sec.querySelector('.gallery-3col');
    cards.forEach(c => grid.appendChild(createCardElement(c)));
    root.appendChild(sec);
    return;
  }

  // Orderly Hexagram-Grouped Gallery (with crisp Row Banners!)
  const grouped = new Map();
  visibleCards.forEach(c => {
    if (!grouped.has(c.hexId)) grouped.set(c.hexId, []);
    grouped.get(c.hexId).push(c);
  });
  [...grouped.entries()].sort((a, b) => a[0] - b[0]).forEach(([hexId, list]) => {
    const h = HEX_BY_ID[hexId];
    const mIdx = movingLineByHex[hexId];
    const changeNote = (typeof mIdx === 'number' && mIdx >= 0)
      ? \` ｜ 当前模拟：\${h.deep.movingLines[mIdx].lineTitle} → 变卦「\${h.deep.movingLines[mIdx].toName}」\`
      : '';
    const sec = document.createElement('div');
    sec.className = 'hex-row-section';
    sec.innerHTML = \`
      <div class="row-banner">
        <strong>No.\${h.code} \${h.name} \${h.symbol}（上\${h.upper}下\${h.lower} · \${h.deep.palace}）</strong>
        <span>本卦已收录 \${list.length} 张卡\${changeNote}</span>
      </div>
      <div class="gallery-3col"></div>\`;
    const grid = sec.querySelector('.gallery-3col');
    list.forEach(c => grid.appendChild(createCardElement(c)));
    root.appendChild(sec);
  });
}

function renderAll() {
  renderScopePills();
  renderBackPills();
  renderYaoBar();
  updateDeckBar();
  renderStage();
}

function drawWithoutReplacement(count) {
  if (!remainingUids.length) return;
  const take = Math.min(count, remainingUids.length);
  const picked = remainingUids.splice(0, take);
  drawnHistory.push(...picked);
  lastDrawnUids = picked;
  currentMode = 'gacha';
  document.querySelectorAll('#modeBtns .pill').forEach(p => p.classList.toggle('active', p.dataset.mode === 'gacha'));
  picked.forEach(uid => flippedSet.add(uid));
  updateDeckBar();
  renderStage();
  picked.forEach((uid, idx) => {
    setTimeout(() => {
      flippedSet.delete(uid);
      const c3d = document.querySelector(\`.card-scene[data-uid="\${uid}"] .card-3d\`);
      if (c3d) {
        c3d.style.transition = 'transform 0.78s cubic-bezier(.22,.85,.32,1)';
        c3d.classList.remove('flipped');
        c3d.style.transform = 'rotateY(0deg)';
      }
    }, 380 + idx * 320);
  });
}

// Event wiring
document.getElementById('draw3Btn').onclick = () => drawWithoutReplacement(3);
document.getElementById('draw1Btn').onclick = () => drawWithoutReplacement(1);
document.getElementById('reshuffleBtn').onclick = () => { resetDeck(); if (currentMode === 'gacha') renderStage(); };
document.getElementById('flipAllBtn').onclick = () => {
  const list = currentMode === 'gacha' ? lastDrawnUids : getFilteredCards().map(c => c.uid);
  const allBack = list.every(id => flippedSet.has(id));
  list.forEach(id => allBack ? flippedSet.delete(id) : flippedSet.add(id));
  renderStage();
};

document.getElementById('modeBtns').onclick = e => {
  const b = e.target.closest('[data-mode]');
  if (!b) return;
  currentMode = b.dataset.mode;
  document.querySelectorAll('#modeBtns .pill').forEach(p => p.classList.toggle('active', p === b));
  renderStage();
};

document.getElementById('dynamicScopeBtns').onclick = e => {
  const b = e.target.closest('[data-scope]');
  if (!b) return;
  scopeFilter = b.dataset.scope;
  if (scopeFilter.startsWith('hex:')) {
    activeYaoHexId = parseInt(scopeFilter.slice(4), 10);
  }
  if (currentMode === 'backs' || currentMode === 'matrix') {
    currentMode = 'gallery';
    document.querySelectorAll('#modeBtns .pill').forEach(p => p.classList.toggle('active', p.dataset.mode === 'gallery'));
  }
  renderAll();
};

document.getElementById('backBtns').onclick = e => {
  const b = e.target.closest('[data-back]');
  if (!b) return;
  activeBackId = b.dataset.back;
  MANIFEST.defaultBack = activeBackId;
  renderBackPills();
  renderStage();
};

document.getElementById('foilBtns').onclick = e => {
  const b = e.target.closest('[data-foil]');
  if (!b) return;
  foilOverride = b.dataset.foil;
  document.querySelectorAll('#foilBtns .pill').forEach(p => p.classList.toggle('active', p === b));
  renderStage();
};

document.getElementById('yaoHexSelect').onchange = e => {
  activeYaoHexId = parseInt(e.target.value, 10);
  renderYaoBar();
};

document.getElementById('toggleAddBtn').onclick = () => document.getElementById('addCardPanel').classList.toggle('show');
document.getElementById('toggleStyleBtn').onclick = () => document.getElementById('styleStudioPanel').classList.toggle('show');

document.getElementById('importDeckInput').onchange = e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!Array.isArray(data.cards)) throw new Error('Invalid deck.json: missing cards array');
      MANIFEST = data;
      activeBackId = MANIFEST.defaultBack || '';
      scopeFilter = 'all';
      flippedSet.clear();
      movingLineByHex = {};
      resetDeck();
      renderAll();
    } catch (err) {
      alert('导入失败：' + err.message);
    }
  };
  reader.readAsText(file);
};

document.getElementById('exportDeckBtn').onclick = () => {
  const blob = new Blob([JSON.stringify(MANIFEST, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (MANIFEST.deckId || 'custom_deck') + '.json';
  a.click();
};

document.getElementById('confirmAddCardBtn').onclick = () => {
  const hexId = parseInt(document.getElementById('addHexSelect').value, 10);
  const styleLabel = document.getElementById('addStyleInput').value.trim() || '自定义自由风格';
  const foil = document.getElementById('addFoilSelect').value;
  const fileInput = document.getElementById('addImgInput');
  const h = HEX_BY_ID[hexId];

  const finishAdd = (imgDataUrl) => {
    const uid = 'card_' + h.code + '_' + Date.now();
    MANIFEST.cards.push({
      uid, hexId: h.id, themeId: 'custom', styleId: styleLabel,
      title: h.name + ' · ' + styleLabel, subtitle: '上' + h.upper + '下' + h.lower,
      image: imgDataUrl || '', frameSpec: deriveFrameFromHexAndText(h, styleLabel),
      foil, back: activeBackId, locked: false,
      note: '边框已按卦象色相与风格自动匹配。',
    });
    activeYaoHexId = h.id;
    fileInput.value = '';
    resetDeck();
    renderAll();
  };

  if (fileInput.files && fileInput.files[0]) {
    const fr = new FileReader();
    fr.onload = () => finishAdd(fr.result);
    fr.readAsDataURL(fileInput.files[0]);
  } else {
    finishAdd('');
  }
};

document.getElementById('applyFrameAllBtn').onclick = () => {
  const shape = document.getElementById('fsShape').value;
  const cornerMotif = document.getElementById('fsCorner').value;
  const plateTone = document.getElementById('fsPlateTone').value;
  const fontStyle = document.getElementById('fsFont').value;
  const primaryColor = document.getElementById('fsPrimary').value;
  const secondaryColor = document.getElementById('fsSecondary').value;

  const customSpec = {
    shape, cornerMotif, plateTone, fontStyle, primaryColor, secondaryColor,
    plateBg: plateTone === 'light' ? 'rgba(246,242,233,0.92)' : plateTone === 'frosted' ? 'rgba(18,26,48,0.74)' : 'rgba(8,10,16,0.90)',
    titleColor: plateTone === 'light' ? '#1E1B18' : '#FFF4D4',
    subtitleColor: plateTone === 'light' ? '#6D5B47' : '#B9A77C',
    lineColor: plateTone === 'light' ? primaryColor : '#FFE08A',
    movingLineColor: '#FF4F86',
    topEmblem: shape === 'arch' ? 'crescent' : 'star',
  };
  getFilteredCards().forEach(c => { c.frameSpec = { ...customSpec }; });
  renderStage();
};

document.getElementById('backPatternSelect').onchange = e => {
  defaultBackPattern = e.target.value;
  renderStage();
};

document.getElementById('uploadBackInput').onchange = e => {
  const file = e.target.files[0];
  if (!file) return;
  const fr = new FileReader();
  fr.onload = () => {
    const id = 'custom_back_' + Date.now();
    if (!Array.isArray(MANIFEST.cardBacks)) MANIFEST.cardBacks = [];
    MANIFEST.cardBacks.push({ id, name: file.name.replace(/\.[^.]+$/, ''), image: fr.result });
    activeBackId = id;
    MANIFEST.defaultBack = id;
    renderBackPills();
    renderStage();
  };
  fr.readAsDataURL(file);
};

populateAddHexSelect();
resetDeck();
renderAll();
</script>
</body>
</html>`;

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Built structured V2.2 studio ${outPath} (${normalizedManifest.cards.length} initial cards)!`);
