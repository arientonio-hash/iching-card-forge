# Open Style Compiler, Dynamic Frame & Unified Back Protocol

Use this reference whenever translating a user's conversational idea into a production-ready card style, dynamic frame, and unified card back.

## 1. Mandatory 5-Dimension Style Compilation

Before generating any image prompt, translate vague requests into all 5 dimensions:

| Dimension | What to Specify | Example (Dreamcore Pool) | Example (Black-Gold Engraving) |
|---|---|---|---|
| **1. Medium（基底媒介）** | Physical surface & rendering craft | 90s 35mm film photography + soft bloom grain | Matte obsidian cardstock + metallic copperplate etching |
| **2. Palette（色彩与留白）** | Base tone, negative space, max accents | Pool turquoise + pastel dusk pink + glowing amber focal | Deep matte black + metallic gold + max 2 trigram jewel pops |
| **3. Composition（构图镜头）** | Framing, breathing room, visual focal | Wide symmetrical liminal pool corridor, airy top space | Centered iconic subject, generous black margin, top thin gold arc |
| **4. Linework（线条肌理）** | Edge & lighting language | Soft halation & natural film grain, zero hard ink lines | Ultra-fine engraved gold hairlines, zero glossy 3D plastic glow |
| **5. Dynamic Frame & Back** | `frameSpec` + `backSpec` DNA | Frosted arch frame + matching liminal pool-arch card back | Double-fine black-gold hairline frame + matte black gilded back |

## 2. Dynamic `frameSpec` Schema (Style- & Content-Driven)

Instead of picking from a fixed list of hardcoded frames, derive a `frameSpec` object that matches both the **art style** and the **hexagram's upper/lower trigram content**:

```json
{
  "shape": "rounded | chamfered | sharp | arch | double-fine",
  "borderStyle": "hairline | double | dashed | bold-double",
  "primaryColor": "#E8C66D",
  "secondaryColor": "#1E4FA8",
  "plateTone": "dark | light | frosted",
  "plateBg": "rgba(6,8,14,0.90)",
  "titleColor": "#FFF2CA",
  "subtitleColor": "#B9A77C",
  "lineColor": "#FFE08A",
  "movingLineColor": "#FF4F86",
  "cornerMotif": "gem | seal | star | bracket | dot | none",
  "topEmblem": "star | ring | crescent | none",
  "fontStyle": "serif | sans | mono"
}
```

### Recommended Derivation Rules
- **Light-background styles** (porcelain, rice paper, watercolor, minimal poster): set `plateTone: "light"`, dark ink `titleColor`, crisp `hairline` or `double` border, and `seal` or `dot` corners.
- **Dark-background styles** (black-gold, lacquer, oil painting, gothic, sci-fi): set `plateTone: "dark"`, metallic/warm `primaryColor`, luminous `lineColor`.
- **Dreamcore / glass / ethereal styles**: set `shape: "arch"` or `"rounded"`, `plateTone: "frosted"`, soft pastel/cyan `primaryColor`, `topEmblem: "crescent"` or `"star"`.
- **Modern graphic / Bauhaus / cyber styles**: set `shape: "sharp"` or `"chamfered"`, `cornerMotif: "bracket"`, `fontStyle: "mono"` or `"sans"`.

## 3. Unified Card Back Contract（牌背同风格统一铁律）

A collectible card deck feels cohesive only when all cards share a **unified card back** (or user-selected deck-wide back) that inherits the **same medium, palette, and texture** as the card fronts:
- Always generate card-back prompts via `forge.js compose-back` using the **same style recipe** as the front cards.
- Strictly keep card backs **100% symmetrical, vertical 3:4, centered emblem, zero text, zero numbers, zero readable characters**.
- Store backs in `deck.cardBacks[]` and set `deck.defaultBack` so the user can freely switch the active deck-wide card back inside the showcase studio.

## 4. Technical Guardrails
1. **Zero In-Image Text / Borders / Hexagram Bars**: AI image engines miscount 6-Yao lines and garble text. Keep raw art full-bleed; let SVG render titles, trigram colors, and accurate 6-Yao lines.
2. **SVG Horizontal Bar Pitfall**: Always render yin/yang lines with `<rect height="3.0" rx="1.5" fill="#HEX">` — never `<line y1===y2 stroke="url(#grad)">`, which vanishes in SVG `objectBoundingBox` coordinates.
3. **Independent `t2i` & Style-Native Reinterpretation Across Styles**: Never use `i2i` across different art styles for the same hexagram, AND never reuse the same hardcoded pose, headgear (e.g., crowns), costume, or prop across different styles. Each style suite must translate the hexagram's abstract philosophy into its own native visual language (e.g., `乾为天` might be an ascending celadon dragon in black-gold engraving, a sunlit marble staircase into clouds in dreamcore, or a lone astronaut beneath a solar corona in retro sci-fi).
