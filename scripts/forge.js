#!/usr/bin/env node
/**
 * I-Ching Card Forge CLI (forge.js)
 * Zero-dependency AI-to-AI & Human command-line engine for decoupled 64-Hexagram card production.
 *
 * Commands:
 *   query <id|name> [--mode brief|deep|all]
 *   search-style [keyword]
 *   add-style --id <id> --name <name> --medium <...> --palette <...> --composition <...> --linework <...> [--tags a,b] [--frame blackgold] [--foil gold] [--back bronze-tortoise]
 *   add-theme --id <id> --name <name> --rule <...> [--tags a,b] [--motif abstract]
 *   compose --hex <id|name> [--theme <id>] [--style <id>] [--custom-theme "..."] [--custom-style "..."] [--depth brief|deep] [--manifest <path>]
 *   register-card --manifest <path> --hex <id|name> --theme <id> --style <id> [--image <path>] [--title ...] [--subtitle ...] [--frame ...] [--foil ...] [--back ...] [--rarity ...] [--prompt ...] [--engine ...] [--lock] [--force]
 *   export --manifest <path> --target game-layered|prompt-pack --out <dir>
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const KNOWLEDGE_PATH = path.join(ROOT, 'knowledge', 'iching_64.json');
const STYLES_PATH = path.join(ROOT, 'styles', 'styles_registry.json');
const THEMES_PATH = path.join(ROOT, 'styles', 'themes_registry.json');

function loadJSON(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}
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
      if (!next || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i++;
      }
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
  return (
    kb.hexagrams.find(h => h.name === q) ||
    kb.hexagrams.find(h => h.name.includes(q)) ||
    null
  );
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
      id: s.id, name: s.name, tags: s.tags, frame: s.frame, defaultFoil: s.defaultFoil, defaultBack: s.defaultBack, medium: s.medium,
    })),
    matchedThemes: themesReg.themes.filter(matchObj).map(t => ({
      id: t.id, name: t.name, tags: t.tags, motifKey: t.motifKey,
    })),
    cardBacks: stylesReg.cardBacks,
    hint: '任何风格或题材均不绑死：可直接用 --custom-style / --custom-theme 传入自然语言即时生成，满意后用 add-style / add-theme 沉淀进本地注册表。',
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
    frame: args.frame || 'blackgold',
    defaultFoil: args.foil || 'gold',
    defaultBack: args.back || 'bronze-tortoise',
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
    console.error(JSON.stringify({ ok: false, error: 'Provide either --theme <registeredId> or --custom-theme "<natural language>"' }));
    process.exit(1);
  }
  if (!styleObj && !customStyle) {
    console.error(JSON.stringify({ ok: false, error: 'Provide either --style <registeredId> or --custom-style "<natural language>"' }));
    process.exit(1);
  }

  // Optional anti-duplicate lock check against manifest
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
  const depth = args.depth || 'brief';

  const styleBlock = styleObj
    ? `【美学风格：${styleObj.name}】基底媒介：${styleObj.medium}。色彩与留白：${styleObj.palette}。构图镜头：${styleObj.composition}。线条肌理：${styleObj.linework}。`
    : `【自定义自由美学风格】${customStyle}。`;

  const themeBlock = themeObj
    ? `【表现题材：${themeObj.name}】${themeObj.subjectRule}。本卦核心取材意象：${motifAnchor}。`
    : `【自定义自由题材】以「${customTheme}」为视觉载体演绎本卦；可参考本卦意象：${h.brief.essence}。`;

  const deepBlock = depth === 'deep'
    ? `【深层易理暗线】属${h.deep.palace}（${h.deep.elementRelation}），呼应经典「${h.deep.classicalQuote}」，可融入标志元素「${h.deep.signatureProp}」。`
    : '';

  const colorHint = `【上下卦色相呼应】上卦「${h.upper}」（${h.brief.palette.upper}）与下卦「${h.lower}」（${h.brief.palette.lower}）的视觉平衡与张力。`;
  const guardRails = '【出图铁律】3:4 竖版高清独立单卡构图，绝不画文字、绝不画数字、绝不画死边框与六爻线（文字/卡框/精准六爻由 SVG 渲染层叠加），无水印。';

  const prompt = [
    `《易经》第${h.code}卦「${h.name}」（上${h.upper}下${h.lower}）独立艺术卡牌插画。`,
    styleBlock,
    themeBlock,
    deepBlock,
    colorHint,
    guardRails,
  ].filter(Boolean).join('\n');

  console.log(JSON.stringify({
    ok: true,
    lockWarning,
    hexagram: { id: h.id, code: h.code, name: h.name, symbol: h.symbol, upper: h.upper, lower: h.lower, bits: h.bits },
    themeId: themeObj ? themeObj.id : 'custom',
    styleId: styleObj ? styleObj.id : 'custom',
    recommendedPresentation: {
      frame: styleObj ? styleObj.frame : 'blackgold',
      foil: styleObj ? styleObj.defaultFoil : 'gold',
      back: styleObj ? styleObj.defaultBack : 'bronze-tortoise',
    },
    prompt,
  }, null, 2));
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
    : { schemaVersion: '1.0.0', deckId: path.basename(mfPath, '.json'), title: 'Custom I-Ching Deck', defaultBack: 'bronze-tortoise', defaultFoil: 'gold', cards: [] };

  const styleObj = stylesReg.styles.find(s => s.id === args.style);
  const uid = args.uid || `hex${h.code}_${args.theme}_${args.style}`.replace(/[^a-zA-Z0-9_-]/g, '_');

  const existingIdx = mf.cards.findIndex(c => c.uid === uid);
  if (existingIdx >= 0 && mf.cards[existingIdx].locked && !args.force) {
    console.error(JSON.stringify({
      ok: false,
      error: `Refused to overwrite locked card "${uid}". Pass --force only if user explicitly confirmed replacing a locked asset.`,
    }));
    process.exit(2);
  }

  const card = {
    uid,
    hexId: h.id,
    themeId: args.theme,
    styleId: args.style,
    title: args.title || `${h.name} · ${styleObj ? styleObj.name.split(' · ')[0] : args.style}`,
    subtitle: args.subtitle || `${args.theme} × ${args.style}`,
    image: args.image || '',
    frame: args.frame || (styleObj ? styleObj.frame : 'blackgold'),
    foil: args.foil || (styleObj ? styleObj.defaultFoil : 'gold'),
    back: args.back || (styleObj ? styleObj.defaultBack : 'bronze-tortoise'),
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
      schemaVersion: '1.0.0',
      exportedAt: new Date().toISOString(),
      deckId: mf.deckId,
      title: mf.title,
      cardCount: enriched.length,
      cards: enriched,
    });
    const csvHeader = 'uid,hexId,hexCode,hexName,upper,lower,bits,themeId,styleId,frame,foil,back,rarity,locked,image\n';
    const csvRows = enriched.map(c =>
      [c.uid, c.hexId, c.hexCode, c.hexName, c.upperTrigram, c.lowerTrigram, `="${c.bitsBottomToTop}"`, c.themeId, c.styleId, c.frame, c.foil, c.back, c.rarity, c.locked, c.image]
        .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    fs.writeFileSync(path.join(outDir, 'cards.csv'), '\uFEFF' + csvHeader + csvRows, 'utf8');
    console.log(JSON.stringify({ ok: true, target: 'game-layered', outDir, files: ['deck_export.json', 'cards.csv'], cardCount: enriched.length }, null, 2));
    return;
  }

  if (args.target === 'prompt-pack') {
    const stylesReg = loadJSON(STYLES_PATH);
    const themesReg = loadJSON(THEMES_PATH);
    const prompts = enriched.map(c => {
      const h = kb.hexagrams.find(x => x.id === c.hexId);
      const st = stylesReg.styles.find(s => s.id === c.styleId);
      const th = themesReg.themes.find(t => t.id === c.themeId);
      const motif = h.brief.motifs[(th && th.motifKey) || 'nature'] || h.brief.essence;
      const autoPrompt = c.prompt || `《易经》第${h.code}卦「${h.name}」（上${h.upper}下${h.lower}）独立艺术卡牌。风格：${st ? `${st.name}（${st.medium}；${st.palette}；${st.linework}）` : c.styleId}。题材：${th ? th.subjectRule : c.themeId}；意象：${motif}。3:4竖版、无文字、无死边框、无水印。`;
      return { uid: c.uid, hexId: c.hexId, hexName: c.hexName, themeId: c.themeId, styleId: c.styleId, locked: c.locked, prompt: autoPrompt };
    });
    saveJSON(path.join(outDir, 'prompts.json'), { deckId: mf.deckId, count: prompts.length, prompts });
    console.log(JSON.stringify({ ok: true, target: 'prompt-pack', outDir, files: ['prompts.json'], count: prompts.length }, null, 2));
    return;
  }

  console.error(JSON.stringify({ ok: false, error: `Unknown target: ${args.target}` }));
  process.exit(1);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  switch (cmd) {
    case 'query': return cmdQuery(args);
    case 'search-style': return cmdSearchStyle(args);
    case 'add-style': return cmdAddStyle(args);
    case 'add-theme': return cmdAddTheme(args);
    case 'compose': return cmdCompose(args);
    case 'register-card': return cmdRegisterCard(args);
    case 'export': return cmdExport(args);
    default:
      console.log(`I-Ching Card Forge CLI (v1.0.0)
Usage:
  node scripts/forge.js query [id|name] [--mode brief|deep|all]
  node scripts/forge.js search-style [keyword]
  node scripts/forge.js add-style --id <id> --name <name> --medium <...> --palette <...> --composition <...> --linework <...>
  node scripts/forge.js add-theme --id <id> --name <name> --rule <...>
  node scripts/forge.js compose --hex <id|name> [--theme <id>|--custom-theme "..."] [--style <id>|--custom-style "..."] [--depth brief|deep] [--manifest <path>]
  node scripts/forge.js register-card --manifest <path> --hex <id|name> --theme <id> --style <id> [--image <path>] [--lock]
  node scripts/forge.js export --manifest <path> --target game-layered|prompt-pack --out <dir>`);
  }
}

main();
