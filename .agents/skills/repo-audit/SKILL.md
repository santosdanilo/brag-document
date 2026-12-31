---
name: repo-audit
description: Run repository health checks (`npm run doctor`, `npm run doctor:strict`, `npm run validate:resumes`, `npm run pipeline`) and guide remediation for broken links, template leaks, absolute path leaks, canonical drift, stale hiring processes, and recurring market skill gaps. Use when the user wants to audit, validate, clean up, or check consistency across the brag-document repository.
---

# Repo Audit

Audit consistency, link integrity, public-repo hygiene, resume validity, and hiring pipeline health across the repository.

## When to Use

- User asks to audit, lint, validate, or run health checks on the repository
- Before opening a PR or promoting major changes to `source-of-truth/`
- During a periodic (monthly/quarterly) review of hiring pipeline trends and study priorities

## Workflow

### Step 1 — Run the audit commands

Run from the repository root:

```bash
npm run doctor
npm run validate:resumes
npm run pipeline
```

For release/PR readiness or zero-warning enforcement, run strict mode:

```bash
npm run doctor:strict
```

### Step 2 — Classify and report findings

Group reported issues by severity (errors first, then warnings, then informational trends). Cite exact repo-relative file paths and line references when reporting findings. Do **not** silently alter canonical career facts, metrics, dates, or claims without explicit user confirmation.

### Step 3 — Remediate using the guide below

| Finding category | Remediation |
|---|---|
| **Broken links** | Verify whether the target was moved, renamed, or deleted. Fix the relative path if the target exists; otherwise remove or update the reference. Check `archived-content/` or `hiring-processes/completed/` for relocated files. |
| **Template placeholder leaks** | Remove unfinished placeholders (e.g., unfilled tokens or sample brackets) in active hiring processes, resumes, or `source-of-truth/` files. Keep templates strictly inside `hiring-processes/_templates/` or fenced code-block examples. |
| **Local absolute path leaks** | Replace machine-specific paths (`/home/...`, `/Users/...`, `C:\Users\...`) with repo-relative paths or short labels. Also check scripts and outputs for accidentally embedded paths — this repository is public. |
| **Canonical drift** | Compare `source-of-truth/personal-professional-profile.md`, `source-of-truth/evidence-ledger.md`, and `resumes/resume-base.yaml` for conflicting titles, years of experience, dates, metrics, or skill claims. `source-of-truth/` files win on conflict; flag discrepancies to the user before updating `resumes/resume-base.yaml` or `evidence-ledger.md`. |
| **Stale `in-progress/` processes (>14d)** | Check `hiring-processes/in-progress/` entries whose last update exceeds 14 days. Ask the user whether to send a follow-up, refresh the status/last-update date, or archive via `.agents/skills/manage-hiring-processes/SKILL.md` (and re-run `npm run pipeline`). |
| **Recurring market skill gaps** | Review the gap summary in `hiring-processes/PIPELINE.md`. Cross-reference recurring missing skills against `knowledge-base/` to check whether study notes already exist, and propose prioritized study topics or personal project ideas to close real gaps (never add unlearned skills to resumes). |

### Step 4 — Re-verify

After applying approved fixes:

```bash
npm run doctor:strict
npm run validate:resumes
npm run pipeline
```

Confirm zero unresolved errors before finishing. Summarize what was fixed, what still needs user confirmation, and any study priorities identified from `hiring-processes/PIPELINE.md`.

## Safety Rules

- Never invent facts, dates, metrics, or statuses to clear a warning.
- Never commit secrets, personal emails, phone numbers, recruiter contact details, salaries, or local absolute paths.
- Keep `hiring-processes/PIPELINE.md` generated via `npm run pipeline` rather than editing summary counts by hand.

## Reference Files

| Purpose | Path |
|---|---|
| Professional profile (canonical) | `source-of-truth/personal-professional-profile.md` |
| Work experience (canonical) | `source-of-truth/work-experience.md` |
| Evidence ledger | `source-of-truth/evidence-ledger.md` |
| Base resume YAML | `resumes/resume-base.yaml` |
| Hiring pipeline dashboard | `hiring-processes/PIPELINE.md` |
| Hiring process workflow | `.agents/skills/manage-hiring-processes/SKILL.md` |
| Knowledge base | `knowledge-base/` |
