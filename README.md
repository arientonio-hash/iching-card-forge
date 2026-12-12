# I-Ching Card Forge（易象铸卡引擎）

> **一个面向人类创作者与 AI 智能体的开源、零依赖、风格不绑死的「六十四卦卡牌生产系统 & Agent Skill」。**

## 为什么做这个工具？（核心价值）

大多数 AI 智能体在被要求“做一套六十四卦卡牌”时，最容易踩 3 个坑：
1. **易理与数学出错**：画错六爻上下顺序、算错错卦/综卦/互卦与动爻变卦；
2. **风格绑死或漂移**：不是被固定题材（例如纯二次元）锁死，就是画到第 10 张画风与构图彻底跑偏；
3. **缺少实体级交互与标准出口**：只留下一堆散图，缺少全息闪卡、破框异化、扇形手牌、防重复抽牌台，也难以直接交给外部游戏引擎或其他智能体调用。

**I-Ching Card Forge** 将整套流程彻底解耦为 4 个独立模块：

| 模块 | 文件 | 作用 |
|---|---|---|
| **双层 64 卦知识库** | `knowledge/iching_64.json` | 兼顾「表层 6 大跨题材快速取材卡（含梦核/瑞兽/器物/抽象等）」与「深层京房八宫/五行生克/错综互卦/384 条 0 误差动爻变卦」 |
| **开放式题材 × 风格库** | `styles/themes_registry.json`<br>`styles/styles_registry.json` | 风格绝不绑死！支持关键词检索、自然语言即时编译新风格并热插拔沉淀，内置 9 套示范种子风格 + 5 款牌背 |
| **AI-to-AI 标准 CLI** | `scripts/forge.js` | 查卦、搜风格、注册新风格、拼装防重绘提示词、登记锁定卡牌、导出游戏分层包（JSON/CSV）与 Prompt 队列 |
| **开源级交互演武台** | `scripts/build_showcase.js` | 吸收 GitHub 开源思路（`pokemon-cards-css` 全息光栅闪膜、`cardsJS` 扇形手牌、`cardmaker` 数据驱动 SVG），自带 **5 档全息闪卡/3D 破框异化 + 扇形手牌 + 防重复无放回模拟三连抽 + 64 卦通用动爻实时演算** |

---

## 快速体验（零安装，仅需 Node.js 18+）

```bash
# 1. 查询任意一卦的双层知识库（支持卦号 1~64 或卦名）
node scripts/forge.js query 63 --mode all

# 2. 按关键词检索起步风格与题材（留空列出全部）
node scripts/forge.js search-style 梦核

# 3. 用任意自然语言即时合成全新风格提示词（无需预先注册）
node scripts/forge.js compose \
  --hex 64 \
  --custom-theme "空旷千禧年室内恒温泳池边半悬空发光红狐" \
  --custom-style "35mm 复古胶片梦核柔光，低饱和池水蓝与暖红光晕"

# 4. 生成离线交互演武台（含 5 档全息闪卡 + 扇形手牌 + 防重复三连抽）
node scripts/build_showcase.js --manifest examples/starter_deck.json --out dist/showcase.html

# 5. 运行全量数学与质量校验
node scripts/verify_deck.js examples/starter_deck.json dist/showcase.html

# 6. 导出给外部游戏引擎或其他 AI 智能体调用的标准分层包
node scripts/forge.js export --manifest examples/starter_deck.json --target game-layered --out dist/export_game
```

生成后直接双击 `dist/showcase.html` 即可在浏览器离线体验全部交互！

---

## 作为 Agent Skill 跨智能体复用

把整个 `iching-card-forge/` 目录发给任意同学或放入任意支持 `SKILL.md` 的智能体（Antigravity / Claude Code / Cursor / Codex 等），智能体即可读取 `SKILL.md` 并调用本机已有的任意生图引擎（即梦、内置模型、ComfyUI、Midjourney、Flux 等）按统一规范批量产卡，绝不绑定特定账号。

## 目录结构

```text
iching-card-forge/
├── SKILL.md                           # 标准 Agent Skill 主入口
├── README.md                          # 项目说明（面向人类 & AI 检索）
├── references/
│   └── open_style_compiler.md         # 5 维开放式自然语言风格编译器与避坑铁律
├── schemas/
│   └── deck.schema.json               # AI-to-AI 标准化卡组 JSON Schema
├── knowledge/
│   └── iching_64.json                 # 64 卦双层易理知识库（384 条精准变卦）
├── styles/
│   ├── themes_registry.json           # 开放题材透镜库（可扩展）
│   └── styles_registry.json           # 开放美学风格与牌背库（可扩展）
├── scripts/
│   ├── forge.js                       # 核心 CLI 引擎
│   ├── build_showcase.js              # 全息闪卡 / 扇形手牌 / 防重复三连抽演武台生成器
│   └── verify_deck.js                 # 数学与资产完整性校验器
└── examples/
    └── starter_deck.json              # 纯净零依赖多题材自由实验卡组
```
