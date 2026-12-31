---
name: capture-brag
description: Capture weekly or bi-weekly career wins from git history, merged PRs, Slack praise, or raw notes into `brag-logs/YYYY.md`, clarify missing impact details one question at a time, and promote confirmed facts to `source-of-truth/`. Use when the user wants to log recent work, mine git commits or PRs, record feedback/praise, or run a brag-document check-in.
---

# Capture Brag

Low-friction weekly or bi-weekly workflow for turning day-to-day engineering work into verified career evidence before details fade.

## When to Use

- User asks to run a weekly or bi-weekly brag check-in
- User wants to mine recent commits or merged PRs for accomplishments
- User pastes raw notes, Slack praise, code-review feedback, or PR summaries to log
- User wants to promote verified wins from `brag-logs/` into `source-of-truth/`

## Workflow

### Step 1 — Gather raw activity

Choose either or both inputs:

1. **Git and GitHub activity** — run the bundled helper script from the repository root (zero external dependencies):

```bash
# Commits from the last 14 days
node .agents/skills/capture-brag/scripts/mine-git-activity.mjs \
  --repo <path> \
  --days 14

# Filter to the current git user and include merged GitHub PRs (when `gh` is available)
node .agents/skills/capture-brag/scripts/mine-git-activity.mjs \
  --repo <path> \
  --days 14 \
  --author "@me" \
  --gh-prs
```

2. **Pasted notes** — accept bullet notes, PR summaries, incident write-ups, demo links, or peer/manager praise shared by the user.

### Step 2 — Group fragmented activity into outcome drafts

- Merge related commits and PRs into single, concise work items instead of copying raw commit noise.
- Draft each item as **Action → Result → Evidence link** (or note missing result/evidence explicitly rather than guessing).
- Mark unverified metrics, scope, or impact as `needs confirmation`.
- Keep drafts brief and concrete; avoid promotional adjectives.

### Step 3 — Append raw draft to the quarterly log

- Open `brag-logs/YYYY.md` for the current year (creating it from the quarterly structure if a new year has started).
- Append the draft under the matching quarter heading (`Q1 YYYY` – `Q4 YYYY`).
- Mark every newly captured item as `raw / needs review`.
- Preserve repo names only as short labels (never record local machine paths such as `/home/...`).

### Step 4 — Clarify high-impact wins (one question at a time)

For items that look strong enough for resumes, performance reviews, or interviews:

- Use the `grill-me` approach: ask **one question at a time** and wait for the user's answer before asking the next.
- Target only what is missing from the raw log: scope, personal ownership, key decisions or trade-offs, measurable results, or lessons learned.
- Offer a grounded interpretation based only on the available evidence; never invent metrics to prompt a guess.
- Use STAR internally when fleshing out a story, without forcing literal labels into short log bullets.

### Step 5 — Promote confirmed facts only

Promote an item **only after the user explicitly confirms its wording, ownership, and facts**:

| Type of confirmed fact | Destination |
|---|---|
| Role achievements, responsibilities, scope, metrics | `source-of-truth/work-experience.md` |
| Reusable resume/interview claims with limits and approved wording | `source-of-truth/evidence-ledger.md` |
| Peer, manager, or stakeholder feedback and praise | `source-of-truth/feedback-and-praise.md` |

After promotion:

- Update the entry status in `brag-logs/YYYY.md` from `raw / needs review` to `promoted` (citing the target file or evidence ID, e.g., `E-026`).
- Leave unconfirmed items in `brag-logs/YYYY.md` as `raw / needs review` or mark them `do not claim`.

## Anti-Hallucination & Confidentiality Rules

- **Never invent data:** Do not fabricate metrics, dates, PR numbers, quotes, percentages, ownership, or technologies not present in the command output or explicitly confirmed by the user.
- **No silent promotion:** Never move items from `brag-logs/` into `source-of-truth/` without explicit user confirmation.
- **Public-repo safety:** Never commit secrets, API keys, credentials, proprietary client names, internal-only ticket details or endpoint paths, personal emails, phone numbers, salaries, recruiter contact details, or machine-specific absolute paths (e.g., `/home/...`, `/Users/...`).
- **Sanitize before saving:** Redact sensitive employer details inside commit subjects or PR bodies before appending them to `brag-logs/YYYY.md`.

## Reference Files

| Purpose | Path |
|---|---|
| Annual running brag log | `brag-logs/2026.md` |
| Git activity mining script | `.agents/skills/capture-brag/scripts/mine-git-activity.mjs` |
| Discovery interview method | `.agents/skills/grill-me/SKILL.md` |
| Work experience (canonical) | `source-of-truth/work-experience.md` |
| Evidence ledger | `source-of-truth/evidence-ledger.md` |
| Feedback and praise | `source-of-truth/feedback-and-praise.md` |
| Resume tone rubric | `guidelines/resume-tone-rubric.md` |
