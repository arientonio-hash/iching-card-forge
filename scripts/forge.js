#!/usr/bin/env node
/**
 * I-Ching Card Forge CLI (forge.js · V2)
 * Zero-dependency AI-to-AI & Human command-line engine for decoupled 64-Hexagram card production.
 *
 * Commands:
 *   init-art-bible --out <ART_BIBLE.md> --title "..." [--theme "..."] [--style "..."] ...
 *   confirm-art-bible --art-bible <ART_BIBLE.md> --dir <projectFolder>   (approves Phase 0 AND synchronously spawns the clean zero-rebuild workbench!)
 *   init-workbench --dir <folder> [--title "..."] [--desc "..."]
 *   init-deck --out <path> [--title "..."] [--desc "..."]
 *   query [id|name] [--mode brief|deep|all]
 *   search-style [keyword]
 *   add-style --id <id> --name <name> --medium <...> --palette <...> --composition <...> --linework <...> [--tags a,b] [--foil gold]
 *   add-theme --id <id> --name <name> --rule <...> [--tags a,b] [--motif abstract]
 *   compose --hex <id|name> [--theme <id>|--custom-theme "..."] [--style <id>|--custom-style "..."] [--depth brief|deep] [--manifest <path>] [--art-bible <ART_BIBLE.md>]
 *   compose-back [--style <id>|--custom-style "..."] [--motif "..."] [--tone dark|light] [--art-bible <ART_BIBLE.md>]
 *   register-back --manifest <path> --id <id> --name <name> [--image <path>] [--style <id>] [--tone dark|light] [--bg <hex>] [--primary <hex>] [--secondary <hex>] [--pattern astrolabe|arch|geometric|seal|minimal] [--set-default]
 *   register-card --manifest <path> --hex <id|name> --theme <id> --style <id> [--image <path>] [--title ...] [--frame-spec '<json>'] [--foil ...] [--back <id>] [--rarity ...] [--prompt ...] [--engine ...] [--lock] [--force]
 *   export --manifest <path> --target game-layered|prompt-pack --out <dir>
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const KNOWLEDGE_PATH = path.join(ROOT, 'knowledge', 'iching_64.json');
const STYLES_PATH = path.join(ROOT, 'styles', 'styles_registry.json');
const THEMES_PATH = path.join(ROOT, 'styles', 'themes_registry.json');

function loadJSON(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function saveJSON(p, data) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Writes deck.json AND its companion deck.js right beside it so the static workbench HTML
 * works live with ZERO HTML rebuilds on both file:// offline browsers and http(s) servers!
 */
function saveDeckManifest(mfPath, data) {
  saveJSON(mfPath, data);
  const jsPath = path.join(path.dirname(mfPath), path.basename(mfPath, '.json') + '.js');
  const jsContent = '// Auto-synced by forge.js — reload browser to see new cards with ZERO HTML rebuild!\nwindow.__ICHING_DECK__ = ' + JSON.stringify(data, null, 2) + ';\n';
  fs.writeFileSync(jsPath, jsContent, 'utf8');
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok.startsWith('--')) {
      const key = tok.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) args[key] = true;
      else { args[key] = next; i++; }
    } else {
      args._.push(tok);
    }
  }
  return args;
}

function findHexagram(kb, query) {
  const q = String(query || '').trim();
  if (!q) return null;
  const num = parseInt(q, 10);
  if (!Number.isNaN(num) && num >= 1 && num <= 64) {
    return kb.hexagrams.find(h => h.id === num) || null;
  }
  return kb.hexagrams.find(h => h.name === q) || kb.hexagrams.find(h => h.name.includes(q)) || null;
}

/**
 * Dynamically derives a parametric frameSpec & backSpec from style text + hexagram trigram content.
 * No hardcoded style names required: analyzes lighting tone, geometry keywords, and hexagram palette!
 */
function deriveDynamicSpecs(styleText, hex) {
  const text = String(styleText || '').toLowerCase();
  const upCol = hex ? hex.brief.palette.upper : '#DFC074';
  const loCol = hex ? hex.brief.palette.lower : '#1E4FA8';

  const isLight = /月白|宣纸|白描|水彩|素雅|浅色|青花|瓷釉|米白|留白.*白|象牙白|ivory|light|paper|porcelain/.test(text);
  const isDream = /梦核|阈限|玻璃|透明|柔焦|胶片|霓虹|星云|dreamcore|liminal|glass|vapor|y2k/.test(text);
  const isGraphic = /极简|包豪斯|海报|漆画|木刻|几何|赛博|像素|平面|bauhaus|flat|cyber|pixel|lacquer|sharp/.test(text);
  const isEngraved = /黑金|烫金|线雕|版画|蚀刻|铜版|藏书票|engrav|gold|etch/.test(text);

  let shape = 'rounded';
  let borderStyle = 'double';
  let cornerMotif = 'gem';
  let topEmblem = 'ring';
  let fontStyle = 'serif';
  let plateTone = isLight ? 'light' : 'dark';
  let pattern = 'astrolabe';

  if (isDream) {
    shape = 'arch';
    borderStyle = 'hairline';
    plateTone = 'frosted';
    cornerMotif = 'star';
    topEmblem = 'crescent';
    fontStyle = 'sans';
    pattern = 'arch';
  } else if (isGraphic) {
    shape = 'chamfered';
    borderStyle = 'bold-double';
    cornerMotif = 'bracket';
    topEmblem = 'none';
    fontStyle = 'sans';
    pattern = 'geometric';
  } else if (isEngraved) {
    shape = 'double-fine';
    borderStyle = 'hairline';
    cornerMotif = 'dot';
    topEmblem = 'star';
    fontStyle = 'serif';
    pattern = 'minimal';
  } else if (isLight) {
    shape = 'rounded';
    borderStyle = 'double';
    cornerMotif = 'seal';
    topEmblem = 'none';
    fontStyle = 'serif';
    pattern = 'seal';
  }

  const primaryColor = isLight
    ? (upCol === '#F3EFE6' ? '#1E4FA8' : upCol)
    : (isDream ? '#9BE7FF' : '#E8C66D');
  const secondaryColor = loCol;

  const frameSpec = {
    shape,
    borderStyle,
    primaryColor,
    secondaryColor,
    plateTone,
    plateBg: plateTone === 'light'
      ? 'rgba(246,242,233,0.92)'
      : plateTone === 'frosted'
        ? 'rgba(18,26,48,0.72)'
        : 'rgba(8,10,16,0.90)',
    titleColor: plateTone === 'light' ? '#1E1B18' : '#FFF4D4',
    subtitleColor: plateTone === 'light' ? '#6D5B47' : '#B9A77C',
    lineColor: plateTone === 'light' ? primaryColor : '#FFE08A',
    movingLineColor: '#FF4F86',
    cornerMotif,
    topEmblem,
    fontStyle,
  };

  const backSpec = {
    tone: isLight ? 'light' : 'dark',
    bgColor: isLight ? '#F4EFE4' : (isDream ? '#121D36' : '#080B12'),
    primaryColor,
    secondaryColor,
    pattern,
    centerGlyph: '易',
  };

  return { frameSpec, backSpec };
}

