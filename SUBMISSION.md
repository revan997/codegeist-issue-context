# Codegeist 2026 — submission pack: Issue Context Brief for Jira

Deadline: **22 Dec 2026, 12:00 PT = 23 Dec 2026, 03:00 WIB.**
Status when this was written (21 Dec 2026 ~22:00 WIB): code complete and
locally validated; **not yet deployed** — deployment needs an Atlassian
developer account + API token (steps below). Nothing here claims a live
install or a live video until those steps are actually done.

---

## 1. Devpost draft (copy-paste, fill the two bracketed links)

**Project name:** Issue Context Brief for Jira

**Tagline:** One Jira panel that tells you in five seconds whether an issue
needs you — and exactly why. No AI bill, no black box.

**Category:** Software *(confirm the exact label in the Devpost dropdown;
fallback: Business — it is a team-productivity app for Jira. Do not pick
Specialized.)*

**Built with:** Atlassian Forge, Forge UI Kit, Jira REST API v3,
`@forge/api`, `@forge/resolver`, `@forge/react`, Node.js 24

**Installation link:** [PASTE FORGE INSTALLATION LINK — step 6 below]

**Video:** [PASTE PUBLIC YOUTUBE LINK — step 7 below]

### Inspiration

Opening a Jira issue means hunting through status, dates, links, subtasks and
comments to answer one question: *does this need me now?* Deadline risk is
scattered across the page, so stale, unassigned or blocked work stays
invisible until it is already late. AI summaries can help, but they cost money
per call and can hallucinate. The signals needed are already in Jira — they
just need to be assembled and explained.

### What it does

Issue Context Brief adds a panel to every Jira issue with:

- an **attention score (0–100)** and level (Low / Watch / High / Critical /
  Done);
- **every point explained** — overdue or near due date, blocked by another
  open issue, unassigned, High/Highest priority, no update for 7/14+ days, no
  comments or a stale last comment, open subtasks with the deadline near;
- **one concrete next step**, e.g. "Chase the blocker DEMO-7 (To Do) first"
  or "Assign an owner so the deadline has someone accountable";
- **the facts in one place**: status, assignee, priority, due date, last
  update, subtask progress, labels, and the latest comment quoted with its
  author and age;
- a **Refresh brief** button so the score updates immediately after editing
  the issue.

### How we built it

A Forge `jira:issuePanel` module with UI Kit (`render: native`). The frontend
(`@forge/react`) invokes a resolver function that reads the issue and its most
recent comment through the Jira REST API v3 via `@forge/api`, **as the viewing
user**, so Jira permissions always decide what is visible. Scoring is a small
pure module (`src/lib/brief.mjs`) with unit tests — deterministic, explainable,
and free to run. The app requests a single scope, `read:jira-work`, stores
nothing, and makes no external calls. No LLM (paid or otherwise) is used.

### Challenges

- Getting the *latest* comment reliably: the issue payload's comment field is
  paginated, so the resolver queries the comment endpoint with
  `orderBy=-created&maxResults=1` in parallel with the issue fetch, and a
  comment failure never blanks the panel.
- Extracting readable text from Atlassian Document Format comment bodies.
- Calibrating the score so a healthy issue is 0, a done issue never alarms,
  and genuinely risky work (overdue + blocked + unassigned) reaches Critical —
  covered by unit tests for each case.

### Accomplishments

A genuinely useful, zero-cost panel with a single read-only scope: install it
and it works on every issue with no configuration, API keys, or external
accounts.

### What we learned

Most "AI summary" value for issue triage is actually deterministic signal
assembly. Explaining every point builds more trust than a fluent paragraph.

### What's next

A project-level dashboard gadget ranking the riskiest issues, per-team score
thresholds, and Confluence macro support — all still without an LLM bill.

### Testing instructions for judges

1. Open the installation link above while logged in as a **Jira site
   administrator**, choose your site, review the single `read:jira-work`
   scope, and install. No configuration or external accounts are needed.
2. Open any Jira issue and open the **Issue Context Brief** panel on the
   right side of the issue view.
3. To see the score move, edit the issue and press **Refresh brief**:
   - set the due date in the past (overdue points appear);
   - unassign the issue (+20, next step asks for an owner);
   - link another open issue as **blocks this issue** (blocked warning, the
     next step names the blocker);
   - move the issue to a Done status (score 0, level Done).

---

## 2. Checklist for parent/user (in order)

Accounts/browser steps are for the user/parent; CLI steps run in this VM at
`~/workspace/hackathons/codegeist/`. **Never paste the API token into chat or
a file** — type it only into `forge login` or the shell env of that session.

