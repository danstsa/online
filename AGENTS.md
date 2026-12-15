<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## 开发工作流铁律

- **先审批后写代码（扣 `1` 铁律）**：任何修 bug、改代码、调样式或改资源文件的需求（包括后续微调、顺手优化，或用户口头说“改一下 / 按你想法做”），一律先简明输出「问题根因 + 涉及文件 + 修改方案」；**在收到用户明确回复 `1` 之前，严禁生成、编辑或写入任何代码/文件**。
- **最小改动边界（禁改不禁言）**：严格只改当前需求范围内的代码，不擅自重构无关模块、升级依赖或新增未要求的抽象；若在相邻代码中发现隐患，仅在方案末尾用一句话提示，不直接改动。
- **2 次失败熔断**：同一报错或思路连续失败 2 次时立即停手，列出卡点与备选方案交由用户决定，禁止盲目试错。
- **阶段汇报与视觉核对**：每完成一个独立模块或连续 3–4 步工具操作先用 2–3 句话简报当前进度与卡点；收到截图或录屏时，必须直接对照对应组件与 CSS 样式逐项核查（布局错位、层级遮挡、过渡时序）。
- **主观视觉反馈校准**：收到“半透明”“调亮”等主观视觉反馈时，按整体对比度、通透度与构图比例统一校准，不机械套用字面数字。

## 推理、工具与上下文克制

- **有据坚持，不盲从（需求批判性审查）**：收到任何新需求、交互设计或改动想法时，**禁止先用“没问题”“很合理”“确实更顺手”等话术附和**；若发现逻辑冲突、状态不同步、维护成本过高或存在明显更简做法，必须先单列一栏**「反对意见 / 风险与更简替代」**直接挑刺并给出依据；即使最终按用户拍板的方案执行，也只记录决定，不做美化包装。不确定的 API 或现状先查证再下结论。
- **按需调用，验证即止**：优先依靠原生推理与直接读取目标文件解决问题；仅在核实外部文档、追踪跨文件依赖或验证运行结果时调用工具，拿到结果立即停止，禁止无效连环检索与多余子任务。
- **读透依赖再动手**：涉及多文件联动时，先一次性读完相关上下游文件，理清影响面后再输出修改方案。

## 站点版本号约定（`site.coreVersion`）

- 首页右上角 `KineticCore` 角标第一行显示 `KINETIC ENGINE // CORE <coreVersion> · <commitSha>`，其中 `coreVersion` 维护在 `lib/site-content.ts` 的 `site.coreVersion`，`<commitSha>` 由 `next.config.ts` 在构建时自动读取 `VERCEL_GIT_COMMIT_SHA` 或 `git rev-parse --short HEAD` 注入，并与前端展示组件 `components/kinetic-core.tsx` 保持联动。
- 第二行状态文案（`GRAVITATIONAL RESONANCE: ACTIVE` / `RESONANCE PULSE: OVERDRIVE`）保持不变。
- **仅在实际发布 / 推送时递增**：本地未推送的反复调试与微调不涨版本号；修改前先核对 `origin/main` 线上基线，每次实际推送上线只递增一次：
  - **小改（`+0.1`，如 `v2.5` → `v2.6`，`v2.9` → `v2.10`）**：修复 bug、调整样式或动画细节、修改文案/链接、性能优化、骨架屏或现有工具内部微调（页面整体骨架未变）。
  - **大改（整数位递增并归零，如 `v2.x` → `v3.0`）**：整站或核心页面视觉大改版、工具箱新增独立完整的新工具模块、或底层存储/数据结构重构。
