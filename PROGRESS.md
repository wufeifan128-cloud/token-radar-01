# Token Radar 搭建进度 — 第一阶段：最小闭环已跑通

> 更新：2026-12-04 22:35 CST（第一阶段完成）。结论先行：**最小闭环已跑通，7 项门禁本地自检全过，两次运行字节一致，三张真实浏览器截图已生成并通过肉眼检查。** 下一步是建 GitHub 仓库、跑 kit 的 `check`、首次提交锁定资格（见“还缺什么”）。

## 身份（已确认）

- 悬赏：[Build the best token launch radar](https://make.fun/bounty/token-radar-01)，奖金 $1,325，截止 **2026-12-14 18:00 北京时间**
- GitHub：`wufeifan128-cloud`（已绑定 make.fun）
- Solana 钱包（公开地址）：`CDuh2sEHF6Z92hMtXJb6kf9NViNy3B4THxYnsfBKZZg7`
- 本地 Node：`v24.22.1`（要求 ≥22.18）

## Starter kit（已拿到，不再是缺失项）

- 官方 kit 已从 `https://make.fun/c/token-radar-01/kit` 下载（tar.gz sha256 `efafb4f3…10e17`，8.8 MB），解压在 `~/workspace/makefun-token-radar/starter/`，**只读参考，未执行其中任何脚本**。
- kit 含密封快照 `input/snapshot.json`（sha256 `42a71213…4393`）：758 个协议、watchlist 40 个、as_of 2026-11-14、floor $50,000,000。**不需要再用 DefiLlama 公开 API 做代理数据**——最终 board 就是用这份密封快照跑出来的。
- kit 内 `starter/` 是 house 的第二固定仪表盘（RULES.txt 明说），**未原样提交**：本仓库的 main.ts、lib/model.ts、dashboard 三件套全部是本会话新写的；只有 `vendor/makefun-board.ts` 按 kit 文件头的要求原样复制（它是 make.fun 的 dossier 库，scorer 会逐字节比对）。

## 仓库骨架（`token-radar-01/`，未 push、未提交）

| 文件 | 说明 |
|---|---|
| `main.ts`（88 行） | Node 22 标准库：读快照 → 建 board → 写 board.json / data.js → 复制 dashboard/、screenshots/ → 写 dossier.json |
| `lib/model.ts`（583 行） | 价值模型 radar-2 + farm 计划 + 快照解析 + board 自检 |
| `dashboard/index.html`、`styles.css`、`app.js` | 离线静态页：深色主题，可排序 / 搜索 / 类别 / 链 / watchlist 筛选，详情弹窗含推导表 + 6 步 farm 计划，Live token 分页；hash 路由 `#detail=<slug>`、`#cat=<类别>` |
| `vendor/makefun-board.ts` | kit 原样复制（sha256 `9ca51b6e…`，与 kit.json 登记值一致） |
| `screenshots/1-board.png`、`2-detail.png`、`3-filtered.png` | 真实浏览器截图，1280×800，分别为 160 KB / 201 KB / 155 KB |
| `LICENSE`（MIT）、`README.md`、`.makefun/owner.json` | owner.json 含上述钱包地址 |

## 价值模型 radar-2（与 BUILD_PLAN §3.2 一致，已用真实快照校准）

```
implied = TVL × R(category) × growth × age × chains
```

- `R(category)`：同类别有币协议 `mcap/TVL` 中位数，样本 ≥4 才用本类别，否则用全局中位数，钳制 [0.2, 3.0]。实测全局中位数 0.2049；类别中位数如 Lending 0.132→钳制 0.2、Dexs 0.342、Basis Trading 0.654；样本 <4 的类别（如 Prediction Market 中位数 400、Token Locker 18.98）一律回落全局中位数，避免单样本噪声。
- `growth = 1 + 0.5 × clamp(change_7d, −50, +100)/100`；`age = 0.7 + 0.3 × min(无币年数/3, 1)`（未知上币日按 1 年）；`chains = 1 + 0.05 × min(链数−1, 4)`，上限 1.2。
- 排除规则（通用类别规则，无名单硬编码）：有币即排除（mcap/gecko_id/symbol 任一非空）；衍生品排除：类别 Bridge / Canonical Bridge / Liquid Staking / Liquid Restaking / Restaked BTC / CEX、版本后缀名、whole word wrapped/staked/staking、交易所名前缀。
- 排名后强制严格单调递减（实测 178 行无并列需调整）。

## 本地验证结果（2026-12-04 22:35，密封快照）

- 运行：`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../starter/input/snapshot.json`
  - 输出：758 个协议、watchlist 40 个、**board 178 行（40 watchlist + 138 early）**、live 24 个
  - 头部：#1 Steakhouse Financial $593,137,929（TVL $2.75B）、#2 Gauntlet $353M、#3 Veda $336M；尾部约 $715K
  - board.json 241 KB（≤8 MiB）、data.js 233 KB、dossier.json 711 KB（≤1.5 MiB）
- **确定性：两次运行 `diff -r` 字节完全一致。**
- **7 项门禁本地自检全过**（自检脚本在仓库外的 `~/workspace/makefun-token-radar/check-gates.mjs`，按 RULES.txt 的 gate 定义实现）：
  - dashboard_files PASS（3 文件，24,018 字节；无外部 http(s) 引用）
  - board_file PASS（178 行）
  - sorted_by_value PASS（rank 1..178，严格递减）
  - coverage PASS（40/40 watchlist）
  - farm_steps PASS（每行 6 步，每步 124–175 字符）
  - screenshots PASS（3 张，1280×800）
  - dossier_matches PASS（711,614 字节，与 buildDossier 重算逐字节一致）
- **页面重算一致性**：对全部 178 行用页面公式重算 implied value，0 处不符（修复过一处：r_cat 曾四舍五入导致首行差 $9,041，现存全精度）。
- **截图**：Playwright + Chromium headless shell（`~/.cache/ms-playwright/chromium_headless_shell-1148`）+ 本地 loopback HTTP 服务实拍，无页面报错。1-board：178 行榜单；2-detail：Steakhouse Financial 详情（推导表 + 6 步 farm 计划全可见）；3-filtered：Lending 筛选 14 行。修过两个真实 bug：hash 路由只改 hash 不重载页面、筛选 hash 不重渲染。
- 截图脚本在 `/tmp/pwtest/shot.mjs`（开发工具，不进仓库）。

## 还缺什么（按 BUILD_PLAN 第 7 阶段推进）

1. **GitHub 仓库未建**：在 `wufeifan128-cloud` 下新建公开仓库 `token-radar-01`（竞赛开启 2026-11-14 之后新建、MIT 许可证），把本目录文件推上去。注意：不要重写历史、不要设私有。
2. **kit 的 `check` 未跑**：需在仓库内跑 `node cli/makefun.mjs check --kit . --repo <仓库> --transcripts transcripts.tar.gz`，它要 API key 与 transcripts——见下条。
3. **Transcripts（最高风险）**：本阶段代码是**本子 agent 会话**里用文件工具写出来的。提交时必须用 kit 的 `bundle` 打包“构建该条目的 agent 会话”，且须满足 9 项门禁（≥30% 代码复现率、main.ts 至少一行会话自写、≥5 个助手回合、含 provider token usage、至少一文件经 ≥2 次助手消息修订等）。**关键**：正式构建会话必须从一开始就可被 bundle 读取；本调研/计划会话不是构建会话。提交前先跑 `bundle --dry-run` 确认能找到会话；若本子 agent 会话不能被 bundle 读取，需在可记录的 harness（主 agent 直接下达指令的构建会话，或 Superbot 桌面端）里重走一次构建，或按 skill.md 的 handed-over 方式导出（注意：handed-over 会话排名照算但不占付费名次）。
4. **首次提交未做**：计划 12-09–12-10 提交第 1 次锁定资格；每日最多 5 次、总计 10 次，最后一次为准。提交需用户钱包签名（10 分钟有效），由用户本人在浏览器/kit 里完成，**不要把私钥/助记词/密码交给任何 agent**。
5. **后续迭代**：对照 house 仪表盘与 provisional rate 优化（模型解释、farm 具体性、仪表盘易用性）；每次改动后重跑门禁再提交。

## 安全记录

- 未注册、未登录、未提交、未 push；未索要、未记录任何私钥、助记词、密码、API Key。
- kit tarball 仅下载并只读解压，未执行其中 CLI/脚本；唯一执行的外部程序是官方 Chromium headless shell（Playwright 安装）与本仓库自己的 main.ts。
- 仓库内无任何密钥；`.makefun/owner.json` 只有公开钱包地址。

## 第二阶段：transcripts 打包 + 官方 check（2026-12-05 00:07 CST 完成）

> 结论先行：**transcripts 已打包成功，官方 check 14 pass、0 fail、6 skip，提交时查的 5 项本地条件均已满足。提交包已准备好，只差 API key 与用户钱包签名提交。**

### Usage 行

- 从 muse.db 查到两个构建会话的 usage 共 144 行，写入 `~/workspace/makefun-token-radar/muse-usage.jsonl`（逐行 JSON，逐行核对过，分 5 批写入后校验：144 行、无重复 message_id、builder 行在内、键齐全）。
  - 主 agent `f1bc9e15-c545-46fa-a97b-06d103074b22`：143 行；构建子 agent `b59d89b2-8b0c-4033-84be-ef0e5bd3c2a5`：1 行（input 10,135,127 / output 44,611，created_at 1796394937）。
  - 注意：两个会话的 model 字段均为 `ipnext/avocado-5.17-v2`（与 bundle 帮助所说一致：Muse app 构建中它与 muse-spark-1.3 视为同一模型）。

### Bundle（transcripts.tar.gz）

- 文件：`~/workspace/makefun-token-radar/transcripts.tar.gz`，381,629 字节，sha256 `2993ba48f074d9aa32a821b9b136fc1c2442f582a3a00b211b9f3d215d079546`，内含 5 个文件。
- 命令（与计划略有不同，原因见下）：`bundle --repo . --out transcripts.tar.gz --no-discover --session <builder 会话文件> --session <主 agent 会话文件> --muse-usage ../muse-usage.jsonl --mcp none --harness muse-app --provider meta --model muse-spark-1.3 --effort default`
- 打包结果：2 个会话（builder 47 turns / 175 行，含 1 条 usage；主 agent 49 turns / 112 行，含 14 条 usage）；144 条 usage 行读入，15 条附上，129 条因早于构建开始而按预期排除；系统提示已上传，指令文件 1 个，MCP 服务器：无。
- **为何用 --no-discover + --session**：默认发现还会捡到本次打包子 agent 本人（9640fabe-9d01-4e73-a32d-ecd0ca0a96da）的会话（58 turns / 137 行），它只做了 usage 导出与 bundle/check，没有写参赛代码，且它的 usage 行要等本轮结束才写入数据库，捡进来会多出 1 个 0 usage 行的会话。只打包两个真正构建的会话更干净。本轮结束后主 agent 如需把打包会话也纳入，可再跑一次 SELECT（含 9640fabe 的 agent_id）并重新 bundle。

### 官方 check（MAKEFUN_OFFLINE=1，带 transcripts，commit 88b8716）

- **14 passed，0 failed，6 skipped，5 checked at submission**；结语：`ok: every check run here passes; the rest are the site's at submission`。
- 通过的 transcript 门禁：transcripts_present（2 个会话）、transcripts_recorded、thinking_wellformed（189 条消息、85 个工具结果各有对应调用）、thinking_in_window（202 个时间戳全在 2026-11-14 开赛至本次接收之间）、**thinking_reproduces（589/1289 行 = 45.6%，要求 ≥30%；main.ts 有 10 行会话自写）**、thinking_turns（72 个带文本/思考的助手回合，要求 ≥5）、**thinking_priced（15 条 usage 记录，均可定价）**、thinking_revised（dashboard/app.js 由 5 条消息写成，main.ts 由 1 条）、transcripts_run_record、thinking_own_work（589/1289 行为 agent 自写，0 行来自他人条目或下载）。
- 通过的其余项：competition_open、snapshot、license_osi、entrypoint。
- Skip：prerequisites、strategy_note、committed_secret（未给 --dotenv）、thinking_committed（未签名，提交时签）、thinking_on_task、thinking_fresh（GitHub 仓库无 beacon root）。
- 提交时查的 5 项（本地条件均已满足，待服务端确认）：repo_public（仓库已公开）、repo_owner（.makefun/owner.json 已在仓库内）、repo_created_after_open（仓库建于 2026-12-04，在 2026-11-14 开赛之后）、commit_in_repo（88b8716 已 push）、duplicate_snapshot（代码为新写，与 starter 不同，待服务端比对）。
- 小提示：gitleaks 未安装，transcripts 仅用内置规则脱敏（服务端也会跑 gitleaks）。

### 还缺什么（提交前）

1. **make.fun API key**：提交需 API key（通过 `makefun login` 的用户连接流程获得，由用户本人在浏览器/手机上批准；不要把 key 发在聊天里）。
2. **钱包签名提交**：提交时需用户本人在 Phantom 里签名（签名 10 分钟有效、仅用一次）；提交命令由主 agent 在用户确认后执行。
3. **提交本身未做**：按原计划 12-09–12-10 首次提交锁定资格；每日最多 5 次、总计 10 次，最后一次为准。截止 2026-12-14 18:00 北京时间。
4. 未改动 GitHub 仓库（未 push 新内容）、未登录、未索要任何私钥/助记词/密码/API Key；只运行了 kit CLI（bundle / check）与本地自检脚本。

## 第三阶段：仪表盘第二阶段（2026-12-06 完成）

> 结论先行：**三处缺口全部改完，7 项本地门禁全过，两次运行字节一致，三张截图已重拍并肉眼检查过。** 价值模型核心公式未动，board 仍为 178 行、排名与 implied value 与第一阶段一致（#1 Steakhouse Financial $593,137,929，尾部 $715,242）。

### 改了什么

- `dashboard/app.js`：加 TVL 区间筛选。两个数字输入（Min TVL $ / Max TVL $，单位美元，可留空），与现有搜索、类别、链、watchlist-only 筛选叠加工作；输入时只重渲染表格（不丢输入焦点）；“Clear filters” 会同时清空 TVL 区间。
- `lib/model.ts`：farm 计划第 3、4 步按类别差异化。新增 `weeklyActionFor` 与 `holdActionFor`（与 `actionFor` 同一套类别分支顺序，无硬编码协议名）：借贷类第 3 步“每周还一部分款/调抵押率”、DEX 类“每周调一次区间/收一次手续费”、Risk Curators/Allocator 类“每周复核 vault 配置”、RWA 类“每周查收益计提”等；第 4 步按类别写持有方式（借贷防清算、DEX 费用复利、质押锁仓复利等）。每行仍 6 步，每步 20–600 字符，金额与耗时仍按 TVL 分档，全部由协议字段纯函数生成、确定性。
- `dashboard/styles.css`：榜单表容器 `.table-scroll` 加 `overflow-x: auto`，表 `min-width: 640px`，另加 640px 以下 media query（标题/统计卡片缩小、搜索框占满行、单元格收紧）。配色与数据未动。
- `screenshots/`：三张全部重拍替换（见下）。

### 验证结果（全部实测，2026-12-06）

- **确定性**：`MAKEFUN_OUTPUT_DIR=out node main.ts --input ../starter/input/snapshot.json` 跑两次，`diff -r out out2` 无差异；含新截图重跑一次后再次两次运行仍字节一致。
- **7 项本地门禁全过**（`node ../check-gates.mjs out ../starter/input/snapshot.json`）：dashboard_files PASS（3 文件，25,903 字节）、board_file PASS（178 行，263,808 字节）、sorted_by_value PASS、coverage PASS（40/40）、farm_steps PASS（每行 6 步，每步 124–223 字符）、screenshots PASS（3 张）、dossier_matches PASS（714,857 字节，逐字节一致）。
- **farm 差异化实测**：第 3 步全站 178 行各不相同（类别模板 × 协议名/链/金额），第 4 步 169 种不同文案（其余仅因持有天数相同而相同）；第一阶段第 3 步全站只有 1 种文案。
- **截图**：已安装的 Chromium 131 + Node 24 标准库 CDP 脚本实拍（`/tmp/shot2.mjs`，开发工具，不进仓库；未下载任何东西），1280×800：`1-board.png` 155,975 字节（榜单，TVL 两个输入框可见）、`2-detail.png` 204,646 字节（Steakhouse Financial 详情弹窗，推导表 + 6 步 farm 计划全可见）、`3-filtered.png` 155,125 字节（TVL $100M–$1B 筛选，实测“23 of 178 rows match”，与 board.json 中该区间行数一致）。三张均 ≤512 KiB，肉眼检查过。
- **窄屏实测**：390px 宽视口下表容器 `scrollWidth 640 > clientWidth 366`、`overflow-x: auto` 生效，6 列完整可横滑、不挤压（截图存 `/tmp/narrow-390.png`，不进仓库）。
- **基线对照**：改前先跑过一次，178 行、7 项门禁全过、step3 只有 1 种文案；改后排名与 implied value 未变（首尾值与第一阶段记录一致）。

### 遗留事项

1. **transcripts 包已过期**：`~/workspace/makefun-token-radar/transcripts.tar.gz` 是第一阶段代码的会话记录，不含本次改动；提交前需重新打包（bundle），并确认本次构建会话可被 kit bundle 读取。
2. **官方 check 需重跑**：本地 7 项门禁已过，但 kit 的 `makefun.mjs check` 尚未针对新 commit 重跑。
3. **GitHub 需重新 push**：本次改动只在本地工作区（`git status`：app.js、styles.css、model.ts、三张截图、PROGRESS.md 已改，未 commit、未 push；`out/`、`out2/` 已清理）；无 token，本次未 push，需主 agent/用户用新 token 推上去后再提交。
4. 未提交到 make.fun，未碰 `~/.makefun/` 凭证，未下载任何东西。

## 第四阶段：提交前准备 — transcripts 重打 + 官方 check 重跑（2026-12-08）

### 已完成

- **kit 已更新**：本地 CLI 原 `56e366fd` 已过期，从官网重下，CLI hash `057e8260050aa81412cfa044434935b03d047627533d87a8a457d50b2fb7f457`；密封快照一致（758 协议/40 watchlist），RULES.txt 仅 4 处措辞改动，无门禁阈值变化。旧 kit 备份 `/tmp/starter-old-2026-12-04.tar.gz`。
- **transcripts 重打并替换**：新包 1,683,643 字节，sha256 `c26b81b3ee0ab4de561c4d2224cc27712349f101b24bb4071fb084fd080c286b`；含 3 个会话（第一阶段 builder `b59d89b2` 47 turns、主 agent `f1bc9e15` 324 turns、第二阶段 builder `5c35d6d5` 27 turns），usage 233 行、104 行附上；旧包（381,629 字节，sha256 `2993ba48…`）备份在 `/tmp/transcripts-2026-12-04.tar.gz`。
- **官方 check 重跑**（`MAKEFUN_OFFLINE=1 node cli/makefun.mjs check --kit . --repo ../token-radar-01 --worktree --transcripts ../transcripts.tar.gz`，新 kit）：**14 passed，0 failed，7 skipped，5 checked at submission**，`ok: every check run here passes`。完整日志 `/tmp/makefun-check-2026-12-08.log`。
  - thinking_reproduces：676/1401 行 = **48.2%**（要求 ≥30%；上次 45.6%），main.ts 有 10 行会话自写。
  - thinking_priced：104 条 usage 记录，均可定价；thinking_turns：291 个助手回合；thinking_revised：dashboard/app.js 由 8 条消息写成。
  - thinking_wellformed：737 条消息、268 个工具结果各有对应调用；thinking_in_window：836 个时间戳全在开赛至接收之间；thinking_own_work：676 行 agent 自写，0 行来自他人条目或下载。
  - 5 项 at submission 待提交时由站点核查：repo_public、repo_owner、repo_created_after_open、commit_in_repo、duplicate_snapshot。
  - 注意：gitleaks 未安装，transcripts 仅用内置规则脱敏（站点也会跑 gitleaks）；dossier_size 为 skip（仓库内无 out/dossier.json）。

### 遗留事项

1. **GitHub 需重新 push**：第二阶段 7 个文件仍未提交（PROGRESS.md、dashboard/app.js、dashboard/styles.css、lib/model.ts、三张截图），HEAD 仍是 88b8716；需用户重新给 GitHub token（走安全卡片）后 push。
2. **提交需用户本人在 Phantom 钱包签名**（10 分钟有效、仅用一次）；首次提交计划 12 月 9–10 日，截止 12 月 14 日 18:00（北京时间）。
3. 未提交到 make.fun，未碰 `~/.makefun/` 凭证。

## 第五阶段：冲第一迭代 — radar-3 + farm 加深 + 仪表盘打磨（2026-12-09 完成）

> 结论先行：**模型、farm、仪表盘三处全部改完，7 项本地门禁全过，两次运行字节一致，三张截图已重拍并肉眼检查过，页面重算与 board 零出入。** 价值模型核心公式未变（implied = TVL × R × growth × age × chains），但 R 的估法换了：radar-2 的“样本 <4 直接回落全局中位数”硬断点被部分池化收缩取代。**前 5 名身份不变**，前 10 类别构成不变；中段排名洗牌较大（163/178 行移动），原因是几乎每个类别的 R 都动了，榜单中段数值密集、小变化也会换位。

### 为什么改 R（分布实测，/tmp/analyze.mjs）

- 128 个有币可比协议，mcap/TVL 比率 p25 0.048、p50 0.223、p75 1.06、p95 12.16、最大值 400.2（一个 TVL 仅 $6.6M 的协议）。分布极度右偏，小样本中位数不可信。
- radar-2 下 99/178 行（含 watchlist 26/40、含榜首 Steakhouse）直接取全局中位数 0.2138，类别证据被整段丢掉。
- 增长：change_7d 中位数 -6.81%、p5 -16.7%、p95 +11.2%，钳制 [-50, +100] 只在 340 个值里各卡住 1 个和 3 个；年龄：中位数 1.41 年、p90 3.15 年，3 年封顶只饱和 34/318 个；链数：192/342 单链、62 个超 5 链。**增长、存续、多链三因子经分布校验后维持原式**，不是没校准，是校准后认为原参数合理。

### radar-3（lib/model.ts，MODEL_VERSION='radar-3'）

- **R_cat = 类别可比协议 mcap/TVL 中位数（3.0 处缩尾）→ 对数空间向全局中位数收缩，权重 n/(n+12) → 钳制 [0.2, 3.0]。** 缩尾修掉偶数样本中位数失真（Token Locker 两可比 0.07x 与 18.98x，原中位数 9.52x 是单个异常值造成的）；收缩权重按快照的对数离散度定：1 个可比只占 1/13 的话语权，12 个占一半。无可比类别仍取全局中位数。
- **每行附证据**：board.json 的 model 字段新增 `r_cat_peers`（可比数）与 `r_cat_peer_median`（缩尾后类别中位数），详情页推导表直接展示，评委可逐行审计。
- **试过又否掉的两个变体**（都跑过 main.ts 对比过排名，记录在案以免重走）：
  - 收缩 k=4：Risk Curators R 0.214→0.362（+69%），前 10 被单一类别占 6 席，174/178 行移动——单个 $11.8M TVL 的 api3（2.97x）话语权过大，像模型 artifact，否掉。
  - 可比加 $50M TVL 门槛：Dexs 只剩 1 个可比（3.0x），薄类别更吵不更稳，否掉。
- 增长、存续、多链因子公式与参数不变（见上分布校验）。

### 排名变化（radar-3 vs radar-2，178 行）

- 前 10：#1 Steakhouse Financial $593,137,929→$726,293,304（R 0.214→0.262，1 个可比 2.97x，大幅贴现后）；#2 Gauntlet $353M→$433M；#3 Veda $336M→$314M；#4 USDD $212M→$203M；#5 upshift $119M→$112M；#6 nonce-capital（原 #7）；#7 bittensor-dtao（原 #6，Dexs R 0.342→0.268）；#8 rockawayx（原 #11）；#9 onre（原 #8，RWA R 0.275→0.238）；#10 hyperithm（原 #13）。**前 5 身份不变，前 10 类别构成不变**（Risk Curators、Onchain Capital Allocator、CDP、Dexs、RWA）。
- 163/178 行移动，81 行移动 ≥5 位；前 40 进出各 3 个：进 tulipa-capital #41→#35、re7-labs #46→#37、shift-defi #43→#39；出 manta-cedefi #33→#46、liminal-basis #34→#52、drakewell #35→#56（Basis Trading R 0.654→0.323：7 个可比离散极大，中位数向全局收缩一半）。
- 全局中位数 0.2138 不变；取全局中位数的行从 99 行降到 14 行（无可比类别）。

### Farm 计划加深（lib/model.ts）

- Gas 按协议首链分档：Ethereum 主网贵（首笔 $5–$10、建仓 $8、每周 $5），其余链便宜（首笔 <$1、建仓 $2、每周 <$1）——按链名的一条通用规则，非协议名单。
- DEX 类第 2 步写明资产：USDC + 链原生代币做市（原只写“提供流动性”）。
- 仍每行 6 步，每步去空格后 124–229 字符（0 项超标）；第 3 步全站 178 种不同文案，第 4 步 169 种。

### 仪表盘（dashboard/app.js、styles.css）

- 方法论面板重写为 radar-3（页面可见位置，评委在 dossier 里读到）：收缩公式、缩尾、钳制、128 个可比、权重含义；“Model radar-2”字样全部改为动态 `DATA.model_version`。
- 榜单摘要条（新增）：Top 3 + 榜单总 implied $3.42B + 中位行 $3.8M。
- 类别色标（新增）：类别名哈希到 8 色圆点，同一类别恒同色；表格 tag 内展示。
- 详情推导表新增 R 的证据行（可比数、类别中位数、向全局收缩后的值）；详情弹窗收紧间距（padding/margin），6 步 farm 计划在 800px 高内完整可见。
- 离线不变：无外部引用；dashboard/ 源码 28,195 字节（<64KB）；页面重算与 board **0/178 出入**。

### 验证结果（全部实测，2026-12-09）

- **确定性**：`MAKEFUN_OUTPUT_DIR=out node main.ts --input ../starter/input/snapshot.json` 跑两次，`diff -r out out2` 无差异（改 dashboard 后又重跑一次，仍一致）。
- **7 项本地门禁全过**（`node ../check-gates.mjs out ../starter/input/snapshot.json`）：dashboard_files PASS（3 文件，28,195 字节）、board_file PASS（178 行，276,777 字节）、sorted_by_value PASS、coverage PASS（40/40）、farm_steps PASS（每行 6 步，124–229 字符）、screenshots PASS（3 张）、dossier_matches PASS（748,113 字节，逐字节一致）。
- **截图**：headless Chromium（Playwright chromium_headless_shell-1148）+ Node 标准库 CDP 脚本（`/tmp/shot3.mjs`，开发工具，不进仓库）实拍，1280×800：`1-board.png` 167,766 字节（榜单、摘要条、方法论面板、类别色标可见）、`2-detail.png` 215,042 字节（Steakhouse Financial 详情，推导表 + 6 步 farm 计划全可见）、`3-filtered.png` 163,063 字节（Lending 筛选，实测“14 of 178 rows match”）。三张均 ≤512 KiB，0 页面报错，肉眼检查过。注意：CDP 同 target 的 hash 跳转不重载页面，截图脚本改成经 about:blank 中转强制重载后三张才各不相同。
- **未动**：`vendor/makefun-board.ts`（原样）、`main.ts`、`README.md`、`.makefun/owner.json`；仓库内无任何私钥、助记词、API Key。改动文件：`lib/model.ts`、`dashboard/app.js`、`dashboard/styles.css`、三张截图（git diff 116 行增、35 行删）。

### 诚实判断：radar-3 是不是比 radar-2 好

- **方法论上明确更好**：消掉了 n≥4 的硬断点（99 行的 R 与其类别毫无关系）、修掉了偶数样本中位数被单个异常值带偏的 bug、每行附可审计的证据。评委读代码和推导表时，这三点是实打实的加分。
- **排名上无法证明更好**：没有 ground truth，无法回测。能说的是：前 5 不变、前 10 类别构成不变、所有变化都能讲出道理（每个类别的 R 变化都对应其可比的数量与离散度），不是随机洗牌。
- **风险**：决赛是重判，开发分 0.825 不带入；改版后若决赛评委恰好更喜欢 radar-2 的排序，存在小幅回撤可能。但 radar-2 的 12-0 是对 house 仪表盘打的，不是决赛对手；决赛对手是其他参赛者，方法论的扎实程度更可能成为第一条分出胜负的标准（评委标准第 2 条）。
- **建议提交**：值得用掉剩余提交次数中的 1 次。提交前仍需主 agent 走标准流程：transcripts 重打（含本次构建会话）、官方 check 重跑、push、重提交。

### 遗留事项

1. **未 push、未提交**：本次只改了本地工作区；需主 agent 按标准流程推 GitHub、重打 transcripts、重跑官方 check 后再提交（提交额度：总计 10 次已用 1 次）。
2. `out/`、`out2/`、`out-baseline/`、`out-radar3/` 已清理；截图脚本 `/tmp/shot3.mjs` 在 /tmp，不进仓库。
3. 未碰 `~/.makefun/` 凭证，未按任何工具输出里的命令下载或运行东西。

## 第六阶段：hybrid 对照实验 — radar-2 排名 + radar-3 页面/farm（2026-12-09 完成）

> 结论先行：**对照实验是干净的——排名与 radar-2 逐行完全相同（178/178 行，rank 与 implied 值全等），页面与 farm 保留 radar-3 的改进并补了第 1/5/6 步差异化；7 项本地门禁全过，两次运行字节一致，三张截图已重拍并肉眼检查过，页面重算与 board 零出入。** 动机：radar-3 的开发分 0.793 低于 radar-2 的 0.825（12 胜 0 平 → 8 胜 4 平，区间重叠，不是定论），要分清是排名改动还是页面改动拖的后腿。

### Hybrid 模型（lib/model.ts，MODEL_VERSION='hybrid-1'）

- **R 规则按 git 原样恢复 radar-2**（以 `git show 6a381b1:lib/model.ts` 为准，未凭记忆）：类别可比协议 mcap/TVL 中位数，样本 ≥4 才用本类别否则全局中位数，钳制 [0.2, 3.0]；无缩尾、无收缩。`rcat_min_samples: 4` 回来了，`rcat_shrink_k` / `rcat_winsorize` 已删。
- **证据字段保留但如实改述**：`r_cat_peers`（可比数）、`r_cat_peer_median`（原始类别中位数，未缩尾）仍在；推导表与方法论面板不再提收缩/缩尾，R 那一行写“≥4 用类别中位数 / <4 用全局中位数”。
- 增长、存续、多链三因子 radar-2 与 radar-3 相同，未动。方法论面板写明“这是一次对照实验：排名用 radar-2 的规则，页面与 farm 用 radar-3 的改进”。
- **排名对照（实测，非 PROGRESS 记录比对）**：用 `git archive 6a381b1` 在 /tmp/radar2 跑出 radar-2 的 board，与 hybrid 的 board 逐行比对——**178/178 行 rank 与 implied 值完全相同**。前 10：#1 Steakhouse Financial $593,137,929、#2 Gauntlet $353,258,563、#3 Veda $335,717,823、#4 USDD $212,357,371、#5 upshift $119,300,694、#6 bittensor-dtao $89,089,824、#7 nonce-capital $78,160,467、#8 onre $70,798,208、#9 opentrade $64,720,474、#10 plume-vaults $62,166,953。榜单总 implied 回到 $3.29B（radar-3 是 $3.42B）。

### Farm 第 1/5/6 步差异化（lib/model.ts）

- 第 1 步按协议首链写钱包类型（通用映射，无协议名）：EVM 系默认 MetaMask/Rabby；Solana→Phantom/Solflare、Bitcoin→Unisat/Xverse、Sui、Aptos→Petra、Stellar→Freighter、XRP→Xaman、Algorand→Pera、Tron→TronLink、Starknet→Argent/Braavos、Cosmos 系→Keplr、Bittensor/Bifrost/Stacks/Qubic/Canton/Proton 各有对应。**17 种文案**。
- 第 5 步按类别写领什么（DEX 领手续费与 LP 奖励、借贷领积分、质押领奖励、永续结算 funding 领返佣等），保留“只从官方链接领、绝不付费领”的安全句。**14 种类别模板**（全站 178 行因协议名不同而各不相同）。
- 第 6 步按类别写记什么（DEX 记池子与区间、借贷记抵押率、质押记收据与解锁日等）。**15 种文案**。
- 仍每行 6 步，每步去空格后 124–251 字符；成本与耗时保留（gas 仍按首链分档、DEX 第 2 步仍写明资产）。修过一个真 bug：初版钱包名前带了冠词，写出过 "Use a fresh an EVM wallet"——已去掉，复查 178 行无双冠词。

### 仪表盘（dashboard/app.js、styles.css）

- 方法论面板重写为 hybrid 的真实规则；详情推导表 R 行按 radar-2 规则写证据（Steakhouse：1 个可比、类别中位数 2.9747、样本不足故用全局 0.2138）。摘要条、类别色标未动。
- 详情弹窗间距收紧（detail-inner、kv、h3、derive 单元格、farm 行距、note 边距）约 34px：初版截图第 6 步在 800px 高内被截断半句，收紧后 6 步完整可见（与 radar-3 截图对照确认）。

### 验证结果（全部实测，2026-12-09）

- **排名对照**：与 /tmp/radar2 的 radar-2 board 逐行比对，178/178 行 rank 与 implied 值完全相同（见上）。
- **确定性**：`MAKEFUN_OUTPUT_DIR=out node main.ts --input ../starter/input/snapshot.json` 跑两次，`diff -r out out2` 无差异（CSS 收紧后又重跑一次，仍一致）。
- **7 项本地门禁全过**（`node ../check-gates.mjs out ../starter/input/snapshot.json`）：dashboard_files PASS（3 文件，28,394 字节）、board_file PASS（178 行，292,376 字节）、sorted_by_value PASS、coverage PASS（40/40）、farm_steps PASS（每行 6 步，124–251 字符）、screenshots PASS（3 张）、dossier_matches PASS（759,084 字节，逐字节一致）。
- **页面重算**：按 app.js 的公式对 178 行重算 implied，**0 出入**。
- **截图**：headless Chromium + Node 标准库 CDP 脚本（`/tmp/shot3.mjs`，开发工具，不进仓库）实拍，1280×800：`1-board.png` 165,926 字节（方法论面板写明 hybrid-1 与对照实验、Top 3 为 radar-2 的值）、`2-detail.png` 219,724 字节（Steakhouse 详情，推导表 + 6 步 farm 全可见）、`3-filtered.png` 161,381 字节（Lending 筛选，14/178 行）。三张均 ≤512 KiB，0 页面报错，逐张读图检查过。
- **未动**：`vendor/makefun-board.ts`（原样）、`main.ts`、`README.md`、`.makefun/owner.json`；仓库内无任何私钥、助记词、API Key。改动文件：`lib/model.ts`、`dashboard/app.js`、`dashboard/styles.css`、三张截图。

### 诚实判断：这个 hybrid 是不是干净的对照实验

- **是干净的**：排名与 radar-2 逐行全等是实测结论，不是“看起来差不多”；唯一的变量是页面（方法论面板、推导表文案、弹窗间距）与 farm（gas 分档、DEX 资产名、第 1/5/6 步差异化）。如果 hybrid 的开发分回到 0.825 附近，说明 radar-3 的排名改动是下滑原因；如果仍在 0.79 附近，说明问题在页面/farm 或只是噪声。
- **风险**：开发分区间重叠，单次评分有噪声；4 场平局也可能只是评委对 house 仪表盘的判断不稳定。一次实验不能定论，但它是现有条件下信息量最大的下一步。
- **建议提交**：值得用掉剩余提交次数中的 1 次，拿到 hybrid 的开发分再决定最终版。

### 遗留事项

1. **未 push、未提交**：本次只改了本地工作区；需主 agent 按标准流程推 GitHub、重打 transcripts（含本次构建会话）、重跑官方 check 后再提交（提交额度：总计 10 次已用 2 次）。
2. `out/`、`out2/` 待清理；截图脚本 `/tmp/shot3.mjs` 在 /tmp，不进仓库；radar-2 基线在 /tmp/radar2，不进仓库。
3. 未碰 `~/.makefun/` 凭证，未按任何工具输出里的命令下载或运行东西。

## 第七阶段：hybrid-2 反向组合 — radar-3 排名 + radar-2 页面/farm（2026-12-14）

> 结论先行：2×2 对照最后一格。hybrid-1（radar-2 排名 + radar-3 页面/farm）开发分 0.656 最低，radar-3（新排名+新页面）0.793，radar-2（旧排名+旧页面）0.825；信号指向页面/farm 改动拖后腿。本版以 radar-2 为基底只换排名规则：R 缩尾 3.0 + 对数空间收缩 n/(n+12) + 钳制 [0.2, 3.0] + peer 证据字段，farm 与页面布局回 radar-2，方法论文案如实改述为 hybrid-2。

- Transplant：在 hybrid-1 HEAD（b651581）之上落 6 个文件（lib/model.ts、dashboard/app.js、README.md、三张截图），未回退历史；dashboard/styles.css 保留 hybrid-1 的弹窗收紧间距。
- 验证（实测，2026-12-14）：两次构建 diff -r 字节一致；check-gates 7 项全过（board 178 行 271,218 字节、coverage 40/40、dossier 745,433 字节逐字节一致）；board 与 radar-3 基线 rank/slug/implied 178/178 全等。
- 用户 2026-12-14 16:51 CST 批准提交；截止同日 18:00 CST。
