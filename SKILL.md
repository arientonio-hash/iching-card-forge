---
name: iching-card-forge
description: >-
  Decoupled 64-Hexagram (I-Ching) card creation workflow with mandatory prompt-research
  protocol, two-tier I-Ching knowledge base, open natural-language style/theme compiler,
  style-driven dynamic SVG frames, unified style-matched card backs, anti-duplicate lock
  tracking, and a clean-slate holographic / fan-hand / no-repeat deck-draw studio. Use
  whenever the user wants to design, explore, generate, preview, or export I-Ching
  64-hexagram cards in any theme and any visual style using any image-generation engine.
---

# I-Ching Card Forge（六十四卦开放式制卡工作流 · V2.1）

A portable, style-agnostic, engine-agnostic workflow for exploring and mass-producing **64-Hexagram (《易经》六十四卦) collectible cards**. Neither the subject theme nor the visual style, card frame, or card back is hardcoded — every deck starts with a **confirmed Art Execution Document (`ART_BIBLE.md`)** and grows organically from the user's creative direction.

---

## Mandatory Pre-Generation Gate: Art Bible First（生图前必先立项《美术执行文档》）

**HARD GATE — NO ART BIBLE, NO IMAGE GENERATION**:
Before invoking ANY image-generation engine on a new deck or new style:
1. Align with the user on **theme, visual style, 64-card anti-repetition plan, dynamic frame (`frameSpec`), unified card back, and visual taboos**.
2. Generate and fill out a persistent project Art Bible (`ART_BIBLE.md`) via:
   ```bash
   node scripts/forge.js init-art-bible --out ART_BIBLE.md --title "<卡组名>" --theme "<题材>" --style "<风格描述>"
   ```
3. Present `ART_BIBLE.md` to the user for review and **WAIT for explicit user approval**.
4. **Synchronized Workbench Creation**: The moment the user approves `ART_BIBLE.md`, run **one command** to approve Phase 0 AND synchronously generate the project's clean, zero-rebuild workbench (`index.html` + `deck.json` + `deck.js`, pre-loaded with the confirmed `frameSpec` and unified `backSpec`):
   ```bash
   node scripts/forge.js confirm-art-bible --art-bible ./my-iching-project/ART_BIBLE.md --dir ./my-iching-project
   ```
5. For every subsequent card across all 64 hexagrams (including future conversations or other agents), **always read `ART_BIBLE.md` first** and pass `--art-bible ART_BIBLE.md` to `forge.js compose` / `compose-back` so visual consistency never drifts.

---

## Mandatory Prompt Generation Protocol（提示词生成强规范）

**CRITICAL**: Prompts sent to an image engine (Dreamina / built-in image model / Flux / Midjourney / ComfyUI) are authored by the Agent — **NEVER improvised from memory**. Before writing or submitting ANY image prompt, the Agent **MUST** execute the following 5 mandatory checks in order:

1. **Mandatory Lookup 0 — Confirmed `ART_BIBLE.md`（必读已确认的美术执行文档）**:
   - Verify `ART_BIBLE.md` exists and Phase 0 is approved `[x]`. Inherit its exact 5-dimension style rules, color restraint, dynamic `frameSpec`, unified card-back DNA, and taboo list.
2. **Mandatory Lookup 1 — 64-Hexagram Knowledge Base（必查易理知识库）**:
   - Run `node scripts/forge.js query <hexId|name> --mode all`.
   - Extract and ground the prompt in verified facts: exact upper/lower trigrams (`上X下Y`), bottom-to-top 6-line code, Five Elements interaction (`elementRelation`), classical quote, and cross-theme motif anchors (`brief.motifs`).
   - **Never guess** trigram pairings, hexagram order, or moving-line transitions from memory.

2. **Mandatory Lookup 2 — Style & Theme Alignment + External Research（必查风格定义 / 必要时先检索资料）**:
   - If the user names a free-form aesthetic, niche art movement, or cultural reference (e.g., "千禧年梦核泳池", "威尼斯画派油画", "包豪斯海报", "宋代点茶工笔"), **first check `node scripts/forge.js search-style <keyword>`**; if not yet registered or if the Agent needs authentic material/visual vocabulary, **research authentic artistic traits** (medium, brushwork, color restraint, composition tropes) before compiling.
   - Compile the aesthetic into the **5-Dimension Style Formula** documented in [references/open_style_compiler.md](./references/open_style_compiler.md):
     `(1) Medium 媒介材质` · `(2) Palette 色彩与留白` · `(3) Composition 构图镜头` · `(4) Linework 线条与光影` · `(5) Dynamic Frame & Unified Back 参数`.

3. **Mandatory Lookup 3 — Anti-Duplicate Lock Check（必查防重绘台账）**:
   - Run `node scripts/forge.js compose ... --manifest <deck.json>` (or inspect `<deck.json>`).
   - If a card with the same `(hexId, themeId, styleId)` is marked `"locked": true`, **STOP** and do NOT regenerate unless the user explicitly asks to replace it.

4. **Mandatory Guardrails — Decoupled Full-Bleed Art Contract（必带画面解耦铁律）**:
   - Every card-front prompt **MUST** explicitly forbid: in-image text, calligraphy, numbers, hardcoded card borders, 6-Yao lines, and watermarks (`3:4 竖版满出血构图、无文字、无数字、无死边框、无六爻线、无水印`).
   - Why: accurate hexagram names, upper/lower trigram badges, and live 6-Yao moving-line bars are rendered dynamically by the parametric SVG frame layer.
   - When generating parallel style suites for the same hexagram, always use fresh `t2i` (never cross-style `i2i` filter swaps). For human characters, default to tasteful, modest couture unless the user specifies otherwise.

