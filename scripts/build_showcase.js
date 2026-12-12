#!/usr/bin/env node
/**
 * I-Ching Card Forge · Showcase & No-Repeat Deck Studio Builder (build_showcase.js)
 *
 * Integrates open-source card-UI techniques with zero external runtime dependencies:
 *   - 5-tier Holographic Foil & 3D Break-Frame Parallax (inspired by simeydotme/pokemon-cards-css)
 *   - Arched Fan Hand Tabletop Interaction (inspired by richardschneider/cardsJS)
 *   - No-Repeat Deck Draw & 3-Card Gacha Simulator (strict draw-without-replacement + reshuffle)
 *   - Universal 64-Hexagram Accurate 6-Yao & 384 Moving-Line Transitions from knowledge/iching_64.json
 *   - Pure-SVG generative art & vector card-back fallbacks so empty/starter decks work out-of-the-box
 *
 * Usage:
 *   node scripts/build_showcase.js [--manifest examples/starter_deck.json] [--out dist/showcase.html]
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
const manifestPath = path.resolve(args.manifest || path.join(ROOT, 'examples', 'starter_deck.json'));
const outPath = path.resolve(args.out || path.join(ROOT, 'dist', 'showcase.html'));

const kb = JSON.parse(fs.readFileSync(path.join(ROOT, 'knowledge', 'iching_64.json'), 'utf8'));
const stylesReg = JSON.parse(fs.readFileSync(path.join(ROOT, 'styles', 'styles_registry.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

// Compute relative paths for any local image referenced in manifest so output HTML works offline from outPath
const manifestDir = path.dirname(manifestPath);
const outDir = path.dirname(outPath);
const normalizedManifest = {
  ...manifest,
  cards: (manifest.cards || []).map(c => {
    let img = c.image || '';
    if (img && !/^https?:\/\//i.test(img) && !/^data:/i.test(img)) {
      const abs = path.resolve(manifestDir, img);
      img = path.relative(outDir, abs).replace(/\\/g, '/');
    }
    return { ...c, image: img };
  }),
};

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${normalizedManifest.title || 'I-Ching Card Forge · 全息闪卡与防重复抽牌演武台'}</title>
<style>
  :root {
    --bg: #080b14;
    --panel: rgba(15, 20, 34, 0.90);
    --border: rgba(218, 178, 84, 0.34);
    --gold: #dfc074;
    --gold-hi: #fff2be;
    --bone: #f2ead8;
    --jade: #57e0a0;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; color: var(--bone);
    background:
      radial-gradient(circle at 22% 10%, rgba(38, 66, 134, 0.30), transparent 48%),
      radial-gradient(circle at 82% 86%, rgba(168, 56, 48, 0.20), transparent 45%),
      linear-gradient(180deg, #060810 0%, #0d1323 55%, #070a12 100%);
    font-family: "Microsoft YaHei", "PingFang SC", "Noto Serif SC", serif;
    overflow-x: hidden;
  }
  .wrap { max-width: 1400px; margin: 0 auto; padding: 20px 24px 72px; }

  header {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
    gap: 14px; border-bottom: 1px solid var(--border); padding-bottom: 14px; margin-bottom: 18px;
  }
  header h1 {
    margin: 0; font-size: 23px; letter-spacing: 2.5px;
    background: linear-gradient(90deg, #fff3c7, #dfb451, #8fd3ff);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  }
  header p { margin: 5px 0 0; font-size: 12.5px; color: #a7b3cd; max-width: 780px; }

  .toolbar {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
    gap: 12px; margin-bottom: 18px;
  }
  .ctrl {
    background: var(--panel); border: 1px solid var(--border); border-radius: 10px;
    padding: 11px 14px; backdrop-filter: blur(8px);
  }
  .ctrl h3 { margin: 0 0 8px; font-size: 11.5px; color: var(--gold); letter-spacing: 1.4px; }
  .btn-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .pill {
    padding: 6px 11px; border-radius: 6px; font-size: 12px; cursor: pointer;
    border: 1px solid rgba(218,178,84,0.36); background: rgba(24,30,48,0.86);
    color: #d7deee; font-family: inherit; transition: all 0.16s;
  }
  .pill:hover { border-color: var(--gold-hi); color: #fff; }
  .pill.active {
    background: linear-gradient(135deg, rgba(218,178,84,0.38), rgba(138,100,32,0.58));
    border-color: var(--gold-hi); color: #fff9e3; font-weight: bold;
  }
  .pill.cta {
    background: linear-gradient(135deg, #e5ba58, #9d661a); border-color: #fff2be;
    color: #16100a; font-weight: bold;
  }
  .pill.cta:hover { filter: brightness(1.12); box-shadow: 0 0 18px rgba(255,216,120,0.52); }
  .pill:disabled { opacity: 0.42; cursor: not-allowed; }

  /* Deck status bar for No-Repeat Draw */
  .deck-bar {
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;
    padding: 11px 16px; border-radius: 9px; margin-bottom: 18px;
    background: linear-gradient(90deg, rgba(30,79,168,0.22), rgba(18,22,36,0.90) 55%, rgba(212,169,64,0.16));
    border: 1px solid rgba(218,178,84,0.40);
  }
  .deck-bar strong { color: var(--gold-hi); font-size: 14.5px; letter-spacing: 1px; }
  .deck-bar .meta { font-size: 12px; color: #b7c3db; }
  .drawn-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 16px; }
  .chip {
    font-size: 11px; padding: 3px 9px; border-radius: 99px;
    background: rgba(87,224,160,0.14); color: #9effd0; border: 1px solid rgba(87,224,160,0.45);
  }

  /* Gallery Grid */
  .gallery {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(296px, 1fr));
    gap: 24px; justify-items: center; align-items: start;
  }
  .gallery.gacha-3 { grid-template-columns: repeat(3, minmax(280px, 1fr)); }
  @media (max-width: 960px) { .gallery.gacha-3 { grid-template-columns: 1fr; } }

  /* Fan Hand Layout (inspired by richardschneider/cardsJS) */
  .fan-stage {
    position: relative; min-height: 520px; display: flex; justify-content: center; align-items: center;
    padding: 40px 10px 60px; overflow: visible;
  }
  .fan-item {
    position: absolute; transform-origin: center 145%;
    transition: transform 0.35s cubic-bezier(.22,.85,.32,1), z-index 0.01s;
  }
  .fan-item:hover { z-index: 50 !important; }

  /* Card Slot & 3D Scene */
  .card-slot { display: flex; flex-direction: column; align-items: center; gap: 9px; width: 300px; }
  .card-meta { width: 100%; display: flex; justify-content: space-between; align-items: center; font-size: 12px; }
  .badge {
    font-size: 10.5px; padding: 2px 8px; border-radius: 99px; font-weight: bold;
    border: 1px solid rgba(255,232,168,0.55); background: rgba(212,169,64,0.22); color: #fff2c4;
  }
  .badge.locked { background: rgba(87,224,160,0.18); border-color: #57e0a0; color: #90ffd0; }

  .card-scene {
    width: 290px; height: 406px; perspective: 1200px; cursor: pointer;
    --mx: 50%; --my: 50%; --rx: 0deg; --ry: 0deg; --angle: 125deg; --foil-op: 0;
  }
  .card-3d {
    width: 100%; height: 100%; position: relative; transform-style: preserve-3d;
    transition: transform 0.72s cubic-bezier(.22,.85,.32,1); border-radius: 15px;
  }
  .card-3d.flipped { transform: rotateY(180deg); }
  .card-face {
    position: absolute; inset: 0; backface-visibility: hidden;
    border-radius: 15px; overflow: hidden;
    box-shadow: 0 22px 46px rgba(0,0,0,0.72), 0 0 22px rgba(218,178,84,0.20);
  }
  .card-front { background: #0c101c; transform-style: preserve-3d; }
  .card-back { transform: rotateY(180deg); background: #070a12; }

  .art-layer { position: absolute; inset: 0; transition: transform 0.2s ease-out; }
  .art-layer img, .art-layer svg { width: 100%; height: 100%; object-fit: cover; display: block; }
  .frame-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; transition: transform 0.2s ease-out; }

  /* ====== HOLOGRAPHIC FOIL ENGINE (inspired by simeydotme/pokemon-cards-css) ====== */
  .foil-layer, .glare-layer {
    position: absolute; inset: 0; pointer-events: none; border-radius: 15px;
    opacity: var(--foil-op); transition: opacity 0.28s ease;
  }
  .glare-layer {
    mix-blend-mode: overlay;
    background: radial-gradient(farthest-corner circle at var(--mx) var(--my),
      rgba(255,255,255,0.65) 6%, rgba(255,244,210,0.25) 28%, rgba(0,0,0,0.35) 88%);
  }

  /* 1. Matte Collector */
  .foil-matte .foil-layer { display: none; }
  .foil-matte .glare-layer {
    background: radial-gradient(circle at var(--mx) var(--my), rgba(255,248,225,0.22), transparent 62%);
  }

  /* 2. Cosmos Starburst Holo (color-dodge diffraction) */
  .foil-cosmos .foil-layer {
    mix-blend-mode: color-dodge;
    background-image:
      radial-gradient(circle at 20% 25%, rgba(255,255,255,0.45) 0 1px, transparent 2px),
      radial-gradient(circle at 75% 32%, rgba(160,235,255,0.55) 0 1.4px, transparent 2.6px),
      radial-gradient(circle at 42% 68%, rgba(255,220,160,0.48) 0 1.2px, transparent 2.4px),
      repeating-linear-gradient(var(--angle),
        rgba(38,210,255,0.42) 0%, rgba(145,88,255,0.42) 16%, rgba(255,95,180,0.38) 32%,
        rgba(255,215,105,0.42) 48%, rgba(75,245,190,0.42) 64%, rgba(38,210,255,0.42) 80%);
    background-size: 70px 70px, 95px 95px, 60px 60px, 240% 240%;
    background-position: var(--mx) var(--my);
    filter: brightness(0.92) contrast(1.25) saturate(1.3);
  }

  /* 3. Gilded Engraved Gold Foil */
  .foil-gold .foil-layer {
    mix-blend-mode: color-dodge;
    background-image:
      repeating-linear-gradient(var(--angle),
        rgba(120,86,20,0.08) 0%, rgba(255,232,145,0.52) 12%, rgba(212,162,48,0.18) 24%,
        rgba(255,246,200,0.58) 38%, rgba(130,90,22,0.10) 52%),
      radial-gradient(circle at var(--mx) var(--my), rgba(255,238,170,0.55), transparent 58%);
    background-size: 220% 220%, 100% 100%;
    background-position: var(--mx) var(--my), center;
    filter: contrast(1.2);
  }

  /* 4. Secret Rainbow Prismatic Holo */
  .foil-rainbow .foil-layer {
    mix-blend-mode: color-dodge;
    background-image:
      repeating-linear-gradient(calc(var(--angle) + 25deg),
        #ff4e6a 0%, #ffb84e 14%, #fff176 28%, #5cf2a4 42%, #47caff 56%, #9b6bff 72%, #ff63d8 86%, #ff4e6a 100%);
    background-size: 280% 280%;
    background-position: var(--mx) var(--my);
    filter: brightness(0.82) contrast(1.35) saturate(1.55);
  }

  /* 5. Break-Frame 3D Parallax Alt-Art */
  .foil-alt-parallax .foil-layer {
    mix-blend-mode: screen;
    background-image:
      repeating-linear-gradient(var(--angle),
        rgba(255,235,175,0.34) 0%, rgba(110,225,255,0.28) 25%, rgba(255,105,165,0.26) 50%, rgba(255,235,175,0.34) 75%);
    background-size: 200% 200%;
    background-position: var(--mx) var(--my);
  }
  .card-scene.foil-alt-parallax:hover .art-layer { transform: scale(1.06) translate3d(calc((var(--px,0)) * -10px), calc((var(--py,0)) * -10px), 0); }
  .card-scene.foil-alt-parallax:hover .frame-svg { transform: scale(1.01) translate3d(calc((var(--px,0)) * 7px), calc((var(--py,0)) * 7px), 0); }

  .card-actions { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
  .card-note { font-size: 11.5px; color: #9eaac4; text-align: center; line-height: 1.45; }

  /* Deep I-Ching Inspector Drawer */
  .inspector {
    margin-top: 24px; background: var(--panel); border: 1px solid var(--border);
    border-radius: 12px; padding: 18px 20px; display: none;
  }
  .inspector.show { display: block; }
  .insp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  @media (max-width: 900px) { .insp-grid { grid-template-columns: 1fr; } }
  .insp-box { background: rgba(10,14,26,0.75); border: 1px solid rgba(218,178,84,0.22); border-radius: 8px; padding: 12px 14px; font-size: 12.5px; line-height: 1.65; }
  .insp-box h4 { margin: 0 0 8px; color: var(--gold-hi); font-size: 13.5px; }

  /* 64-Hexagram Lock Matrix */
  .matrix-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 8px; }
  .m-cell {
    background: rgba(16,21,36,0.86); border: 1px solid rgba(218,178,84,0.20);
    border-radius: 7px; padding: 7px 9px; font-size: 11px;
  }
  .m-cell.has-card { border-color: rgba(130,205,255,0.65); background: rgba(20,32,58,0.88); }
  .m-cell.is-locked { border-color: rgba(87,224,160,0.78); background: rgba(18,44,46,0.90); }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>${normalizedManifest.title || 'I-Ching Card Forge · 全息闪卡演武台'}</h1>
      <p>${normalizedManifest.description || '64 卦双层易理知识库 × 开放式题材/风格解耦 × GitHub 开源级全息闪卡 & 扇形手牌 & 防重复抽牌引擎'}</p>
    </div>
    <div class="btn-row">
      <button class="pill cta" id="draw3Btn">✦ 防重复模拟三连抽</button>
      <button class="pill" id="draw1Btn">🎴 抽 1 张起卦</button>
      <button class="pill" id="reshuffleBtn">↺ 重新洗牌</button>
      <button class="pill" id="flipAllBtn">⟲ 全部翻面</button>
    </div>
  </header>

  <div class="toolbar">
    <div class="ctrl">
      <h3>1. 交互桌面模式（含开源扇形手牌 &amp; 防重复抽牌）</h3>
      <div class="btn-row" id="modeBtns">
        <button class="pill active" data-mode="gallery">🃏 陈列对比墙</button>
        <button class="pill" data-mode="fan">🪭 扇形手牌起卦桌</button>
        <button class="pill" data-mode="gacha">✦ 防重复抽牌台</button>
        <button class="pill" data-mode="matrix">📋 64 卦防重绘覆盖矩阵</button>
      </div>
    </div>
    <div class="ctrl">
      <h3>2. 全息闪卡 &amp; 异化破框效果（实时覆盖体验）</h3>
      <div class="btn-row" id="foilBtns">
        <button class="pill active" data-foil="auto">按卡面默认</button>
        <button class="pill" data-foil="matte">哑光典藏</button>
        <button class="pill" data-foil="cosmos">银河星闪</button>
        <button class="pill" data-foil="gold">鎏金浮雕闪</button>
        <button class="pill" data-foil="rainbow">彩虹秘密闪</button>
        <button class="pill" data-foil="alt-parallax">3D 破框异化</button>
      </div>
    </div>
    <div class="ctrl">
      <h3>3. 卡框风格覆盖测试（7 款精确六爻 SVG 卡框）</h3>
      <div class="btn-row" id="frameBtns">
        <button class="pill active" data-frame="auto">按风格配套</button>
        <button class="pill" data-frame="blackgold">玄黑烫金</button>
        <button class="pill" data-frame="qinghua">青花瓷韵</button>
        <button class="pill" data-frame="baimiao">宣纸朱砂</button>
        <button class="pill" data-frame="lacquer">东方漆画</button>
        <button class="pill" data-frame="astral">星渊银金</button>
        <button class="pill" data-frame="cloisonne">景泰蓝金</button>
        <button class="pill" data-frame="dunhuang">敦煌金箔</button>
      </div>
    </div>
  </div>

  <div class="deck-bar" id="deckBar">
    <strong id="deckStatus">防重复无放回牌堆：剩余 0 / 0 张</strong>
    <span class="meta" id="deckMeta">每次抽牌严格不重复，直到点击「重新洗牌」；点击任意卡牌可 3D 翻面，点击「易理/变卦」可实时演算该卦 6 条动爻！</span>
  </div>
  <div class="drawn-chips" id="drawnChips"></div>

  <div id="stageRoot"></div>

  <div class="inspector" id="inspector">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <strong id="inspTitle" style="font-size:17px;color:var(--gold-hi);letter-spacing:1.5px;"></strong>
      <button class="pill" onclick="document.getElementById('inspector').classList.remove('show')">✕ 收起易理面板</button>
    </div>
    <div class="btn-row" id="inspYaoBtns" style="margin-bottom:12px;"></div>
    <div class="insp-grid" id="inspBody"></div>
  </div>
</div>

<script>
const KB = ${JSON.stringify(kb)};
const STYLES_REG = ${JSON.stringify(stylesReg)};
const MANIFEST = ${JSON.stringify(normalizedManifest)};

const HEX_BY_ID = {};
KB.hexagrams.forEach(h => { HEX_BY_ID[h.id] = h; });

let currentMode = 'gallery';
let foilOverride = 'auto';
let frameOverride = 'auto';
let flippedSet = new Set();
// Per-card moving line index (-1 = original hexagram, 0..5 = moving line 1..6)
let movingLineByUid = {};
let inspectedUid = null;

// Strict No-Repeat Deck State (Draw without replacement!)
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
  remainingUids = shuffle(MANIFEST.cards.map(c => c.uid));
  drawnHistory = [];
  lastDrawnUids = [];
  updateDeckBar();
}

function updateDeckBar() {
  const total = MANIFEST.cards.length;
  const rem = remainingUids.length;
  document.getElementById('deckStatus').textContent =
    '防重复无放回牌堆：剩余 ' + rem + ' / ' + total + ' 张（本轮已抽 ' + drawnHistory.length + ' 张，绝不重复）';
  document.getElementById('draw3Btn').disabled = rem === 0;
  document.getElementById('draw1Btn').disabled = rem === 0;
  const chips = document.getElementById('drawnChips');
  if (!drawnHistory.length) {
    chips.innerHTML = '';
  } else {
    chips.innerHTML = '<span style="font-size:11.5px;color:#9eaac4;align-self:center;">本轮已抽（防重复锁定）：</span>' +
      drawnHistory.map((uid, i) => {
        const c = MANIFEST.cards.find(x => x.uid === uid);
        const h = HEX_BY_ID[c.hexId];
        return '<span class="chip">#' + (i + 1) + ' ' + h.name + ' · ' + c.styleId + '</span>';
      }).join('');
  }
}

function getEffectiveHex(card) {
  const base = HEX_BY_ID[card.hexId];
  const mIdx = movingLineByUid[card.uid];
  if (typeof mIdx === 'number' && mIdx >= 0 && mIdx <= 5) {
    const ml = base.deep.movingLines[mIdx];
    const target = HEX_BY_ID[ml.toId];
    return {
      order: 'No.' + target.code,
      name: target.name,
      upper: target.upper,
      lower: target.lower,
      bits: target.bits,
      moving: mIdx,
      tag: ml.lineTitle + '变·' + target.name,
      base,
      target,
    };
  }
  return {
    order: 'No.' + base.code,
    name: base.name,
    upper: base.upper,
    lower: base.lower,
    bits: base.bits,
    moving: -1,
    tag: '本卦',
    base,
    target: base,
  };
}

let svgUid = 0;

function buildProceduralArtSVG(card, effHex) {
  const uid = 'art' + (++svgUid);
  const upC = KB.trigrams[effHex.upper].color;
  const loC = KB.trigrams[effHex.lower].color;
  const isLight = card.frame === 'qinghua' || card.frame === 'baimiao';
  const isDream = card.themeId === 'dreamcore' || card.styleId.includes('dreamcore');
  const isLacquer = card.frame === 'lacquer';

  if (isDream) {
    return \`<svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="dm_\${uid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#223a7a"/><stop offset="46%" stop-color="#d69bb4"/><stop offset="100%" stop-color="#194d66"/>
        </linearGradient>
      </defs>
      <rect width="300" height="420" fill="url(#dm_\${uid})"/>
      <ellipse cx="150" cy="148" rx="68" ry="68" fill="\${loC}" opacity="0.55"/>
      <path d="M55,330 L55,155 A95,95 0 0,1 245,155 L245,330 Z" fill="none" stroke="rgba(255,250,240,0.68)" stroke-width="2"/>
      <path d="M90,330 L90,175 A60,60 0 0,1 210,175 L210,330 Z" fill="rgba(18,35,68,0.36)" stroke="rgba(255,250,240,0.5)" stroke-width="1.2"/>
      <line x1="0" y1="265" x2="300" y2="265" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>
      <line x1="150" y1="265" x2="40" y2="350" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
      <line x1="150" y1="265" x2="260" y2="350" stroke="rgba(255,255,255,0.22)" stroke-width="1"/>
      <text x="150" y="182" text-anchor="middle" fill="#fff7ea" font-size="68" opacity="0.88">\${effHex.target.symbol}</text>
      <text x="150" y="232" text-anchor="middle" fill="#fff3e4" font-size="11" letter-spacing="3" opacity="0.8">DREAMCORE · 占位预览</text>
    </svg>\`;
  }
  if (isLacquer) {
    return \`<svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg">
      <rect width="150" height="420" fill="\${upC}" opacity="0.78"/>
      <rect x="150" width="150" height="420" fill="\${loC}" opacity="0.82"/>
      <rect width="300" height="420" fill="rgba(8,10,14,0.35)"/>
      <circle cx="150" cy="175" r="78" fill="#0d0e12" stroke="#E0B64F" stroke-width="2.5"/>
      <circle cx="150" cy="175" r="64" fill="none" stroke="#E0B64F" stroke-width="1" stroke-dasharray="6 4"/>
      <text x="150" y="200" text-anchor="middle" fill="#FFE69A" font-size="76">\${effHex.target.symbol}</text>
      <text x="150" y="286" text-anchor="middle" fill="#fff1c4" font-size="11" letter-spacing="3">LACQUER · 占位预览</text>
    </svg>\`;
  }
  if (isLight) {
    const bg = card.frame === 'qinghua' ? '#F3F7FD' : '#F4EEE1';
    const ink = card.frame === 'qinghua' ? '#1E4FA8' : '#2C241D';
    const acc = '#C83228';
    return \`<svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg">
      <rect width="300" height="420" fill="\${bg}"/>
      <circle cx="150" cy="172" r="84" fill="none" stroke="\${ink}" stroke-width="1.2" opacity="0.45"/>
      <circle cx="150" cy="172" r="68" fill="none" stroke="\${ink}" stroke-width="0.7" stroke-dasharray="4 4" opacity="0.5"/>
      <circle cx="204" cy="116" r="14" fill="\${acc}" opacity="0.85"/>
      <text x="150" y="198" text-anchor="middle" fill="\${ink}" font-size="78">\${effHex.target.symbol}</text>
      <text x="150" y="280" text-anchor="middle" fill="\${ink}" font-size="11" letter-spacing="3" opacity="0.72">\${card.styleId.toUpperCase()} · 占位预览</text>
    </svg>\`;
  }
  return \`<svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="dk_\${uid}" cx="50%" cy="42%" r="60%">
        <stop offset="0%" stop-color="\${upC}" stop-opacity="0.34"/>
        <stop offset="55%" stop-color="\${loC}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#07080d" stop-opacity="1"/>
      </radialGradient>
    </defs>
    <rect width="300" height="420" fill="#06070b"/>
    <rect width="300" height="420" fill="url(#dk_\${uid})"/>
    <path d="M35,175 A115,115 0 0,1 265,175" fill="none" stroke="#E6C36B" stroke-width="0.9" opacity="0.72"/>
    <circle cx="150" cy="175" r="72" fill="none" stroke="#E6C36B" stroke-width="1.2" opacity="0.65"/>
    <circle cx="150" cy="175" r="56" fill="none" stroke="\${loC}" stroke-width="1" stroke-dasharray="5 5" opacity="0.85"/>
    <text x="150" y="201" text-anchor="middle" fill="#F8E2A0" font-size="78">\${effHex.target.symbol}</text>
    <text x="150" y="284" text-anchor="middle" fill="#C9B277" font-size="10.5" letter-spacing="2.5">\${card.themeId.toUpperCase()} × \${card.styleId.toUpperCase()}</text>
  </svg>\`;
}

function buildHexLinesSVG(bitsStr, movingIdx, x, y, w, h, lineColor) {
  const step = h / 5;
  let out = '';
  for (let i = 0; i < 6; i++) {
    const cy = y + h - i * step;
    const isMoving = i === movingIdx;
    const fill = isMoving ? '#ff4f86' : (lineColor || '#FFE08A');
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

function buildFrontFrameSVG(frameType, effHex) {
  const uid = 'fr' + (++svgUid);
  const upCol = KB.trigrams[effHex.upper].color;
  const loCol = KB.trigrams[effHex.lower].color;
  const sub = \`\${effHex.order} · 上\${effHex.upper}下\${effHex.lower} · \${effHex.tag}\`;

  if (frameType === 'qinghua') {
    const lines = buildHexLinesSVG(effHex.bits, effHex.moving, 232, 355, 42, 34, '#1B4D9E');
    return \`<svg class="frame-svg" viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="p_\${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(244,248,253,0)"/><stop offset="34%" stop-color="rgba(244,248,253,0.92)"/><stop offset="100%" stop-color="rgba(242,247,253,0.99)"/></linearGradient></defs>
      <rect x="0" y="324" width="300" height="96" fill="url(#p_\${uid})"/>
      <line x1="22" y1="340" x2="278" y2="340" stroke="#1E4FA8" stroke-width="1.1"/>
      <text x="24" y="370" fill="#163E88" font-size="21" font-weight="bold" letter-spacing="3" font-family="KaiTi, STKaiti, serif">\${effHex.name}</text>
      <text x="25" y="391" fill="#4670B8" font-size="10" letter-spacing="1.2">\${sub}</text>
      <rect x="224" y="348" width="58" height="48" rx="6" fill="rgba(248,251,255,0.95)" stroke="#1E4FA8" stroke-width="1.1"/>
      \${lines}
      <rect x="7" y="7" width="286" height="406" rx="12" fill="none" stroke="#1E4FA8" stroke-width="2.4"/>
      <rect x="13" y="13" width="274" height="394" rx="8" fill="none" stroke="#3D6EC2" stroke-width="0.9" stroke-dasharray="10 4"/>
      <circle cx="22" cy="22" r="5" fill="#C9332B" stroke="#1E4FA8" stroke-width="1.3"/>
      <circle cx="278" cy="22" r="5" fill="#1E4FA8" stroke="#F4F8FD" stroke-width="1.3"/>
    </svg>\`;
  }
  if (frameType === 'baimiao') {
    const lines = buildHexLinesSVG(effHex.bits, effHex.moving, 232, 355, 42, 34, '#2C241D');
    return \`<svg class="frame-svg" viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="p_\${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(243,237,225,0)"/><stop offset="34%" stop-color="rgba(243,237,225,0.92)"/><stop offset="100%" stop-color="rgba(240,233,218,0.99)"/></linearGradient></defs>
      <rect x="0" y="324" width="300" height="96" fill="url(#p_\${uid})"/>
      <line x1="22" y1="340" x2="278" y2="340" stroke="#4A3F35" stroke-width="0.9"/>
      <text x="24" y="370" fill="#231D18" font-size="21" font-weight="bold" letter-spacing="3" font-family="KaiTi, STKaiti, serif">\${effHex.name}</text>
      <text x="25" y="391" fill="#7D4A3B" font-size="10" letter-spacing="1.2">\${sub}</text>
      <rect x="224" y="348" width="58" height="48" rx="3" fill="rgba(247,242,232,0.95)" stroke="#C63228" stroke-width="1.1"/>
      \${lines}
      <rect x="8" y="8" width="284" height="404" rx="4" fill="none" stroke="#3B332B" stroke-width="1.6"/>
      <rect x="13" y="13" width="274" height="394" rx="2" fill="none" stroke="#C63228" stroke-width="0.7" opacity="0.7"/>
      <rect x="19" y="19" width="22" height="22" rx="2" fill="#C63228"/>
      <text x="30" y="34.5" text-anchor="middle" fill="#FFF7EB" font-size="12" font-weight="bold" font-family="KaiTi, serif">\${effHex.upper}</text>
      <rect x="259" y="19" width="22" height="22" rx="2" fill="#2C241D"/>
      <text x="270" y="34.5" text-anchor="middle" fill="#FFF7EB" font-size="12" font-weight="bold" font-family="KaiTi, serif">\${effHex.lower}</text>
    </svg>\`;
  }
  const strokeMain = frameType === 'astral' ? '#8FD8FF' : frameType === 'lacquer' ? '#E0B64F' : '#E8C66D';
  const strokeW = frameType === 'blackgold' ? 1.5 : frameType === 'dunhuang' ? 4.2 : 2.6;
  const lines = buildHexLinesSVG(effHex.bits, effHex.moving, 232, 355, 42, 34, frameType === 'astral' ? '#D9F2FF' : '#FFE08A');
  return \`<svg class="frame-svg" viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="p_\${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(6,8,14,0)"/><stop offset="32%" stop-color="rgba(6,8,14,0.88)"/><stop offset="100%" stop-color="rgba(4,6,10,0.99)"/></linearGradient></defs>
    <rect x="0" y="324" width="300" height="96" fill="url(#p_\${uid})"/>
    <line x1="22" y1="340" x2="278" y2="340" stroke="\${strokeMain}" stroke-width="1" opacity="0.85"/>
    <text x="24" y="370" fill="#FFF2CA" font-size="21" font-weight="bold" letter-spacing="3" font-family="KaiTi, STKaiti, serif">\${effHex.name}</text>
    <text x="25" y="391" fill="#B9A77C" font-size="10" letter-spacing="1.2">\${sub}</text>
    <rect x="224" y="348" width="58" height="48" rx="5" fill="rgba(10,13,22,0.92)" stroke="\${strokeMain}" stroke-width="1.1"/>
    \${lines}
    <rect x="7" y="7" width="286" height="406" rx="\${frameType==='dunhuang'?5:11}" fill="none" stroke="\${strokeMain}" stroke-width="\${strokeW}"/>
    <rect x="13" y="13" width="274" height="394" rx="\${frameType==='dunhuang'?3:7}" fill="none" stroke="\${strokeMain}" stroke-width="0.7" opacity="0.72"/>
    <circle cx="22" cy="22" r="5" fill="\${upCol}" stroke="\${strokeMain}" stroke-width="1.4"/>
    <circle cx="278" cy="22" r="5" fill="\${upCol}" stroke="\${strokeMain}" stroke-width="1.4"/>
    <circle cx="22" cy="398" r="5" fill="\${loCol}" stroke="\${strokeMain}" stroke-width="1.4"/>
    <circle cx="278" cy="398" r="5" fill="\${loCol}" stroke="\${strokeMain}" stroke-width="1.4"/>
  </svg>\`;
}

function buildVectorBackSVG(backId) {
  const b = STYLES_REG.cardBacks.find(x => x.id === backId) || STYLES_REG.cardBacks[0];
  const isLight = b.tone === 'light';
  const bg = isLight ? '#F3EFE4' : '#090c14';
  const ink = isLight ? '#8C6B28' : (b.accent || '#E0B64F');
  return \`<svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;">
    <rect width="300" height="420" fill="\${bg}"/>
    <rect x="10" y="10" width="280" height="400" rx="12" fill="none" stroke="\${ink}" stroke-width="2.2"/>
    <rect x="18" y="18" width="264" height="384" rx="8" fill="none" stroke="\${ink}" stroke-width="0.8" stroke-dasharray="6 4"/>
    <circle cx="150" cy="210" r="88" fill="none" stroke="\${ink}" stroke-width="1.4"/>
    <circle cx="150" cy="210" r="64" fill="none" stroke="\${ink}" stroke-width="0.9" stroke-dasharray="4 5"/>
    <polygon points="150,112 218,210 150,308 82,210" fill="none" stroke="\${ink}" stroke-width="1.1" opacity="0.7"/>
    <circle cx="150" cy="210" r="18" fill="none" stroke="\${ink}" stroke-width="1.8"/>
    <text x="150" y="216" text-anchor="middle" fill="\${ink}" font-size="18" font-family="KaiTi, serif">易</text>
    <text x="150" y="384" text-anchor="middle" fill="\${ink}" font-size="11" letter-spacing="4" font-family="KaiTi, serif">\${b.name}</text>
  </svg>\`;
}

function createCardElement(card) {
  const effHex = getEffectiveHex(card);
  const foil = foilOverride === 'auto' ? (card.foil || 'gold') : foilOverride;
  const frame = frameOverride === 'auto' ? (card.frame || 'blackgold') : frameOverride;
  const isFlipped = flippedSet.has(card.uid);

  const slot = document.createElement('div');
  slot.className = 'card-slot';
  const artHtml = card.image
    ? \`<img src="\${card.image}" alt="\${card.title}" />\`
    : buildProceduralArtSVG(card, effHex);

  slot.innerHTML = \`
    <div class="card-meta">
      <strong>\${card.title}</strong>
      <span class="badge \${card.locked ? 'locked' : ''}">\${card.locked ? '已锁定' : (card.rarity || 'DEMO')}</span>
    </div>
    <div class="card-scene foil-\${foil}" data-uid="\${card.uid}">
      <div class="card-3d \${isFlipped ? 'flipped' : ''}">
        <div class="card-face card-front">
          <div class="art-layer">\${artHtml}</div>
          \${buildFrontFrameSVG(frame, effHex)}
          <div class="foil-layer"></div>
          <div class="glare-layer"></div>
        </div>
        <div class="card-face card-back">
          \${buildVectorBackSVG(card.back)}
          <div class="glare-layer"></div>
        </div>
      </div>
    </div>
    <div class="card-actions">
      <button class="pill" data-inspect="\${card.uid}">🔍 易理考据 &amp; 6 动爻变卦</button>
    </div>
    <div class="card-note">\${card.note || card.subtitle || ''}</div>
  \`;

  const scene = slot.querySelector('.card-scene');
  const c3d = slot.querySelector('.card-3d');

  scene.addEventListener('mousemove', e => {
    const r = scene.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    const dx = px - 0.5;
    const dy = py - 0.5;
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

  slot.querySelector('[data-inspect]').onclick = (e) => {
    e.stopPropagation();
    openInspector(card.uid);
  };

  return slot;
}

function openInspector(uid) {
  inspectedUid = uid;
  const card = MANIFEST.cards.find(c => c.uid === uid);
  if (!card) return;
  const h = HEX_BY_ID[card.hexId];
  const mIdx = typeof movingLineByUid[uid] === 'number' ? movingLineByUid[uid] : -1;

  document.getElementById('inspTitle').textContent =
    \`No.\${h.code} \${h.name} \${h.symbol}（上\${h.upper}下\${h.lower} · \${h.deep.palace}）—— 双层知识库与 6 动爻实时演算\`;

  const yaoBox = document.getElementById('inspYaoBtns');
  yaoBox.innerHTML = '';
  const mkBtn = (label, idx) => {
    const b = document.createElement('button');
    b.className = 'pill' + (mIdx === idx ? ' active' : '');
    b.textContent = label;
    b.onclick = () => { movingLineByUid[uid] = idx; renderStage(); openInspector(uid); };
    yaoBox.appendChild(b);
  };
  mkBtn('本卦·' + h.name, -1);
  h.deep.movingLines.forEach(ml => mkBtn(ml.lineTitle + '→' + ml.toName, ml.lineIndex));

  const m = h.brief.motifs;
  document.getElementById('inspBody').innerHTML = \`
    <div class="insp-box">
      <h4>表层 · 快速跨题材取材卡（Brief）</h4>
      <div><strong>卦魂：</strong>\${h.brief.essence}</div>
      <div><strong>人物意象：</strong>\${m.character}</div>
      <div><strong>瑞兽意象：</strong>\${m.creature}</div>
      <div><strong>器物意象：</strong>\${m.artifact}</div>
      <div><strong>梦核意象：</strong>\${m.dreamcore}</div>
      <div><strong>抽象符号：</strong>\${m.abstract}</div>
    </div>
    <div class="insp-box">
      <h4>深层 · 易理考据与数学推导（Deep Lore）</h4>
      <div><strong>八宫与五行：</strong>\${h.deep.palace}（宫属\${h.deep.palaceElement}）｜\${h.deep.elementRelation}</div>
      <div><strong>自下而上六爻：</strong><code>\${h.bits}</code></div>
      <div><strong>错卦（全反）：</strong>No.\${h.deep.opposite.id} \${h.deep.opposite.name} \${h.deep.opposite.symbol}</div>
      <div><strong>综卦（倒置）：</strong>No.\${h.deep.inverted.id} \${h.deep.inverted.name} \${h.deep.inverted.symbol}</div>
      <div><strong>互卦（内蕴）：</strong>No.\${h.deep.nuclear.id} \${h.deep.nuclear.name} \${h.deep.nuclear.symbol}</div>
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
      const cards = MANIFEST.cards.filter(c => c.hexId === h.id);
      const hasLocked = cards.some(c => c.locked);
      const cell = document.createElement('div');
      cell.className = 'm-cell' + (hasLocked ? ' is-locked' : cards.length ? ' has-card' : '');
      cell.innerHTML = \`
        <div style="display:flex;justify-content:space-between;color:#98a6c4;"><span>No.\${h.code}</span><span style="font-size:16px;color:var(--gold-hi);">\${h.symbol}</span></div>
        <div style="font-size:13px;font-weight:bold;margin:3px 0;">\${h.name}</div>
        <div style="color:#a9b6d0;">\${hasLocked ? '✅ 已锁定(' + cards.length + ')' : cards.length ? '🧪 草案(' + cards.length + ')' : '待探索'}</div>
      \`;
      grid.appendChild(cell);
    });
    root.appendChild(grid);
    return;
  }

  if (currentMode === 'fan') {
    const stage = document.createElement('div');
    stage.className = 'fan-stage';
    const cards = MANIFEST.cards;
    const mid = (cards.length - 1) / 2;
    cards.forEach((c, idx) => {
      const item = document.createElement('div');
      item.className = 'fan-item';
      const offset = idx - mid;
      const angle = offset * 9.5;
      const tx = offset * 108;
      const ty = Math.abs(offset) * Math.abs(offset) * 11;
      const baseTransform = \`translateX(\${tx}px) translateY(\${ty}px) rotate(\${angle}deg)\`;
      item.style.transform = baseTransform;
      item.style.zIndex = String(10 + idx);
      item.addEventListener('mouseenter', () => {
        item.style.transform = \`translateX(\${tx}px) translateY(\${ty - 42}px) rotate(0deg) scale(1.06)\`;
      });
      item.addEventListener('mouseleave', () => {
        item.style.transform = baseTransform;
      });
      item.appendChild(createCardElement(c));
      stage.appendChild(item);
    });
    root.appendChild(stage);
    return;
  }

  if (currentMode === 'gacha') {
    const cards = lastDrawnUids.map(uid => MANIFEST.cards.find(c => c.uid === uid)).filter(Boolean);
    if (!cards.length) {
      root.innerHTML = '<div style="text-align:center;padding:56px 20px;color:#aeb9d4;border:1px dashed var(--border);border-radius:12px;">点击右上角金色 <strong>「✦ 防重复模拟三连抽」</strong> 或 <strong>「🎴 抽 1 张起卦」</strong>，体验无放回牌堆逐张翻牌！</div>';
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'gallery ' + (cards.length === 3 ? 'gacha-3' : '');
    cards.forEach(c => grid.appendChild(createCardElement(c)));
    root.appendChild(grid);
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'gallery';
  MANIFEST.cards.forEach(c => grid.appendChild(createCardElement(c)));
  root.appendChild(grid);
}

function drawWithoutReplacement(count) {
  if (!remainingUids.length) return;
  const take = Math.min(count, remainingUids.length);
  const picked = remainingUids.splice(0, take);
  drawnHistory.push(...picked);
  lastDrawnUids = picked;
  currentMode = 'gacha';
  document.querySelectorAll('#modeBtns .pill').forEach(p => p.classList.toggle('active', p.dataset.mode === 'gacha'));

  // Start drawn cards face-down, then reveal 1-by-1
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

document.getElementById('draw3Btn').onclick = () => drawWithoutReplacement(3);
document.getElementById('draw1Btn').onclick = () => drawWithoutReplacement(1);
document.getElementById('reshuffleBtn').onclick = () => { resetDeck(); if (currentMode === 'gacha') renderStage(); };
document.getElementById('flipAllBtn').onclick = () => {
  const list = currentMode === 'gacha'
    ? lastDrawnUids
    : MANIFEST.cards.map(c => c.uid);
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
document.getElementById('foilBtns').onclick = e => {
  const b = e.target.closest('[data-foil]');
  if (!b) return;
  foilOverride = b.dataset.foil;
  document.querySelectorAll('#foilBtns .pill').forEach(p => p.classList.toggle('active', p === b));
  renderStage();
};
document.getElementById('frameBtns').onclick = e => {
  const b = e.target.closest('[data-frame]');
  if (!b) return;
  frameOverride = b.dataset.frame;
  document.querySelectorAll('#frameBtns .pill').forEach(p => p.classList.toggle('active', p === b));
  renderStage();
};

resetDeck();
renderStage();
</script>
</body>
</html>`;

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Built ${outPath} cleanly (${normalizedManifest.cards.length} cards, 5 holo/parallax modes, fan hand, no-repeat deck draw)!`);
