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
