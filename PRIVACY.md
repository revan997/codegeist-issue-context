# Privacy Policy — Issue Context Brief for Jira

Last updated: 21 December 2026

Issue Context Brief is a Forge app that runs entirely inside Atlassian's
Forge platform.

- **What it reads:** When a user opens the panel on a Jira issue, the app
  reads that issue's fields (summary, status, assignee, reporter, priority,
  due date, created/updated dates, labels, issue type, project, issue links,
  subtasks) and its most recent comment, using the Jira REST API **as the
  viewing user**. It can only see what that user can already see.
- **Scope:** The app requests a single scope, `read:jira-work`. It cannot
  create, edit, or delete anything.
- **Storage:** The app stores no data — no Forge storage, no database, no
  logs of issue content.
- **Sharing:** No data is sent to the developer or to any third party. There
  are no external network calls, analytics, trackers, or AI/LLM services.
- **Retention:** Nothing is retained after the panel response is rendered.

Questions: see `SUPPORT.md`.
