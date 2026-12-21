# Demo video — storyboard & narration

Draft file: `issue-context-brief-demo.mp4` (1920×1080, ~2:10, captioned, no
voice track). Rebuild any time with `python3 video/make_video.py`.

**Honesty labels:** scenes 3–4 are a **local mock with sample data** (labelled
on-screen); the score/reasons shown were computed by the real
`src/lib/brief.mjs` from that sample (`video/assets/sample-brief.json`).
**After deployment, re-record scenes 3–4 as a live screen capture** of the
panel on a real Jira issue and, if possible, add a voiceover reading the
narration below. If time runs out, the captioned draft is still truthful —
it never claims to be a live recording — but a live capture will score better.

| Time | Scene | Narration (EN) |
| --- | --- | --- |
| 0:00–0:14 | Title card | "Issue Context Brief for Jira — a Forge app built for Codegeist 2026. One panel that tells you, in five seconds, whether an issue needs you — and why." |
| 0:14–0:34 | The problem | "Opening an issue means hunting through status, dates, links and comments to answer one question: does this need me now? Deadline risk is scattered, stale or blocked work stays invisible until it is late, and AI summaries cost money and can hallucinate. The signals are already in Jira." |
| 0:34–1:00 | Panel (mock → replace with live capture: open an overdue, unassigned, blocked issue; open the panel) | "The panel shows an attention score, the single next step, and the facts behind it: status, assignee, priority, due date, last update and subtasks." |
| 1:00–1:24 | Why this score (mock → live: scroll the reasons; then fix the due date/assignee, hit Refresh, score drops) | "No black box. Each point names the exact signal — overdue, blocked, unassigned, stale — and the latest comment is quoted so you can judge for yourself. Fix the issue, hit Refresh, and the score moves." |
| 1:24–1:48 | How it works | "Under the hood: a Forge UI Kit issue panel, a resolver calling the Jira REST API as the viewing user, and deterministic, unit-tested scoring. One read-only scope, no paid LLM, no data leaves Atlassian." |
| 1:48–2:10 | Try it / close | "Install from the link on the submission page, open any Jira issue, and open the Issue Context Brief panel. Thank you!" |

## YouTube upload settings

- Title: `Issue Context Brief for Jira — Codegeist 2026 demo`
- Visibility: **Public** (required; unlisted/private may be rejected)
- Description: one line about the app + "Built with Atlassian Forge (UI Kit,
  Jira REST API). No paid LLM." + installation/testing steps from
  `SUBMISSION.md`.
- Length must stay **under 5 minutes** (draft is ~2:10).
