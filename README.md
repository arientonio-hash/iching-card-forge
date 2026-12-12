# I-Ching Card Forge（易象铸卡引擎 · V2.5）

> **一个开源、零依赖、风格零预设、规范确认即同步生成零重建工作台的「六十四卦开放式卡牌生产系统 & Agent Skill」。**

## 核心架构与亮点

1. **生图前强制门禁 + 确认规范即同步建好工作台**：任何智能体拿到 Skill 都必须先与用户对齐风格、题材、64 卦防撞车规则、动态边框与统一牌背、视觉红线，生成 `ART_BIBLE.md`；**用户一确认规范，执行 `forge.js confirm-art-bible` 立刻同步生成零重建工作台（`index.html` + `deck.json` + `deck.js`）**，然后才放行生图！
2. **零重建实时工作台（数据与外壳彻底分离）**：工作台网页（`index.html`）只需搭建**一次**！之后每次通过 `forge.js register-card` / `register-back` 放入新风格或新卡图，会自动同步同目录的 `deck.json` + `deck.js`，浏览器直接按 `F5` 或点右上角 **「↻ 刷新卡池」** 即可实时看到新卡（连离线双击 `file://` 也免重建！）。
3. **提示词生成强规范（见 `SKILL.md`）**：生图前**强制**完成检查：① 读已确认的 `ART_BIBLE.md`；② 查 64 卦知识库核实上下卦/六爻/五行生克；③ 检索或按 5 维风格公式编译风格；④ 检查防重绘台账 `locked: true`；⑤ 强制 3:4 满出血无文字无死框铁律 + 同步产出配套动态边框与同风格统一牌背。
2. **干净空白防重复抽卡工作台（Clean Slate）**：打开 `index.html` / `dist/showcase.html` 默认 **0 预设固定风格、0 预塞卡牌**；支持直接在网页内导入 `deck.json`、上传本地卡图/牌背图、或由智能体批量写入，并保留**严格无放回防重复抽牌（三连抽/单抽/剩余计数/重新洗牌）**、5 档全息闪膜/3D 破框与扇形手牌。
3. **随风格与卦象内容动态生成的参数化边框（`frameSpec`）**：不再把卡框写死成固定几种国风模板，边框造型（圆角/切角/方正/拱门/极细双线）、角饰、铭牌明暗与配色均随风格与卦象色相动态生成，也可在工作台内实时自由微调。
4. **同风格统一牌背（`compose-back` + 自由切换/上传）**：提供专门的 `compose-back` 命令按正面相同风格 DNA 生成对称牌背提示词，工作台内支持在整副牌间一键切换统一牌背或上传自定义牌背图。
5. **双层 64 卦易理知识库（`knowledge/iching_64.json`）**：兼顾「表层 6 大跨题材取材锚点（含梦核/瑞兽/器物/抽象等）」与「深层京房八宫、五行生克、错/综/互卦与 **384 条数学校验 0 误差动爻变卦**」。

---

## 快速命令（仅需 Node.js 18+）

```bash
# 0. 生图前必做：先生成《美术执行文档》与用户对齐（未确认前不生图）
node scripts/forge.js init-art-bible --out ./my-deck/ART_BIBLE.md --title "千禧梦核六十四卦" --theme "梦核阈限空间" --style "35mm复古胶片梦核柔光，池水青与暖橘红克制光晕"

# 1. 用户确认美术规范后：一步确认并同步生成零重建工作台（后续永不重建 HTML！）
node scripts/forge.js confirm-art-bible --art-bible ./my-deck/ART_BIBLE.md --dir ./my-deck

# 2. 必查知识库：读取任意一卦的表层意象与深层考据
node scripts/forge.js query 63 --mode all

# 3. 用任意自然语言合成正面提示词 + 自动推导动态边框 frameSpec
node scripts/forge.js compose \
  --hex 63 \
  --custom-theme "千禧年室内恒温泳池与夕照温室交界" \
  --custom-style "35mm 复古胶片梦核柔光，池水青与暖橘红双色克制光晕" \
  --depth deep --manifest my_deck.json

# 4. 生成与正面完全统一风格的专属牌背提示词
node scripts/forge.js compose-back \
  --custom-style "35mm 复古胶片梦核柔光，池水青与暖橘红双色克制光晕" \
  --motif "对称泳池拱门与微光星轨"

# 5. 生成干净的交互演武台（含动态边框工坊、统一牌背、防重复三连抽、全息闪卡、扇形手牌）
node scripts/build_showcase.js --manifest examples/empty_deck.json --out dist/showcase.html

# 6. 运行全量数学与完整性校验
node scripts/verify_deck.js examples/empty_deck.json dist/showcase.html
```
