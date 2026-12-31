---
name: draft-linkedin-post
description: Transform confirmed claims from `source-of-truth/evidence-ledger.md` and `source-of-truth/storytellings.md` into concrete, grounded LinkedIn post drafts saved to `linkedin-posts/YYYY-MM-DD-{slug}.md` with a mandatory confidentiality and sanitization gate. Use when the user asks to write, draft, or repurpose a LinkedIn post from their career evidence.
---

# Draft LinkedIn Post

Turn verified engineering stories and outcomes into grounded, readable LinkedIn post drafts without hype, fabricated numbers, or leaked employer details.

## When to Use

- User asks to draft a LinkedIn post about a confirmed win, migration, optimization, or project
- User wants to repurpose a story from `source-of-truth/storytellings.md` or an entry in `source-of-truth/evidence-ledger.md`
- User asks to review or sanitize an existing draft in `linkedin-posts/`

## Workflow

### Step 1 — Select confirmed evidence only

1. Read `source-of-truth/evidence-ledger.md` and `source-of-truth/storytellings.md`.
2. Select only claims with status **`confirmed`**.
   - Never draft posts from `needs confirmation` or `do not claim` entries.
   - If the user asks about a story that is missing key trade-offs, context, or limits, ask one clarifying question at a time (`grill-me` approach) before drafting.
3. Read `guidelines/copywriting-tips.md` and `guidelines/resume-tone-rubric.md` before writing.

### Step 2 — Angle and structure

Choose one concrete engineering insight per post (do not cram a whole resume into one post):

1. **Concrete opening line** — state the real problem, constraint, or surprising finding (no clickbait or exaggerated hooks).
2. **Context & constraints** — briefly frame the technical situation using STAR logic internally without rigid labels.
3. **Decisions & trade-offs** — explain what approach was chosen, what alternatives or constraints mattered, and why.
4. **Grounded result & limits** — cite only verified numbers and include relevant caveats (e.g., staging comparison vs production, personal project vs employer work).
5. **Takeaway** — end with a practical engineering lesson or specific question inviting technical discussion.

### Step 3 — Enforce tone rules

Apply `guidelines/resume-tone-rubric.md` and `guidelines/copywriting-tips.md`:

- Concrete, factual, restrained voice — sound like an engineer sharing notes, not marketing copy.
- No LinkedIn fluff or hustle-bro formatting (avoid one-word dramatic lines, fake humility, "Agree?", or "I'm thrilled to announce...").
- No unsupported superlatives ("world-class", "game-changer", "exceptional", "unparalleled").
- No invented numbers, extrapolations, or unverified before/after claims.
- Distinguish personal/course projects clearly from production employer work.
- Match the language requested by the user (English or Portuguese), keeping technical terms in English.

### Step 4 — Mandatory Confidentiality & Sanitization Gate

Before finalizing any draft, check and strip **all** of the following:

- Internal ticket IDs (e.g., Jira keys, sprint codes, internal tracker URLs)
- Proprietary endpoint paths, internal service/table/column names, or secret config details
- Undisclosed client, partner, or customer names
- Employer metrics, revenue figures, traffic volumes, or benchmarks not explicitly cleared for public sharing
- Recruiter names/emails, personal contact info, phone numbers, salaries, or local absolute paths (e.g., `/home/...`, `/Users/...`)
- Screenshots, logs, or snippets containing tokens, cookies, or private domains

If a post references an employer project, company name, PR number, or internal measurement whose public-sharing clearance is unknown, **generalize it or stop and flag it** in the draft's `Pre-Publish Review` section for explicit user approval before publishing.

### Step 5 — Save the draft

Save to `linkedin-posts/YYYY-MM-DD-{slug}.md` (kebab-case slug) using this structure:

```markdown
---
status: draft
date: YYYY-MM-DD
evidence_ids: [E-XXX]
sources:
  - source-of-truth/evidence-ledger.md
  - source-of-truth/storytellings.md
public_clearance: needs-review
---

## Draft

[Post text here]

## Confidentiality & Sanitization Checklist

- [ ] No internal ticket IDs or private links
- [ ] No proprietary endpoint/service/schema names
- [ ] No undisclosed client or partner names
- [ ] No employer metrics lacking public-sharing approval
- [ ] No personal identifiers, recruiter info, salaries, or local absolute paths
- [ ] All numbers and claims match `confirmed` entries in `source-of-truth/evidence-ledger.md`

## Pre-Publish Review (Requires Explicit Approval)

- List every company name, metric, PR/reference, or technical detail the user must approve before posting (or note "None flagged — ready for final read-through").
```

## Reference Files

| Purpose | Path |
|---|---|
| Evidence ledger | `source-of-truth/evidence-ledger.md` |
| Behavioral stories (STAR) | `source-of-truth/storytellings.md` |
| Resume tone rubric | `guidelines/resume-tone-rubric.md` |
| Copywriting tips | `guidelines/copywriting-tips.md` |
| Discovery interview method | `.agents/skills/grill-me/SKILL.md` |
| Saved LinkedIn drafts | `linkedin-posts/` |
