---
name: generate-custom-resumes
description: Generate persona-based resume variations — create resume versions focused on specific perspectives like frontend, backend, mobile, or fullstack. Use when the user wants to create a resume focused on a particular area or perspective, NOT tied to a specific hiring process.
---

# Generate Custom Resume Personas

Create resume variations based on different professional perspectives (e.g., frontend-focused, backend-focused, mobile-focused, fullstack, tech lead) — independent of any specific hiring process.

For resumes tied to a specific hiring process, see the **manage-hiring-processes** skill.

## When to Use

- User wants a resume highlighting a specific area of expertise
- User asks to create a "frontend resume", "backend resume", "mobile resume", etc.
- User wants to generate a resume from a particular perspective or persona

## Workflow

### Step 1 — Create the resume directory

Create a directory at `resumes/{perspective}-{year}-{sequence}/` (e.g., `resumes/frontend-2026-01/`)

### Step 2 — Create the customization YAML

Create `resume.yaml` with overrides tailored to the chosen perspective. Only include fields that differ from the base resume (`resumes/resume-base.yaml`).

**Customization strategies by perspective:**

- **Frontend**: Emphasize UI/UX achievements, component architecture, performance optimizations, design systems, accessibility
- **Backend**: Emphasize API design, microservices, database optimizations, scalability, system reliability
- **Mobile**: Emphasize React Native/Flutter experience, mobile-specific challenges, app store metrics
- **Fullstack**: Balance both sides, emphasize end-to-end ownership and cross-stack contributions
- **Tech Lead**: Emphasize team leadership, mentoring, architecture decisions, process improvements

**YAML structure:**

```yaml
title: Senior Frontend Engineer

introduction: |
  Perspective-specific introduction emphasizing relevant strengths...

experiences:
  - id: company-id
    roles:
      - id: role-id
        bullets:
          - Rewritten bullet emphasizing perspective-relevant impact
        keySkills: Perspective, Relevant, Skills

# Optional: omit base experiences by ID when not relevant to this persona
# excludeExperiences:
#   - older-company-id

# Optional: highlight relevant personal or open-source projects
# (see .agents/skills/generate-custom-resumes/resume-generator/README.md for fields)
# projects:
#   - ...

# Optional: override skill groups using flexible category keys
# skills:
#   languages: TypeScript, JavaScript
#   frontend: React, Angular
```

Key options:
- `excludeExperiences`: omit irrelevant base experience entries by `id`
- `projects`: optional section for highlighting personal or open-source projects (see generator README for exact fields)
- `skills`: accepts flexible category keys tailored to the target persona

Cross-reference `source-of-truth/work-experience.md`, `source-of-truth/relevant-experiences.md`, and `source-of-truth/evidence-ledger.md` to select the most impactful bullets for the chosen perspective.

### Step 2.5 — Discover and verify evidence

Before writing a new or substantially revised experience:

1. Read the relevant source-of-truth and storytelling files plus `source-of-truth/evidence-ledger.md`; do not ask the user to repeat documented facts.
2. Identify gaps in the problem, the user's responsibility, actions, contribution, trade-offs, or results.
3. When gaps matter, ask one question at a time using the `grill-me` approach and include a recommended answer or interpretation grounded in the repository.
4. Build the detailed story using **Situation, Task, Action, Result (STAR)**, with most detail devoted to the user's actions and contribution.
5. Convert the confirmed story into concise resume bullets that lead with the outcome and support it with specific evidence.
6. Map every selected claim to a confirmed evidence-ledger ID or an explicit canonical source path in the working notes. For a hiring-process resume, use that process's `job-to-evidence-matrix.md`.
7. Apply `guidelines/resume-tone-rubric.md` to the summary, bullets, skills positioning, and cover letter.
8. Mark unsupported claims as **needs confirmation** or **do not claim** instead of inferring metrics, scope, tools, or ownership.

Skip questioning when the existing source already contains a complete, verified story. Use the full sequence only when the missing evidence affects the quality or accuracy of the resume.

### Step 3 — Generate the PDF

The resume generator lives at `.agents/skills/generate-custom-resumes/resume-generator/`. See its [README](./resume-generator/README.md) for full documentation.

```bash
cd .agents/skills/generate-custom-resumes/resume-generator && npm install

# 1. Validate YAML structure and IDs before generating
node src/index.js \
  --custom resumes/{perspective}-{year}-{sequence}/resume.yaml \
  --validate

# 2. Generate the PDF and verify the rendered output
node src/index.js \
  --custom resumes/{perspective}-{year}-{sequence}/resume.yaml \
  --output resumes/{perspective}-{year}-{sequence}/resume.pdf \
  --verify-pdf
```

Add a comment at the top of the YAML with the generation command for future reference.

### Step 4 — Generate a cover letter PDF (optional)

If a `cover-letter.md` exists for the process, generate a PDF alongside the resume:

```bash
node src/index.js \
  --custom resumes/{perspective}-{year}-{sequence}/resume.yaml \
  --output resumes/{perspective}-{year}-{sequence}/resume.pdf \
  --cover-letter resumes/{perspective}-{year}-{sequence}/cover-letter.md
```

The cover letter PDF is saved as `cover-letter.pdf` in the same directory by default.

## Reference Files

| Purpose | Path |
|---------|------|
| Base resume YAML | `resumes/resume-base.yaml` |
| Resume generator (bundled) | `.agents/skills/generate-custom-resumes/resume-generator/` |
| Resume generator docs | `.agents/skills/generate-custom-resumes/resume-generator/README.md` |
| Work experience (source of truth) | `source-of-truth/work-experience.md` |
| Relevant experiences | `source-of-truth/relevant-experiences.md` |
| Evidence ledger | `source-of-truth/evidence-ledger.md` |
| Resume writing tips | `guidelines/resume-tips.md` |
| Resume tone rubric | `guidelines/resume-tone-rubric.md` |
| Copywriting tips | `guidelines/copywriting-tips.md` |
| Existing hiring process resumes (examples) | `hiring-processes/in-progress/*/resume.yaml` |
