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

## 站点版本号约定（`site.coreVersion`）

- 首页右上角 `KineticCore` 角标第一行显示 `KINETIC ENGINE // CORE <coreVersion> · <commitSha>`，其中 `coreVersion` 维护在 `lib/site-content.ts` 的 `site.coreVersion`（当前基线为 `v1.0`），`<commitSha>` 由 `next.config.ts` 在构建时自动读取 `VERCEL_GIT_COMMIT_SHA` 或 `git rev-parse --short HEAD` 注入，无需手动修改。
- 第二行状态文案（`GRAVITATIONAL RESONANCE: ACTIVE` / `RESONANCE PULSE: OVERDRIVE`）保持不变。
- 每次代码改动后按以下规则递增 `site.coreVersion`：
  - **小改（`+0.1`，如 `v1.0` → `v1.1`，`v1.9` → `v1.10`）**：修复 bug、调整样式或动画细节、修改文案/链接、性能优化、骨架屏或现有工具内部微调（页面整体骨架未变）。
  - **大改（整数位递增并归零，如 `v1.x` → `v2.0`）**：整站或核心页面视觉大改版、工具箱新增独立完整的新工具模块、或底层存储/数据结构重构。