function cmdInitArtBible(args) {
  const stylesReg = loadJSON(STYLES_PATH);
  const themesReg = loadJSON(THEMES_PATH);
  const out = path.resolve(args.out || 'ART_BIBLE.md');
  const title = args.title || '未命名 64 卦卡组 · 美术执行文档';

  const styleObj = args.style ? stylesReg.styles.find(s => s.id === args.style) : null;
  const themeObj = args.theme ? themesReg.themes.find(t => t.id === args.theme) : null;

  const styleName = styleObj ? styleObj.name : (args.style || '（待与用户对齐确认：自定义自然语言风格）');
  const themeName = themeObj ? themeObj.name : (args.theme || '（待与用户对齐确认：自定义题材方向）');
  const medium = args.medium || (styleObj ? styleObj.medium : '（请明确物理媒介与材质肌理，如哑光黑卡铜版线雕 / 35mm 梦核胶片 / 亚麻布厚涂油画）');
  const palette = args.palette || (styleObj ? styleObj.palette : '（请明确底色、留白比例与最多几处主点彩，如何呼应本卦上下卦色相）');
  const composition = args.composition || (styleObj ? styleObj.composition : '（请明确主体占比、视角镜头、顶部呼吸区与底部铭牌留白）');
  const linework = args.linework || (styleObj ? styleObj.linework : '（请明确线条粗细、笔触颗粒与光影克制度）');
  const backMotif = args['back-motif'] || '与正面共享同一套材质与色彩 DNA 的 3:4 绝对对称中心图腾/星盘/空间拱门';
  const taboos = args.taboos || '严禁在画面内画文字/汉字/数字/死边框/六爻线；严禁廉价塑料 3D 光晕；禁止跨风格 i2i 滤镜垫图；人物类默认端庄得体剪裁；禁止覆盖 deck.json 中 locked: true 的已锁定资产';

  const realStyleSignals = [
    styleObj ? `${styleObj.name} ${styleObj.medium} ${styleObj.palette}` : (args.style || ''),
    args.medium || '',
    args.palette || '',
    themeObj ? themeObj.name : (args.theme || ''),
  ].join(' ');
  const { frameSpec, backSpec } = deriveDynamicSpecs(realStyleSignals, null);

  const md = `# 《${title}》美术执行文档（Art Bible）

> **状态**：\`DRAFT — 待用户确认（未确认前严禁调用生图引擎）\`
> **创建日期**：${new Date().toISOString().slice(0, 10)}
> **核心铁律**：后续 64 卦无论分多少轮、由哪个智能体续画，**每次生图前必读本文件**，确保全套卡面、动态边框与统一牌背视觉语言 100% 统一。

---

## 一、卡组定位与题材宣言
- **卡组名称**：${title}
- **表现题材（Theme）**：${themeName}
- **美学风格（Style）**：${styleName}
- **世界观与情绪基调**：${args.mood || '（由智能体结合用户对话补全 1~2 句核心氛围定位）'}

---

## 二、5 维视觉圣经（所有 64 卦强制遵循）
1. **基底媒介（Medium）**：${medium}
2. **色彩与留白（Palette & Negative Space）**：${palette}
3. **构图与镜头（Composition）**：${composition}
4. **线条与光影肌理（Linework & Lighting）**：${linework}
5. **上下卦色彩呼应原则**：每卦主体局部点彩或氛围光须呼应 \`knowledge/iching_64.json\` 中本卦上卦与下卦的象征色相。

---

## 三、64 卦防撞车主体规划
- **核心原则**：64 张卡必须「一卦一独特视觉主体/动势」，绝不出现 64 张雷同姿势或单一动物。
- **品类轮换策略**（按本题材自定义调整）：
  - 若为人物题材：严格区分动势、视角、器物与服饰剪裁，拒绝正面站桩。
  - 若为非人物题材：按「生灵瑞兽 / 礼器圣物 / 空间建筑 / 天象奇观 / 抽象符号」多品类错峰分布。
  - 每画新卦前必须先执行 \`node scripts/forge.js query <卦号> --mode all\` 取材。

---

## 四、配套动态边框（\`frameSpec\`）与统一牌背规范
### 4.1 动态 SVG 边框参数（随本风格定制）
\`\`\`json
${JSON.stringify(frameSpec, null, 2)}
\`\`\`

### 4.2 同风格统一牌背规范（\`compose-back\` 母本）
- **核心对称意象**：${backMotif}
- **风格统一要求**：与正面卡保持完全一致的底色、笔触/颗粒、主辅色与光影质感，3:4 绝对对称、零文字、零人物头像。
\`\`\`json
${JSON.stringify(backSpec, null, 2)}
\`\`\`

---

## 五、绝对红线（视觉禁忌清单）
- ${taboos.split(/[；;]/).map(s => s.trim()).filter(Boolean).join('\n- ')}

---

## 六、联网考据与资料来源（Verified Web Research & Sources）
- **本地静态底库**：\`knowledge/iching_64.json\`（锁死 64 卦准确卦序、上下卦、六爻二进制与 384 条动爻变卦）
- **风格/画派/文物联网查证记录**（由智能体在立项时填入已交叉核验的权威参考要点与来源链接；若离线环境则注明使用本地库）：
  - （待智能体按本次题材与风格自动联网查证后补充）

---

## 七、分阶段放行门禁（Checklist）
- [ ] **Phase 0（开画总闸）**：本《美术执行文档》已由用户审阅并明确确认（勾选 \`[x]\` 后方可进入 Phase 1）
- [ ] **Phase 1（单卡 + 统一牌背盲测）**：已生成 1 张代表卦正面样卡 + 1 张同风格统一牌背，经视觉验货通过，微调项已回写本文档
- [ ] **Phase 2（跨主体统一性验证）**：已额外测试 3 个不同主体的卦象，确认 64 卦不撞脸且一眼同套
- [ ] **Phase 3（批量量产 & 防重绘锁定）**：按批次生图、入库 \`deck.json\` 并标记 \`locked: true\`，同步更新工作台
`;

  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, md, 'utf8');
  console.log(JSON.stringify({ ok: true, path: out, approved: false, frameSpec, backSpec, nextStep: '请完善文档细节并交给用户确认，确认后将 Phase 0 勾选为 [x] 再开始生图。' }, null, 2));
}

