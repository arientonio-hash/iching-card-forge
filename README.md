# I-Ching Card Forge（易象铸卡引擎 · V2.7）

> **一个开源、零依赖、风格零预设、单工作台自动按风格分类收纳的「六十四卦开放式卡牌生产系统 & Agent Skill」。**
> 📖 **新手 & 老师必看**：[《从第 1 句对话到最终产出：Skill 使用全流程指南（含流程图与对话剧本）》](./docs/WORKFLOW_GUIDE.md)

## 核心架构与亮点

1. **生图前强制门禁 + 确认规范自动追加进同一工作台**：任何智能体必须先与用户对齐风格、题材、64 卦防撞车规则、动态边框与统一牌背，生成 `ART_BIBLE_<风格>.md`；**用户一确认规范，执行 `forge.js confirm-art-bible --dir ./workbench`**：首次确认自动建好唯一工作台，后续每确认一套新风格，**直接追加为同一个工作台的新「风格分类」**（绝不覆盖旧风格、绝不重建工作台）！
2. **双轨知识引擎（本地静态库保底线 + 自动联网查证拓上限）**：永久保留经过数学校验的本地静态库 `knowledge/iching_64.json`（384 条 0 误差动爻变卦），同时赋予智能体在需要时自动联网检索权威艺术画派、博物馆文物典故与 GitHub 开源交互方案并交叉核验沉淀的能力（离线环境无缝降级）。
2. **单工作台多风格分类 + 零重建实时刷新**：工作台顶部第 1 栏直接提供清晰的**风格分类切换**（`★ 全部风格` / `🎨 风格 A` / `🎨 风格 B`…），支持**按风格分类陈列**、**按卦象跨风格横评**、以及**按当前风格分类或全卡池防重复无放回抽牌**；新增风格图只需更新 `deck.json`，浏览器点 **「↻ 刷新卡池」** 或按 `F5` 秒生效！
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