5. **Mandatory Companion Spec — Dynamic Frame & Unified Card Back（必配同风格动态边框 + 统一牌背）**:
   - **Dynamic Frame (`frameSpec`)**: Derive a bespoke `frameSpec` JSON (`shape`, `borderStyle`, `primaryColor`, `secondaryColor`, `plateTone`, `cornerMotif`, `fontStyle`, `topEmblem`) tailored specifically to this card's **visual style AND hexagram content** — do NOT force every deck into one fixed frame template.
   - **Unified Card Back (`compose-back`)**: Every deck/style suite MUST have a **unified style-matched card back** sharing the exact medium, palette, and texture DNA of the front cards. Run `node scripts/forge.js compose-back ...` to generate a matching card-back prompt (and register it in `deck.cardBacks` so the user can freely select or swap backs in the studio).

---

## Standard Execution Runbook

### Step 0 — Lock Style & Write `ART_BIBLE.md` (Wait for User Approval!)
Before generating a single image, align with the user and write the deck's Art Execution Document:

```bash
node scripts/forge.js init-art-bible \
  --out ART_BIBLE.md \
  --title "千禧梦核六十四卦" \
  --theme "梦核阈限空间" \
  --style "35mm复古胶片梦核柔光，池水青与暖橘红双色克制光晕"
```

Fill in any user-specific visual details/taboos in `ART_BIBLE.md`, show it to the user, and **wait for confirmation** before checking Phase 0 `[x]` and proceeding.

### Step 1 — Confirm `ART_BIBLE.md` & Register Style Category into the Single Unified Workbench!
Once the user approves `ART_BIBLE.md`, run `confirm-art-bible` pointing to the **single shared workbench directory** (`--dir ./workbench`).
- **First style**: creates the single static workbench (`index.html` + `deck.json` + `deck.js`) and registers the 1st style category (`suites[]`) + its unified card back.
- **Every new style after that**: appends a **new style category** into the **SAME** `deck.json` without overwriting previous styles or rebuilding `index.html`!

```bash
node scripts/forge.js confirm-art-bible \
  --art-bible ./workbench/ART_BIBLE_dreamcore.md \
  --suite-id dreamcore \
  --dir ./workbench
```

> **One Workbench, Unlimited Style Categories**: All styles live inside ONE workbench organized by **Style Category Tabs (`🎨 风格分类`)**. Users can browse/draw within a single style category or across all styles, and simply click `↻ 刷新卡池` (or `F5`) as new styles and cards are added — **NEVER rebuild `index.html`!**

### Step 2 — Query Hexagram + Compile Style & Prompt (Grounded in `ART_BIBLE.md`)
Run the mandatory lookup & compiler (pass `--art-bible ART_BIBLE.md` so the CLI verifies Phase 0 approval):

```bash
node scripts/forge.js query 63 --mode all
node scripts/forge.js compose \
  --hex 63 \
  --custom-theme "空旷千禧年室内泳池与夕照玻璃温室交界" \
  --custom-style "35mm复古胶片梦核柔光，池水青与暖橘红双色克制光晕" \
  --depth deep \
  --manifest ./my-iching-project/deck.json \
  --art-bible ART_BIBLE.md
```

The CLI returns both a structured prompt **and** a style-aware starter `frameSpec` + `backSpec`. Refine the natural-language prompt for the target image engine while obeying the 5 Mandatory Rules above.

### Step 3 — Blind-Test 1 Front Card + 1 Unified Style-Matched Card Back
1. Generate 1 benchmark front card using whatever image tool is available in the user's environment (e.g., `dreamina-canvas`, built-in image tool, ComfyUI, Flux, Midjourney). If no tool is connected, export `prompt-pack` for external generation.
2. Generate the matching unified card back prompt via:
   ```bash
   node scripts/forge.js compose-back \
     --custom-style "35mm复古胶片梦核柔光，池水青与暖橘红双色克制光晕" \
     --motif "无尽对称泳池拱门与悬浮微光星环" \
     --art-bible ART_BIBLE.md
   ```
3. Visually inspect every generated image. Once the user approves the style, optionally save it to `styles/styles_registry.json` via `forge.js add-style` and test 3 diverse hexagrams to verify cross-subject consistency before scaling to 64 cards.

### Step 4 — Register Cards & Unified Backs (Instant Live Sync — Zero HTML Rebuild!)
Register approved card backs and front cards into `deck.json` (`forge.js` automatically syncs sibling `deck.js` so the open workbench updates on refresh with zero HTML rebuild):

```bash
node scripts/forge.js register-back \
  --manifest ./my-iching-project/deck.json \
  --id "dreamcore-pool-back" \
  --name "梦核泳池星拱牌背" \
  --image "./assets/back_dreamcore.png" \
  --primary "#8FD8FF" --secondary "#E5554F" --tone dark --set-default

node scripts/forge.js register-card \
  --manifest ./my-iching-project/deck.json \
  --hex 63 --theme "dreamcore" --style "dreamcore-pool" \
  --image "./assets/hex63_dreamcore.png" \
  --back "dreamcore-pool-back" --foil rainbow --lock
```

### Step 5 — Refresh Workbench & Verify / Export
Just refresh `index.html` (or click **「↻ 刷新卡池」** in the browser — previously drawn cards stay safely on the workbench while newly added cards enter the remaining no-repeat deck!). Run verification & downstream exports anytime:

```bash
node scripts/verify_deck.js ./my-iching-project/deck.json ./my-iching-project/index.html
node scripts/forge.js export --manifest ./my-iching-project/deck.json --target game-layered --out dist/export_game
node scripts/forge.js export --manifest ./my-iching-project/deck.json --target prompt-pack --out dist/export_prompts
```
