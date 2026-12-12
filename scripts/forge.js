#!/usr/bin/env node
/**
 * I-Ching Card Forge CLI (forge.js · V2)
 * Zero-dependency AI-to-AI & Human command-line engine for decoupled 64-Hexagram card production.
 *
 * Commands:
 *   init-deck --out <path> [--title "..."] [--desc "..."]
 *   query [id|name] [--mode brief|deep|all]
 *   search-style [keyword]
 *   add-style --id <id> --name <name> --medium <...> --palette <...> --composition <...> --linework <...> [--tags a,b] [--foil gold]
 *   add-theme --id <id> --name <name> --rule <...> [--tags a,b] [--motif abstract]
 *   compose --hex <id|name> [--theme <id>|--custom-theme "..."] [--style <id>|--custom-style "..."] [--depth brief|deep] [--manifest <path>]
 *   compose-back [--style <id>|--custom-style "..."] [--motif "..."] [--tone dark|light]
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

function cmdInitDeck(args) {
  const out = path.resolve(args.out || 'my_deck.json');
  const deck = {
    schemaVersion: '2.0.0',
    deckId: path.basename(out, '.json').toLowerCase().replace(/[^a-z0-9-_]/g, '-'),
    title: args.title || 'I-Ching Card Forge · 自定义 64 卦工作台',
    description: args.desc || '干净空白卡组：根据你的自然语言自由探索风格、生成配套动态边框与统一风格牌背。',
    defaultBack: '',
    defaultFoil: 'matte',
    cardBacks: [],
    cards: [],
  };
  saveJSON(out, deck);
  console.log(JSON.stringify({ ok: true, path: out, deck }, null, 2));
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

  const motifKey = themeObj ? themeObj.motifKey : 'nature';
  const motifAnchor = h.brief.motifs[motifKey] || h.brief.essence;
  const depth = args.depth || 'deep';

  const styleSummary = styleObj
    ? `${styleObj.name}｜基底媒介：${styleObj.medium}；色彩留白：${styleObj.palette}；构图镜头：${styleObj.composition}；线条肌理：${styleObj.linework}`
    : customStyle;

  const styleBlock = `【美学风格与媒介】${styleSummary}。`;
  const themeBlock = themeObj
    ? `【表现题材：${themeObj.name}】${themeObj.subjectRule}。本卦核心取材意象：${motifAnchor}。`
    : `【自定义表现题材】以「${customTheme}」为视觉主体演绎本卦；结合本卦卦魂：${h.brief.essence}。`;
  const deepBlock = depth === 'deep'
    ? `【易理考据暗线】属${h.deep.palace}（${h.deep.elementRelation}），呼应经典「${h.deep.classicalQuote}」，可融入象征物「${h.deep.signatureProp}」。`
    : '';
  const colorHint = `【上下卦色相呼应】上卦「${h.upper}」（${h.brief.palette.upper}）与下卦「${h.lower}」（${h.brief.palette.lower}）的视觉平衡。`;
  const guardRails = '【出图铁律】3:4 竖版满出血独立单卡插画，绝不画文字、绝不画数字、绝不画死边框与六爻线（边框、卦名与精准六爻由动态 SVG 渲染层叠加），无水印。';

  const prompt = [
    `《易经》第${h.code}卦「${h.name}」（上${h.upper}下${h.lower}）独立艺术卡牌插画。`,
    styleBlock,
    themeBlock,
    deepBlock,
    colorHint,
    guardRails,
  ].filter(Boolean).join('\n');

  const { frameSpec, backSpec } = deriveDynamicSpecs(styleSummary + ' ' + customTheme, h);

  console.log(JSON.stringify({
    ok: true,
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

  console.log(JSON.stringify({
    ok: true,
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
  saveJSON(mfPath, mf);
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

  let frameSpec;
  if (args['frame-spec']) {
    frameSpec = JSON.parse(args['frame-spec']);
  } else {
    const desc = styleObj ? `${styleObj.name} ${styleObj.medium} ${styleObj.palette}` : `${args.style} ${args.theme}`;
    frameSpec = deriveDynamicSpecs(desc, h).frameSpec;
  }

  const card = {
    uid,
    hexId: h.id,
    themeId: args.theme,
    styleId: args.style,
    title: args.title || `${h.name} · ${styleObj ? styleObj.name.split(' · ')[0] : args.style}`,
    subtitle: args.subtitle || `${args.theme} × ${args.style}`,
    image: args.image || '',
    frameSpec,
    foil: args.foil || (styleObj ? styleObj.defaultFoil : 'matte'),
    back: args.back || mf.defaultBack || '',
    rarity: args.rarity || (h.isPure ? 'SP' : 'SSR'),
    prompt: args.prompt || '',
    engine: args.engine || 'custom',
    locked: Boolean(args.lock),
    note: args.note || '',
  };

  if (existingIdx >= 0) mf.cards[existingIdx] = card;
  else mf.cards.push(card);

  saveJSON(mfPath, mf);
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
    case 'init-deck': return cmdInitDeck(args);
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
      console.log(`I-Ching Card Forge CLI (v2.0.0)
Usage:
  node scripts/forge.js init-deck --out <my_deck.json> [--title "..."]
  node scripts/forge.js query [id|name] [--mode brief|deep|all]
  node scripts/forge.js search-style [keyword]
  node scripts/forge.js add-style --id <id> --name <name> --medium <...> --palette <...> --composition <...> --linework <...>
  node scripts/forge.js add-theme --id <id> --name <name> --rule <...>
  node scripts/forge.js compose --hex <id|name> [--theme <id>|--custom-theme "..."] [--style <id>|--custom-style "..."] [--depth brief|deep] [--manifest <path>]
  node scripts/forge.js compose-back [--style <id>|--custom-style "..."] [--motif "..."] [--tone dark|light]
  node scripts/forge.js register-back --manifest <path> --id <id> --name <name> [--image <path>] [--set-default]
  node scripts/forge.js register-card --manifest <path> --hex <id|name> --theme <id> --style <id> [--image <path>] [--frame-spec '<json>'] [--lock]
  node scripts/forge.js export --manifest <path> --target game-layered|prompt-pack --out <dir>`);
  }
}

main();