- [ ] **1. Atlassian developer account (free).** Sign up / log in at
      developer.atlassian.com. If prompted, create a free developer site
      (Atlassian Cloud Developer License) with **Jira** — note the site name
      (`<site>.atlassian.net`); it is the install/test target.
- [ ] **2. API token.** Create one at
      id.atlassian.com/manage-profile/security/api-tokens (label it e.g.
      `forge-codegeist`). Keep it in the browser/password manager only.
- [ ] **3. Login + register the app** (this replaces the placeholder app id
      in `manifest.yml` — verify it changed before deploying):

  ```bash
  cd ~/workspace/hackathons/codegeist
  export XDG_CONFIG_HOME=/tmp/forge-config FORGE_DISABLE_ANALYTICS=1
  forge login            # Atlassian email + API token from step 2
  forge register "Issue Context Brief"   # accept terms; personal space if asked
  grep 'id:' manifest.yml                # must NOT be all zeros anymore
  ```

  Alternative to `forge login`: `export FORGE_EMAIL=... FORGE_API_TOKEN=...`
  in that shell session only.
- [ ] **4. Lint, deploy (dev), install on the developer site, test live:**

  ```bash
  forge lint
  forge deploy
  forge install --site <site>.atlassian.net --product Jira
  ```

  Then open an issue on that site, open the **Issue Context Brief** panel,
  and run the four judge test cases above. Screenshot the real panel.
  If the panel errors, check `forge logs`; a known suspect is the
  `fields=` query encoding in `src/index.js` — fallback: drop the
  `?fields=...` parameter (fetch all fields) and redeploy.
- [ ] **5. Deploy to production** (required before sharing):

  ```bash
  forge deploy -e production
  forge install -e production --site <site>.atlassian.net --product Jira
  ```
- [ ] **6. Installation link.** Developer console
      (developer.atlassian.com/apps) → **Issue Context Brief** →
      **Distribution** → Distribution controls → **Edit** → choose
      **Sharing** (not "Sharing within organization" — judges are outside
      your org) → fill app details → **Save changes** → under
      *Installation link* select **Jira** → copy the link.
      - The form asks for company/department, a support contact, and a
        privacy-policy URL. Ready-made text: `PRIVACY.md` / `SUPPORT.md` —
        publish `PRIVACY.md` somewhere public (e.g. a public repo/gist) and
        paste that URL. Do not invent a URL that does not resolve.
      - Do **not** add a `licensing` entry to the manifest or submit to
        Marketplace — either kills the installation link.
      - Open the copied link once to confirm the install page loads.
- [ ] **7. Video.** Re-record scenes 3–4 of `video/VIDEO.md` as a live
      capture of the panel (storyboard + EN narration ready; draft mp4 at
      `video/issue-context-brief-demo.mp4`, ~2:10, captioned, mock scenes
      labelled). Upload to YouTube as **Public**, <5 minutes, title
      `Issue Context Brief for Jira — Codegeist 2026 demo`.
- [ ] **8. Submit on Devpost** (account vano-hunter26) before
      **23 Dec 2026 03:00 WIB**: paste section 1, add the installation link,
      YouTube link, category, and the testing instructions. Screenshot the
      confirmation.
- [ ] **9. After submitting:** keep distribution set to **Sharing** and do
      not deploy breaking changes until judging ends.

## 3. Local validation evidence (21 Dec 2026)

- Forge CLI `@forge/cli@16.2.0` installed globally (pinned; also a
  devDependency). Node v24.22.1 matches its engines
  (`^22.23.4 || ^24.22.1 || >=26.12.1`).
- `npm run check` passes: 5/5 unit tests for the scoring logic
  (`test/brief.test.mjs`) + `tsc --checkJs` over frontend, resolver and lib.
- `manifest.yml` parses; module/resource/function/scope wiring matches the
  official UI Kit issue-panel shape; runtime `nodejs24.x`.
- `forge lint` / `forge build` **cannot run before login** — both stop with
  `[NOT_LOGGED_IN]`. First real lint/deploy happens at checklist step 4.
  Also note the VM quirk: Forge config writes under `~/.config` fail with
  `EPERM chown`; `XDG_CONFIG_HOME=/tmp/forge-config` works (used above).

## 4. Blockers

1. **Atlassian developer account + API token + developer Jira site** — user/
   parent only (signup/browser). Blocks lint, deploy, install, link.
2. **Public privacy-policy URL** for the Distribution form — needs a public
   page; text is ready in `PRIVACY.md`.
3. **Live video scenes + YouTube upload + Devpost submit** — after deploy.
4. Unverified until first deploy: `forge register` flow for this manifest,
   Jira REST `fields=` encoding, and panel rendering on a real site. Each
   has a fallback noted in step 4; budget ~30–60 min for this loop.
