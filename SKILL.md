---
name: iching-card-forge
description: >-
  Decoupled 64-Hexagram (I-Ching) card creation workflow, two-tier I-Ching knowledge base,
  open natural-language style/theme compiler, anti-duplicate asset registry, and interactive
  holographic foil / fan-hand / no-repeat deck-draw studio. Use whenever the user wants to
  design, explore, generate, preview, or export I-Ching 64-hexagram cards in any theme
  (characters, mythical creatures, artifacts, dreamcore, oil painting, abstract symbols, etc.)
  and any visual style using whatever image-generation tool is available in their environment.
---

# I-Ching Card Forge（六十四卦开放式制卡工作流）

A portable, engine-agnostic workflow for exploring and mass-producing **64-Hexagram (《易经》六十四卦) collectible cards** across **unlimited themes and visual styles**, backed by a mathematically verified 64-hexagram knowledge base (`0` line-order errors across all 384 moving-line transitions) and an interactive holographic showcase engine.

## Core Design Principles

1. **Decouple Lore × Theme × Style**: Never lock 64-hexagram cards to one subject (e.g., anime girls) or one art style. Every card is compiled from:
   - **Knowledge Base** (`knowledge/iching_64.json`): accurate 6-line binary, upper/lower trigrams, Five Elements relations, opposite/inverted/nuclear hexagrams, and 6-theme motif anchors.
   - **Theme Lens** (`styles/themes_registry.json` or any natural-language subject).
   - **Style Recipe** (`styles/styles_registry.json` or any natural-language aesthetic compiled on the fly via [references/open_style_compiler.md](./references/open_style_compiler.md)).
2. **Engine-Agnostic Generation**: Use whatever image tool the current user/agent has quota for (e.g., `dreamina-canvas`, built-in image generator, ComfyUI, Midjourney, Flux). If no image tool is connected, export a clean `prompt-pack` for external generation and register the resulting PNGs afterward.
3. **Strict Anti-Duplicate Discipline**:
   - **Production side**: Never regenerate cards marked `locked: true` in the project's deck manifest unless the user explicitly approves overwriting.
   - **Preview side**: Always provide a **no-repeat (draw-without-replacement)** deck-draw mode alongside gallery and fan-hand views.
4. **Never Let Image Models Draw Text or 6-Yao Lines**: Always prompt for clean borderless 3:4 full-bleed artwork (no text, no numbers, no hardcoded frames, no 6-line bars). Overlay accurate hexagram titles, upper/lower trigram gems, and live changing-line bars via the SVG frame renderer.

---

## Standard 6-Step Workflow

### Step 1 — Query the Two-Tier 64-Hexagram Knowledge Base
Fetch accurate I-Ching data before writing any prompt (`brief` for fast ideation, `deep` for lore/element mechanics/384 moving-line transitions):

```bash
node scripts/forge.js query 63 --mode all
node scripts/forge.js query 水火既济 --mode brief
```

### Step 2 — Search, Remix, or Invent Style & Theme via Natural Language
Search starter seeds or let the user describe **any** new style in plain language:

```bash
node scripts/forge.js search-style 梦核
node scripts/forge.js search-style 油画
```

- **Ad-hoc exploration (zero lock-in)**: Compile a prompt immediately using `--custom-style` and/or `--custom-theme`.
- **Save a winning style**: Once the user likes a blind-test sample, register it permanently into their local registry so all 64 hexagrams stay consistent:

```bash
node scripts/forge.js add-style \
  --id "my-new-style" \
  --name "自定义风格名" \
  --medium "基底材质与媒介" \
  --palette "色彩结构与留白" \
  --composition "构图与主体占比" \
  --linework "线条与光影肌理" \
  --frame blackgold --foil gold --back bronze-tortoise
```

Read [references/open_style_compiler.md](./references/open_style_compiler.md) when translating vague natural-language mood requests into crisp 5-dimension style specs.

### Step 3 — Compose Prompt & Check Anti-Duplicate Lock
Always pass `--manifest` when working on an existing deck so the CLI warns if `(hexId, themeId, styleId)` is already `locked: true`:

```bash
node scripts/forge.js compose \
  --hex 63 \
  --theme dreamcore \
  --style dreamcore-liminal \
  --depth deep \
  --manifest examples/starter_deck.json
```

Or freely override with natural language without registering first:

```bash
node scripts/forge.js compose \
  --hex 64 \
  --custom-theme "复古水族馆里的透明发光红狐" \
  --custom-style "王家卫胶片青橙霓虹抽帧质感，高颗粒暗调光影"
```

### Step 4 — Blind-Test 1 Card → Cross-Subject Verify → Generate & Inspect
1. **New style**: Generate 1 benchmark card first (or 3–4 competing styles on the same hexagram for blind selection).
2. **Cross-subject unity check**: Before mass-producing 64 cards, test 3 more hexagrams with **completely different subjects** to verify the style holds together without repeating silhouettes.
3. **Independent composition rule**: When producing parallel style suites of the same hexagram, generate each style via fresh `t2i` rather than cross-style `i2i` reference (reserve `i2i` strictly for targeted polish on an existing card).
4. Visually inspect every generated image before registering it.

### Step 5 — Register Cards & Build the Interactive Holographic Showcase
Register approved images into the deck manifest (add `--lock` once approved so future runs never regenerate them):

```bash
node scripts/forge.js register-card \
  --manifest my_deck.json \
  --hex 63 --theme dreamcore --style dreamcore-liminal \
  --image ./assets/hex63_dreamcore.png \
  --frame astral --foil rainbow --back astral-armillary --lock
```

Build the zero-dependency offline interactive studio (includes **5-tier holographic/3D parallax foil**, **arched fan hand**, **strict no-repeat 3-card draw**, **64-hexagram live 6-Yao moving-line simulator**, and **lock coverage matrix**):

```bash
node scripts/build_showcase.js --manifest my_deck.json --out dist/showcase.html
```

### Step 6 — Verify & Export for External Games or Other AI Agents
Always validate mathematical integrity, manifest references, and HTML JS syntax:

```bash
node scripts/verify_deck.js my_deck.json dist/showcase.html
```

Export standardized downstream bundles for external game engines (Unity/Cocos/Web/Mini-Program) or other AI agents:

```bash
# Layered game data + enriched 64-hexagram math JSON & CSV
node scripts/forge.js export --manifest my_deck.json --target game-layered --out dist/export_game

# Batch prompt queue for external generation engines (Midjourney / ComfyUI / Web)
node scripts/forge.js export --manifest my_deck.json --target prompt-pack --out dist/export_prompts
```
