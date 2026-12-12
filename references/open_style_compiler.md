# Open Style Compiler & Production Guardrails

Use this guide whenever a user asks for a brand-new card aesthetic in plain conversational language (e.g., "做一套梦核泳池风", "想要伦勃朗暗调油画", "青花瓷混搭赛博朋克").

## 1. The 5-Dimension Style Compilation Formula

Translate any free-form user prompt into these 5 crisp slots before generating:

| Dimension | What to Lock Down | Bad (Vague) | Good (Production-Ready) |
|---|---|---|---|
| **1. Medium（基底媒介）** | Physical surface & rendering medium | "好看的画" | "哑光深邃玄黑特种纸 + 极细金属鎏金铜版蚀刻线雕" |
| **2. Palette（色彩与留白）** | Background tone, negative space ratio, accent limit | "五颜六色" | "60% 温润月白瓷釉留白 + 苏麻离青主色 + 仅 1 处釉里红点彩" |
| **3. Composition（构图镜头）** | Subject scale, symmetry/flow, top/bottom breathing room | "人物站着" | "动态 S 形构图，顶部留出星轨呼吸空间，底部暗部便于叠加卡名" |
| **4. Linework（线条与肌理）** | Edge style, brush texture, lighting mood | "高清精致" | "书法笔锋细劲炭墨白描，拒绝光滑塑料 3D 光晕" |
| **5. Finish（卡框与闪膜）** | Matching `frame` + `foil` + `back` in showcase | (Omitted) | `frame: blackgold`, `foil: gold`, `back: bronze-tortoise` |

## 2. Battle-Tested Quality Guardrails

1. **Zero In-Image Text / Borders / Hexagram Bars**: AI image models frequently miscount 6-Yao yin/yang lines or garble Chinese calligraphy. Keep generated images pure 3:4 full-bleed art; let the SVG layer draw 100% accurate hexagram bars and moving-line highlights.
2. **SVG Horizontal Hexagram Line Pitfall**: Never use `<line y1="Y" y2="Y" stroke="url(#grad)">` in SVG — zero-height bounding boxes make `objectBoundingBox` gradients vanish! Always render yin/yang lines as `<rect height="3.0" rx="1.5" fill="#HEX">` with solid fills and unique per-SVG gradient IDs.
3. **No Cross-Style `i2i` References**: When building parallel style suites of the same hexagram, always use fresh `t2i` so each style gets its own native composition rather than looking like a filter swap.
4. **Modest & Tasteful Character Design**: When the chosen theme involves human/anime characters, default to dignified, layered couture (high/crossed collars, flowing robes/sleeves, expressive posture and props) unless the user explicitly specifies otherwise.
5. **Cross-Subject Anti-Repetition Rule (for 64-Card Decks)**: For non-character suites, distribute the 64 hexagrams across diverse categories (creatures, ritual artifacts, celestial phenomena, flora/architecture) so the deck never turns into "64 identical animals."
