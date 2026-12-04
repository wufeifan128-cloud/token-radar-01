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
