# Issue Context Brief for Jira

A Forge app for **Codegeist 2026**. It adds an **Issue Context Brief** panel to
every Jira issue that answers, in five seconds: *does this issue need me now,
and why?*

- **Attention score (0–100)** with a level (Low / Watch / High / Critical / Done)
- **Every point explained** — overdue, blocked by another issue, unassigned,
  high priority, stale (no update / no recent comment), open subtasks near the
  deadline
- **One concrete next step** (e.g. "Chase the blocker DEMO-7 (To Do) first.")
- **The facts**: status, assignee, priority, due date, last update, subtasks,
  labels, and the latest comment quoted with its author and age
- **Refresh button** to recompute after editing the issue

No AI model, no paid LLM, no external service, no storage. The score is
deterministic, unit-tested code over live Jira data, so it is explainable and
free to run.

## How it works

| Piece | What |
| --- | --- |
| Module | `jira:issuePanel`, Forge UI Kit (`render: native`) |
| Frontend | `src/frontend/index.jsx` — `@forge/react` components |
| Backend | `src/index.js` — `@forge/resolver` function `getIssueBrief` |
| Data | Jira REST v3 via `@forge/api`, **as the viewing user** (`api.asUser()`) |
| Scoring | `src/lib/brief.mjs` — pure functions, no dependencies |
| Scope | `read:jira-work` only (see `manifest.yml`) |

The resolver fetches the issue fields and the most recent comment
(`orderBy=-created&maxResults=1`) in parallel. Because it runs as the viewing
user, Jira permissions decide what is visible; the app can never show data the
viewer could not already see. Nothing is written back and nothing is stored.

## Testing instructions (for judges)

1. Open the installation link from the submission page while logged in as a
   **Jira site administrator**, choose your site, review the single
   `read:jira-work` scope, and install.
2. Open any Jira issue. On the right side of the issue view, open the
   **Issue Context Brief** panel.
3. Try these cases to see the score move (use **Refresh brief** after edits):
   - Set the due date in the past → overdue points appear, level rises.
   - Unassign the issue → +20, next step asks for an owner.
   - Link another open issue as **blocks this issue** → blocked warning and
     the next step names the blocker.
   - Move the issue to a Done status → score drops to 0, level **Done**.
4. No configuration, API keys, or external accounts are needed.

## Local development

Prerequisites: Node `^22.23.4 || ^24.22.1 || >=26.12.1` (Forge CLI 16.2.0
engines) and an Atlassian account with an API token.

```bash
npm install
npm run check        # unit tests (5) + tsc --checkJs over frontend/backend/lib
forge login          # Atlassian email + API token
forge register       # first time only: creates the app id in manifest.yml
forge lint
forge deploy         # development environment
forge install        # pick your Jira site + product when prompted
```

For the shareable installation link, deploy to production and enable sharing
in the developer console — exact steps in `SUBMISSION.md`.

> Note for this VM: Forge CLI config writes fail with `EPERM chown` under
> `~/.config`. Use `XDG_CONFIG_HOME=/tmp/forge-config FORGE_DISABLE_ANALYTICS=1`
> in front of `forge` commands here.

## Privacy

See `PRIVACY.md`. Short version: read-only, runs as the viewer, stores
nothing, sends nothing outside Atlassian.