function checkArtBibleStatus(biblePath) {
  if (!biblePath) return null;
  const abs = path.resolve(biblePath);
  if (!fs.existsSync(abs)) {
    return { exists: false, approved: false, warning: `ART_BIBLE_MISSING: File not found at ${abs}. Run forge.js init-art-bible first!` };
  }
  const text = fs.readFileSync(abs, 'utf8');
  const approved = /\[x\]\s*\*\*Phase 0/i.test(text);
  return {
    exists: true,
    path: abs,
    approved,
    warning: approved ? null : `ART_BIBLE_UNAPPROVED: ${path.basename(abs)} has not been approved by the user yet (Phase 0 checkbox is unchecked). Confirm the Art Bible with the user before generating images!`,
  };
}

function cmdConfirmArtBible(args) {
  if (!args['art-bible']) {
    console.error(JSON.stringify({ ok: false, error: 'Required: --art-bible <ART_BIBLE.md> [--dir <workbenchDir>] [--suite-id <id>]' }));
    process.exit(1);
  }
  const biblePath = path.resolve(args['art-bible']);
  if (!fs.existsSync(biblePath)) {
    console.error(JSON.stringify({ ok: false, error: `Art Bible not found: ${biblePath}` }));
    process.exit(1);
  }

  let md = fs.readFileSync(biblePath, 'utf8');
  md = md.replace(/- \[ \] \*\*Phase 0/, '- [x] **Phase 0');
  md = md.replace(/`DRAFT — 待用户确认（未确认前严禁调用生图引擎）`/, '`APPROVED — 已确认并同步入驻统一工作台`');
  fs.writeFileSync(biblePath, md, 'utf8');

  // Parse title, style name, frameSpec & backSpec JSON blocks from the confirmed Art Bible
  const titleMatch = md.match(/^#\s*《(.+?)》/m);
  const styleLineMatch = md.match(/-\s*\*\*美学风格（Style）\*\*：(.+)/);
  const title = args.title || (titleMatch ? titleMatch[1] : '自定义风格');
  const styleLabel = args['suite-name'] || (styleLineMatch ? styleLineMatch[1].trim() : title);
  const suiteId = (args['suite-id'] || title)
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || ('suite-' + Date.now());

  const jsonBlocks = [...md.matchAll(/```json\s*([\s\S]*?)```/g)].map(m => {
    try { return JSON.parse(m[1]); } catch { return null; }
  }).filter(Boolean);
  const frameSpec = jsonBlocks[0] || null;
  const backSpec = jsonBlocks[1] || null;

  const targetDir = path.resolve(args.dir || path.dirname(biblePath));
  fs.mkdirSync(targetDir, { recursive: true });
  const deckPath = path.join(targetDir, 'deck.json');
  const htmlDest = path.join(targetDir, args.html || 'index.html');

  // APPEND/MERGE into the SINGLE unified workbench deck (never wipe existing styles or cards!)
  const deck = fs.existsSync(deckPath)
    ? loadJSON(deckPath)
    : {
        schemaVersion: '2.1.0',
        deckId: path.basename(targetDir).toLowerCase().replace(/[^a-z0-9-_]/g, '-') || 'iching-workbench',
        title: 'I-Ching Card Forge · 多风格统一防重复抽卡工作台',
        description: '同一个工作台按风格自动分类收纳所有套系：新增风格确认规范后自动追加分类，零重建实时刷新。',
        defaultBack: '',
        defaultFoil: 'matte',
        suites: [],
        cardBacks: [],
        cards: [],
      };

  if (!Array.isArray(deck.suites)) deck.suites = [];
  if (!Array.isArray(deck.cardBacks)) deck.cardBacks = [];
  if (!Array.isArray(deck.cards)) deck.cards = [];

  const backId = `back_${suiteId}`;
  if (backSpec) {
    const bEntry = { id: backId, name: `${title} · 统一牌背`, suiteId, styleId: suiteId, image: '', backSpec };
    const bIdx = deck.cardBacks.findIndex(b => b.id === backId);
    if (bIdx >= 0) deck.cardBacks[bIdx] = { ...deck.cardBacks[bIdx], ...bEntry, image: deck.cardBacks[bIdx].image || '' };
    else deck.cardBacks.push(bEntry);
    if (!deck.defaultBack) deck.defaultBack = backId;
  }

  const suiteEntry = {
    id: suiteId,
    name: title,
    styleLabel,
    artBible: path.relative(targetDir, biblePath).replace(/\\/g, '/'),
    defaultBack: backSpec ? backId : '',
    frameSpec: frameSpec || undefined,
  };
  const sIdx = deck.suites.findIndex(s => s.id === suiteId);
  if (sIdx >= 0) deck.suites[sIdx] = suiteEntry;
  else deck.suites.push(suiteEntry);

  saveDeckManifest(deckPath, deck);

  // Spawn the single static workbench HTML ONLY if it does not exist yet!
  let workbenchCreatedNow = false;
  const templateHtml = path.join(ROOT, 'index.html');
  if (!fs.existsSync(htmlDest) && fs.existsSync(templateHtml) && path.resolve(templateHtml) !== path.resolve(htmlDest)) {
    fs.copyFileSync(templateHtml, htmlDest);
    workbenchCreatedNow = true;
  }

  console.log(JSON.stringify({
    ok: true,
    approved: true,
    workbenchCreatedNow,
    totalSuitesInWorkbench: deck.suites.length,
    suite: suiteEntry,
    workbenchHtml: htmlDest,
    manifest: deckPath,
    nextStep: workbenchCreatedNow
      ? '首次确认美术规范：已同步建立统一工作台并创建首个风格分类！后续新增风格将自动追加到同一工作台。'
      : '新风格规范已确认并自动追加为同一工作台的新风格分类！无需重建工作台，浏览器点「↻ 刷新卡池」即可看到新分类。',
  }, null, 2));
}

function cmdInitDeck(args) {
  const out = path.resolve(args.out || 'deck.json');
  const deck = {
    schemaVersion: '2.0.0',
    deckId: path.basename(out, '.json').toLowerCase().replace(/[^a-z0-9-_]/g, '-'),
    title: args.title || 'I-Ching Card Forge · 自定义 64 卦工作台',
    description: args.desc || '干净空白卡组：新增风格与卡牌实时生效，无需重建工作台页面。',
    defaultBack: '',
    defaultFoil: 'matte',
    cardBacks: [],
    cards: [],
  };
  saveDeckManifest(out, deck);
  console.log(JSON.stringify({ ok: true, path: out, jsCompanion: path.join(path.dirname(out), path.basename(out, '.json') + '.js'), deck }, null, 2));
}

function cmdInitWorkbench(args) {
  const targetDir = path.resolve(args.dir || '.');
  fs.mkdirSync(targetDir, { recursive: true });
  const deckPath = path.join(targetDir, 'deck.json');
  if (!fs.existsSync(deckPath) || args.force) {
    const deck = {
      schemaVersion: '2.0.0',
      deckId: path.basename(targetDir).toLowerCase().replace(/[^a-z0-9-_]/g, '-') || 'custom-deck',
      title: args.title || 'I-Ching Card Forge · 开放式防重复抽卡工作台',
      description: args.desc || '干净零预设自由工作台：新增风格图后自动同步 deck.json / deck.js，浏览器直接刷新即见，无需重建网页。',
      defaultBack: '',
      defaultFoil: 'matte',
      cardBacks: [],
      cards: [],
    };
    saveDeckManifest(deckPath, deck);
  }
  const htmlDest = path.join(targetDir, args.html || 'index.html');
  const templateHtml = path.join(ROOT, 'index.html');
  if (fs.existsSync(templateHtml) && path.resolve(templateHtml) !== path.resolve(htmlDest)) {
    fs.copyFileSync(templateHtml, htmlDest);
  }
  console.log(JSON.stringify({
    ok: true,
    dir: targetDir,
    workbenchHtml: htmlDest,
    manifest: deckPath,
    note: '一次性搭建完成！后续新增任何风格或卡牌只需 register-card / register-back 更新 deck.json，浏览器点「刷新卡池」或按 F5 即刻生效，绝无需重建 HTML！',
  }, null, 2));
}

function cmdQuery(args) {
  const kb = loadJSON(KNOWLEDGE_PATH);
  const target = args._[1] || args.hex;
  if (!target) {
    console.log(JSON.stringify({
      ok: true,
      count: kb.hexagrams.length,
      hexagrams: kb.hexagrams.map(h => ({ id: h.id, code: h.code, name: h.name, symbol: h.symbol, upper: h.upper, lower: h.lower, bits: h.bits })),
    }, null, 2));
    return;
  }
  const h = findHexagram(kb, target);
  if (!h) {
    console.error(JSON.stringify({ ok: false, error: `Hexagram not found: ${target}` }));
    process.exit(1);
  }
  const mode = args.mode || 'all';
  const result = { id: h.id, code: h.code, name: h.name, symbol: h.symbol, upper: h.upper, lower: h.lower, bits: h.bits, isPure: h.isPure };
  if (mode === 'brief' || mode === 'all') result.brief = h.brief;
  if (mode === 'deep' || mode === 'all') result.deep = h.deep;
  console.log(JSON.stringify({ ok: true, mode, hexagram: result }, null, 2));
}

function cmdSearchStyle(args) {
  const stylesReg = loadJSON(STYLES_PATH);
  const themesReg = loadJSON(THEMES_PATH);
  const kw = String(args._[1] || args.q || '').trim().toLowerCase();
  const matchObj = (obj) => {
    if (!kw) return true;
    const hay = [obj.id, obj.name, ...(obj.tags || []), obj.medium || '', obj.palette || '', obj.subjectRule || ''].join(' ').toLowerCase();
    return hay.includes(kw);
  };
  console.log(JSON.stringify({
    ok: true,
    keyword: kw || '(all)',
    matchedStyles: stylesReg.styles.filter(matchObj).map(s => ({
      id: s.id, name: s.name, tags: s.tags, medium: s.medium, palette: s.palette,
    })),
    matchedThemes: themesReg.themes.filter(matchObj).map(t => ({
      id: t.id, name: t.name, tags: t.tags, motifKey: t.motifKey,
    })),
    hint: '以上仅为可选参考种子，工作台绝不绑定固定风格。可直接用 --custom-style / --custom-theme 传入任意自然语言，CLI 会自动生成配套动态 frameSpec 与统一风格牌背提示词。',
  }, null, 2));
}

function cmdAddStyle(args) {
  const required = ['id', 'name', 'medium', 'palette', 'composition', 'linework'];
  const missing = required.filter(k => !args[k]);
  if (missing.length) {
    console.error(JSON.stringify({ ok: false, error: 'Missing required flags: ' + missing.map(m => '--' + m).join(', ') }));
    process.exit(1);
  }
  const reg = loadJSON(STYLES_PATH);
  const entry = {
    id: String(args.id).trim(),
    name: String(args.name).trim(),
    tags: args.tags ? String(args.tags).split(',').map(s => s.trim()).filter(Boolean) : [String(args.name).trim()],
    medium: String(args.medium).trim(),
    palette: String(args.palette).trim(),
    composition: String(args.composition).trim(),
    linework: String(args.linework).trim(),
    defaultFoil: args.foil || 'matte',
  };
  const idx = reg.styles.findIndex(s => s.id === entry.id);
  if (idx >= 0) reg.styles[idx] = entry;
  else reg.styles.push(entry);
  saveJSON(STYLES_PATH, reg);
  console.log(JSON.stringify({ ok: true, action: idx >= 0 ? 'updated' : 'added', style: entry }, null, 2));
}

function cmdAddTheme(args) {
  if (!args.id || !args.name || !args.rule) {
    console.error(JSON.stringify({ ok: false, error: 'Required: --id --name --rule' }));
    process.exit(1);
  }
  const reg = loadJSON(THEMES_PATH);
  const entry = {
    id: String(args.id).trim(),
    name: String(args.name).trim(),
    tags: args.tags ? String(args.tags).split(',').map(s => s.trim()).filter(Boolean) : [String(args.name).trim()],
    motifKey: args.motif || 'abstract',
    subjectRule: String(args.rule).trim(),
  };
  const idx = reg.themes.findIndex(t => t.id === entry.id);
  if (idx >= 0) reg.themes[idx] = entry;
  else reg.themes.push(entry);
  saveJSON(THEMES_PATH, reg);
  console.log(JSON.stringify({ ok: true, action: idx >= 0 ? 'updated' : 'added', theme: entry }, null, 2));
}

function cmdCompose(args) {
  const kb = loadJSON(KNOWLEDGE_PATH);
  const stylesReg = loadJSON(STYLES_PATH);
  const themesReg = loadJSON(THEMES_PATH);

  const h = findHexagram(kb, args.hex || args._[1]);
  if (!h) {
    console.error(JSON.stringify({ ok: false, error: 'Please specify a valid --hex <1..64 or 卦名>' }));
    process.exit(1);
  }

  const themeObj = args.theme ? themesReg.themes.find(t => t.id === args.theme) : null;
  const styleObj = args.style ? stylesReg.styles.find(s => s.id === args.style) : null;
  const customTheme = args['custom-theme'] ? String(args['custom-theme']).trim() : '';
  const customStyle = args['custom-style'] ? String(args['custom-style']).trim() : '';

  if (!themeObj && !customTheme) {
    console.error(JSON.stringify({ ok: false, error: 'Provide either --theme <id> or --custom-theme "<natural language>"' }));
    process.exit(1);
  }
  if (!styleObj && !customStyle) {
    console.error(JSON.stringify({ ok: false, error: 'Provide either --style <id> or --custom-style "<natural language>"' }));
    process.exit(1);
  }

  let lockWarning = null;
  if (args.manifest && fs.existsSync(args.manifest)) {
    const mf = loadJSON(args.manifest);
    const hit = (mf.cards || []).find(c =>
      c.hexId === h.id &&
      c.styleId === (styleObj ? styleObj.id : 'custom') &&
      c.themeId === (themeObj ? themeObj.id : 'custom') &&
      c.locked
    );
    if (hit) {
      lockWarning = `LOCKED_ALREADY_EXISTS: Card "${hit.uid}" (${hit.title}) is already locked in ${args.manifest}. Do NOT regenerate unless user explicitly requests overwrite!`;
    }
  }

  const depth = args.depth || 'deep';
  const styleSummary = styleObj
    ? `${styleObj.name}｜基底媒介：${styleObj.medium}；色彩留白：${styleObj.palette}；构图镜头：${styleObj.composition}；线条肌理：${styleObj.linework}`
    : customStyle;

  const keywordsText = (h.brief.keywords || []).join(' / ');
  const symbolPoolText = (h.brief.imageryDimensions && h.brief.imageryDimensions.symbolPool || []).join('、');
  const natureText = h.brief.imageryDimensions ? h.brief.imageryDimensions.naturalPhenomenon : '';
  const dreamHint = (themeObj && themeObj.id === 'dreamcore') || /梦核|阈限|dreamcore|liminal/i.test(customTheme + ' ' + customStyle)
    ? `；空间氛围参考：${h.brief.imageryDimensions.spatialAtmosphere}`
    : '';

  const styleBlock = `【美学风格与媒介】${styleSummary}。`;
  const themeBlock = themeObj
    ? `【表现题材：${themeObj.name}】${themeObj.subjectRule}。本卦核心哲理：${h.brief.essence}；意象关键词：${keywordsText}；可用自然/符号灵感池（按新风格自由转译，非固定配饰）：${symbolPoolText}${dreamHint}。`
    : `【自定义表现题材】以「${customTheme}」为视觉主体演绎本卦；本卦哲理：${h.brief.essence}；意象关键词：${keywordsText}；自然现象：${natureText}${dreamHint}。`;
  const deepBlock = depth === 'deep'
    ? `【易理考据暗线】属${h.deep.palace}（${h.deep.elementRelation}），原典参考「${h.deep.classicalQuote}」。`
    : '';
  const nativeReinterpretRule = '【跨风格原生重塑铁律】严禁沿用任何固定头饰（如冠冕）、固定服饰或固定动作模板！人物姿态、身份、服饰/载体、手持物与镜头视角必须完全从「本套风格自身的时代与媒介语境」原生发明，确保同一卦在不同风格下绝不撞动作、绝不撞配饰。';
  const colorHint = `【上下卦色相参考】上卦「${h.upper}」（${h.brief.palette.upper}）与下卦「${h.lower}」（${h.brief.palette.lower}）的视觉平衡（可按本套风格的专属色盘自由转译）。`;
  const guardRails = '【出图铁律】3:4 竖版满出血独立单卡插画，绝不画文字、绝不画数字、绝不画死边框与六爻线（边框、卦名与精准六爻由动态 SVG 渲染层叠加），无水印。';

  const prompt = [
    `《易经》第${h.code}卦「${h.name}」（上${h.upper}下${h.lower}）独立艺术卡牌插画。`,
    styleBlock,
    themeBlock,
    deepBlock,
    nativeReinterpretRule,
    colorHint,
    guardRails,
  ].filter(Boolean).join('\n');

  const { frameSpec, backSpec } = deriveDynamicSpecs(styleSummary + ' ' + customTheme, h);
  const artBibleCheck = checkArtBibleStatus(args['art-bible']);

  console.log(JSON.stringify({
    ok: true,
    artBibleCheck,
    lockWarning,
    hexagram: { id: h.id, code: h.code, name: h.name, symbol: h.symbol, upper: h.upper, lower: h.lower, bits: h.bits },
    themeId: themeObj ? themeObj.id : 'custom',
    styleId: styleObj ? styleObj.id : 'custom',
    derivedFrameSpec: frameSpec,
    derivedBackSpec: backSpec,
    prompt,
    nextStepHint: '请同时运行 forge.js compose-back 生成与本套卡面完全统一风格的专属牌背！',
  }, null, 2));
}

function cmdComposeBack(args) {
  const stylesReg = loadJSON(STYLES_PATH);
  const styleObj = args.style ? stylesReg.styles.find(s => s.id === args.style) : null;
  const customStyle = args['custom-style'] ? String(args['custom-style']).trim() : '';
  if (!styleObj && !customStyle) {
    console.error(JSON.stringify({ ok: false, error: 'Provide either --style <id> or --custom-style "<natural language>"' }));
    process.exit(1);
  }
  const styleDesc = styleObj
    ? `${styleObj.name}（基底媒介：${styleObj.medium}；色彩：${styleObj.palette}；线条肌理：${styleObj.linework}）`
    : customStyle;
  const motif = args.motif ? String(args.motif).trim() : '与本套正面卡牌材质与配色完全呼应的对称东方星盘、几何徽章或象征纹样';
  const { backSpec } = deriveDynamicSpecs(styleDesc, null);
  if (args.tone === 'light' || args.tone === 'dark') backSpec.tone = args.tone;

  const prompt = [
    `《易经》六十四卦收藏卡牌【统一专属牌背】设计，严格延续以下正面风格 DNA，做到正反面如同一套典藏艺术品：`,
    `【统一视觉风格】${styleDesc}。`,
    `【牌背核心构图】3:4 竖版上下左右绝对对称构图，中央聚焦「${motif}」，四周带精致同材质装饰边线，留足视觉呼吸感。`,
    `【牌背铁律】绝不出现任何文字、汉字、英文字母、数字、人物头像或水印，确保翻转前后风格高度统一、高级耐看。`,
  ].join('\n');

  const artBibleCheck = checkArtBibleStatus(args['art-bible']);
  console.log(JSON.stringify({
    ok: true,
    artBibleCheck,
    styleId: styleObj ? styleObj.id : 'custom',
    derivedBackSpec: backSpec,
    prompt,
  }, null, 2));
}

function cmdRegisterBack(args) {
  if (!args.manifest || !args.id || !args.name) {
    console.error(JSON.stringify({ ok: false, error: 'Required: --manifest <path> --id <id> --name <name>' }));
    process.exit(1);
  }
  const mfPath = path.resolve(args.manifest);
  const mf = fs.existsSync(mfPath)
    ? loadJSON(mfPath)
    : { schemaVersion: '2.0.0', deckId: path.basename(mfPath, '.json'), title: 'Custom Deck', defaultBack: '', defaultFoil: 'matte', cardBacks: [], cards: [] };
  if (!Array.isArray(mf.cardBacks)) mf.cardBacks = [];

  const entry = {
    id: String(args.id).trim(),
    name: String(args.name).trim(),
    styleId: args.style || 'custom',
    image: args.image || '',
    prompt: args.prompt || '',
    backSpec: {
      tone: args.tone || 'dark',
      bgColor: args.bg || (args.tone === 'light' ? '#F4EFE4' : '#080B12'),
      primaryColor: args.primary || '#E8C66D',
      secondaryColor: args.secondary || '#1E4FA8',
      pattern: args.pattern || 'astrolabe',
      centerGlyph: args.glyph || '易',
    },
  };
  const idx = mf.cardBacks.findIndex(b => b.id === entry.id);
  if (idx >= 0) mf.cardBacks[idx] = entry;
  else mf.cardBacks.push(entry);

  if (args['set-default'] || !mf.defaultBack) {
    mf.defaultBack = entry.id;
  }
  saveDeckManifest(mfPath, mf);
  console.log(JSON.stringify({ ok: true, action: idx >= 0 ? 'updated' : 'registered', defaultBack: mf.defaultBack, back: entry }, null, 2));
}

function cmdRegisterCard(args) {
  if (!args.manifest || !args.hex || !args.theme || !args.style) {
    console.error(JSON.stringify({ ok: false, error: 'Required: --manifest <path> --hex <id|name> --theme <id> --style <id>' }));
    process.exit(1);
  }
  const kb = loadJSON(KNOWLEDGE_PATH);
  const stylesReg = loadJSON(STYLES_PATH);
  const h = findHexagram(kb, args.hex);
  if (!h) {
    console.error(JSON.stringify({ ok: false, error: `Invalid hexagram: ${args.hex}` }));
    process.exit(1);
  }
  const mfPath = path.resolve(args.manifest);
  const mf = fs.existsSync(mfPath)
    ? loadJSON(mfPath)
    : { schemaVersion: '2.0.0', deckId: path.basename(mfPath, '.json'), title: 'Custom Deck', defaultBack: '', defaultFoil: 'matte', cardBacks: [], cards: [] };

  const styleObj = stylesReg.styles.find(s => s.id === args.style);
  const uid = args.uid || `hex${h.code}_${args.theme}_${args.style}`.replace(/[^a-zA-Z0-9_-]/g, '_');

  const existingIdx = (mf.cards || []).findIndex(c => c.uid === uid);
  if (existingIdx >= 0 && mf.cards[existingIdx].locked && !args.force) {
    console.error(JSON.stringify({
      ok: false,
      error: `Refused to overwrite locked card "${uid}". Pass --force only if user explicitly confirmed replacing a locked asset.`,
    }));
    process.exit(2);
  }

  const suiteId = args.suite || args.style;
  const matchedSuite = (mf.suites || []).find(s => s.id === suiteId || s.name === suiteId);

  let frameSpec;
  if (args['frame-spec']) {
    frameSpec = JSON.parse(args['frame-spec']);
  } else if (matchedSuite && matchedSuite.frameSpec) {
    frameSpec = { ...matchedSuite.frameSpec };
  } else {
    const desc = styleObj ? `${styleObj.name} ${styleObj.medium} ${styleObj.palette}` : `${args.style} ${args.theme}`;
    frameSpec = deriveDynamicSpecs(desc, h).frameSpec;
  }

  const card = {
    uid,
    hexId: h.id,
    suiteId: matchedSuite ? matchedSuite.id : suiteId,
    themeId: args.theme,
    styleId: args.style,
    title: args.title || `${h.name} · ${matchedSuite ? matchedSuite.name : (styleObj ? styleObj.name.split(' · ')[0] : args.style)}`,
    subtitle: args.subtitle || `${args.theme} × ${args.style}`,
    image: args.image || '',
    frameSpec,
    foil: args.foil || (styleObj ? styleObj.defaultFoil : 'matte'),
    back: args.back || (matchedSuite && matchedSuite.defaultBack) || mf.defaultBack || '',
    rarity: args.rarity || (h.isPure ? 'SP' : 'SSR'),
    prompt: args.prompt || '',
    engine: args.engine || 'custom',
    locked: Boolean(args.lock),
    note: args.note || '',
  };

  if (existingIdx >= 0) mf.cards[existingIdx] = card;
  else mf.cards.push(card);

  saveDeckManifest(mfPath, mf);
  console.log(JSON.stringify({ ok: true, action: existingIdx >= 0 ? 'updated' : 'registered', totalCards: mf.cards.length, card }, null, 2));
}

function cmdExport(args) {
  if (!args.manifest || !args.target || !args.out) {
    console.error(JSON.stringify({ ok: false, error: 'Required: --manifest <path> --target game-layered|prompt-pack --out <dir>' }));
    process.exit(1);
  }
  const kb = loadJSON(KNOWLEDGE_PATH);
  const mf = loadJSON(path.resolve(args.manifest));
  const outDir = path.resolve(args.out);
  fs.mkdirSync(outDir, { recursive: true });

  const enriched = (mf.cards || []).map(c => {
    const h = kb.hexagrams.find(x => x.id === c.hexId);
    return {
      ...c,
      hexCode: h.code,
      hexName: h.name,
      hexSymbol: h.symbol,
      upperTrigram: h.upper,
      lowerTrigram: h.lower,
      bitsBottomToTop: h.bits,
      palace: h.deep.palace,
      elementRelation: h.deep.elementRelation,
      oppositeHexId: h.deep.opposite.id,
      invertedHexId: h.deep.inverted.id,
      nuclearHexId: h.deep.nuclear.id,
      movingLineTargets: h.deep.movingLines.map(m => ({ line: m.lineIndex + 1, title: m.lineTitle, toId: m.toId, toName: m.toName })),
    };
  });

  if (args.target === 'game-layered') {
    saveJSON(path.join(outDir, 'deck_export.json'), {
      schemaVersion: '2.0.0',
      exportedAt: new Date().toISOString(),
      deckId: mf.deckId,
      title: mf.title,
      defaultBack: mf.defaultBack || '',
      cardBacks: mf.cardBacks || [],
      cardCount: enriched.length,
      cards: enriched,
    });
    const csvHeader = 'uid,hexId,hexCode,hexName,upper,lower,bits,themeId,styleId,foil,back,rarity,locked,image\n';
    const csvRows = enriched.map(c =>
      [c.uid, c.hexId, c.hexCode, c.hexName, c.upperTrigram, c.lowerTrigram, `="${c.bitsBottomToTop}"`, c.themeId, c.styleId, c.foil, c.back, c.rarity, c.locked, c.image]
        .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    fs.writeFileSync(path.join(outDir, 'cards.csv'), '\uFEFF' + csvHeader + csvRows, 'utf8');
    console.log(JSON.stringify({ ok: true, target: 'game-layered', outDir, files: ['deck_export.json', 'cards.csv'], cardCount: enriched.length }, null, 2));
    return;
  }

  if (args.target === 'prompt-pack') {
    const prompts = enriched.map(c => ({
      uid: c.uid, hexId: c.hexId, hexName: c.hexName, themeId: c.themeId, styleId: c.styleId, locked: c.locked,
      frameSpec: c.frameSpec, prompt: c.prompt || '(Run forge.js compose to generate prompt)',
    }));
    saveJSON(path.join(outDir, 'prompts.json'), {
      deckId: mf.deckId,
      cardBacks: (mf.cardBacks || []).map(b => ({ id: b.id, name: b.name, prompt: b.prompt || '' })),
      count: prompts.length,
      prompts,
    });
    console.log(JSON.stringify({ ok: true, target: 'prompt-pack', outDir, files: ['prompts.json'], count: prompts.length }, null, 2));
    return;
  }

  console.error(JSON.stringify({ ok: false, error: `Unknown target: ${args.target}` }));
  process.exit(1);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  switch (args._[0]) {
    case 'confirm-art-bible': return cmdConfirmArtBible(args);
    case 'init-workbench': return cmdInitWorkbench(args);
    case 'init-deck': return cmdInitDeck(args);
    case 'init-art-bible': return cmdInitArtBible(args);
    case 'query': return cmdQuery(args);
    case 'search-style': return cmdSearchStyle(args);
    case 'add-style': return cmdAddStyle(args);
    case 'add-theme': return cmdAddTheme(args);
    case 'compose': return cmdCompose(args);
    case 'compose-back': return cmdComposeBack(args);
    case 'register-back': return cmdRegisterBack(args);
    case 'register-card': return cmdRegisterCard(args);
    case 'export': return cmdExport(args);
    default:
      console.log(`I-Ching Card Forge CLI (v2.5.0)
Usage:
  node scripts/forge.js init-art-bible --out <ART_BIBLE.md> --title "..." [--theme "..."] [--style "..."]
  node scripts/forge.js confirm-art-bible --art-bible <ART_BIBLE.md> --dir <projectDir>
  node scripts/forge.js init-workbench --dir <projectDir> [--title "..."]
  node scripts/forge.js query [id|name] [--mode brief|deep|all]
  node scripts/forge.js search-style [keyword]
  node scripts/forge.js add-style --id <id> --name <name> --medium <...> --palette <...> --composition <...> --linework <...>
  node scripts/forge.js add-theme --id <id> --name <name> --rule <...>
  node scripts/forge.js compose --hex <id|name> [--theme <id>|--custom-theme "..."] [--style <id>|--custom-style "..."] [--depth brief|deep] [--manifest <path>] [--art-bible <ART_BIBLE.md>]
  node scripts/forge.js compose-back [--style <id>|--custom-style "..."] [--motif "..."] [--tone dark|light] [--art-bible <ART_BIBLE.md>]
  node scripts/forge.js register-back --manifest <path> --id <id> --name <name> [--image <path>] [--set-default]
  node scripts/forge.js register-card --manifest <path> --hex <id|name> --theme <id> --style <id> [--image <path>] [--frame-spec '<json>'] [--lock]
  node scripts/forge.js export --manifest <path> --target game-layered|prompt-pack --out <dir>`);
  }
}

main();
