# Resume PDF Generator

A Node.js application to generate customized, ATS-friendly PDF resumes from YAML source files. The generator validates YAML schemas and tone guardrails, merges a base resume with process-specific customizations, renders PDFs via headless Chrome/Chromium, and optionally verifies page count and ATS text extractability.

## Features

- **YAML-based source files** - Easy to maintain and version control
- **Customizable per hiring process** - Override specific sections without duplicating content
- **ID-based matching** - Consistent merging using company and role IDs (with `allowNew: true` for intentional additions)
- **Schema and tone validation** - Catch typo IDs, unfilled placeholders, duplicate IDs, and discouraged fluff before generating PDFs
- **PDF verification** - Check page count (`pdfinfo`) and ATS text extractability (`pdftotext`)
- **System Chrome fallback** - Uses `PUPPETEER_EXECUTABLE_PATH`, Puppeteer's managed browser, or system Chrome/Chromium binaries
- **Batch processing** - Generate all in-progress resumes at once (reusing existing `*-resume.pdf` filenames when present)

## Location

This tool lives at `.agents/skills/generate-custom-resumes/resume-generator/` inside the project. All relative paths passed as CLI arguments are resolved from the **project root**, not from the tool directory.

## Installation

```bash
cd .agents/skills/generate-custom-resumes/resume-generator
npm install
```

### Browser executable resolution

When launching Puppeteer, `resolveChromeExecutable()` checks in order:

1. `PUPPETEER_EXECUTABLE_PATH` (if set and the file exists)
2. Puppeteer's managed executable path (`puppeteer.executablePath()`, if installed)
3. System binaries: `/usr/bin/google-chrome`, `/usr/bin/google-chrome-stable`, `/usr/bin/chromium`, `/usr/bin/chromium-browser`

## Testing & Validation

```bash
cd .agents/skills/generate-custom-resumes/resume-generator
npm test
npm run validate
```

## Usage

### Validate YAML files (no browser required)

```bash
# Validate every resume.yaml in resumes/ and hiring-processes/
node src/index.js --validate-all

# Validate as machine-readable JSON
node src/index.js --validate-all --json

# Validate base resume and one custom resume
node src/index.js \
  --validate \
  --custom hiring-processes/in-progress/company-role/resume.yaml \
  --json
```

### Generate a single resume

```bash
# Resume only (with customization, strict validation, and PDF verification)
node src/index.js \
  --custom hiring-processes/in-progress/company-role/resume.yaml \
  --output hiring-processes/in-progress/company-role/resume.pdf \
  --strict \
  --verify-pdf \
  --max-pages 2

# Base resume only
node src/index.js \
  --output resumes/resume-base.pdf \
  --verify-pdf
```

### Generate a resume and cover letter

```bash
node src/index.js \
  --custom hiring-processes/in-progress/company-role/resume.yaml \
  --output hiring-processes/in-progress/company-role/resume.pdf \
  --cover-letter hiring-processes/in-progress/company-role/cover-letter.md
```

The cover letter PDF is saved as `cover-letter.pdf` in the same directory as `--output` by default. Use `--cover-letter-output <path>` to override.

### Generate all resumes

```bash
# Generate PDFs for all processes in hiring-processes/in-progress/ that have resume.yaml.
# Reuses an existing *-resume.pdf filename if no resume.pdf exists yet.
# If a cover-letter.md exists in the same directory, a cover-letter.pdf is also generated.
node src/index.js --all
```

### Command-line options

- `-b, --base <path>` - Path to base resume YAML (default: `resumes/resume-base.yaml`)
- `-c, --custom <path>` - Path to customization YAML (optional)
- `-o, --output <path>` - Path to output resume PDF file
- `-l, --cover-letter <path>` - Path to cover letter markdown file (optional)
- `--cover-letter-output <path>` - Path to output cover letter PDF (default: `cover-letter.pdf` next to `--output`)
- `-a, --all` - Generate PDFs for all processes in `hiring-processes/in-progress/`
- `--validate` - Validate base (and optional `--custom`) YAML without launching Chromium
- `--validate-all` - Validate `resumes/resume-base.yaml`, `resumes/*/resume.yaml`, and `hiring-processes/*/*/resume.yaml`
- `--verify-pdf` - Verify page count and ATS text extractability after PDF generation (uses `pdfinfo` and `pdftotext` when installed)
- `--max-pages <n>` - Maximum allowed pages for `--verify-pdf` (default: `2`)
- `--strict` - Fail generation on validation errors or unknown company/role IDs
- `--json` - Output machine-readable JSON for `--validate` and `--validate-all`
- `-h, --help` - Show help message

## YAML Structure

### Base Resume (`resume-base.yaml`)

The base resume contains all your standard information:

```yaml
name: Your Name
email: you@example.com
title: Senior Software Engineer

introduction: |
  Your introduction text here...

links:
  linkedin: https://www.linkedin.com/in/your-profile/
  github: https://github.com/your-username

experiences:
  - id: company-id
    company: Company Name
    keySkills: Skill1, Skill2, Skill3
    roles:
      - id: role-id
        title: Role Title
        period: Jan 2020 - Present
        bullets:
          - Achievement 1
          - Achievement 2

education:
  - degree: Your Degree
    institution: Institution Name
    details: Additional details...

skills:
  languages: JavaScript, TypeScript
  # ... other skill categories
```

### Customization File (`resume.yaml`)

Customization files only contain what you want to override:

```yaml
# Override title
title: Full Stack AI Engineer

# Override introduction
introduction: |
  Custom introduction for this opportunity...

# Optional: exclude base company IDs for a focused persona
excludeExperiences:
  - older-company-id

# Override specific experiences using IDs
experiences:
  - id: company-id
    roles:
      - id: role-id
        bullets:
          - Customized bullet 1
          - Customized bullet 2
  # Intentional new entry not present in base requires allowNew: true
  - id: personal-entry
    allowNew: true
    company: Independent Project
    roles:
      - id: creator
        title: Creator
        period: 2026
        bullets:
          - Concrete outcome and metric.

# Optional: Projects section rendered between Experience and Education
projects:
  - name: Project Name
    stack: Python, Qdrant
    period: 2026
    link: https://github.com/user/repo
    bullets:
      - Concrete outcome with **bold** metrics and `code`.

# Flexible skills keys; set a key to null or "" to omit it from base skills
skills:
  ai: RAG, Qdrant, LLM APIs
  devops: null
```

**Key points:**
- Only include fields you want to override
- Use `id` fields to match companies and roles
- Add `allowNew: true` if intentionally adding a company or role ID absent from `resume-base.yaml`
- Use `projects` for a dedicated Projects section between Experience and Education (each entry requires `name` and either `bullets` or `description`)
- Use `excludeExperiences` to drop base company IDs from a customized resume
- Any non-empty key in `skills` renders automatically; standard labels (`languages`, `frontend`, `backend`, `databases`, `testing`, `devops`, `architecture`, `ai`, `cloud`, `tools`) use canonical casing and other keys are title-cased
- Inline markdown in `introduction`, bullets, and project descriptions escapes HTML characters first (`&`, `<`, `>`, `"`, `'`) before transforming `**bold**` and `` `code` ``

## ID Naming Convention

- **Company IDs**: Use kebab-case, e.g., `my-company`, `previous-company` (legacy IDs like `greenAnt` remain supported)
- **Role IDs**: Use kebab-case, e.g., `senior-software-engineer`, `tech-lead`

## Merging Logic

1. **Top-level fields** (`title`, `introduction`, `links`, `education`, `projects`): Custom overrides base if present
2. **Skills**: Shallow-merged with base; setting a key to `null` or `""` omits it from merged output
3. **Experiences**: Match by company `id`, then match roles by role `id`; `strict: true` throws on unknown IDs unless `allowNew: true` is set
4. **Exclusions**: `excludeExperiences` filters out matching company IDs after merging
5. **KeySkills**: Company-level and role-level are independent

## Project Structure

```
brag-document/
├── .agents/skills/generate-custom-resumes/
│   └── resume-generator/         # ← this tool
│       ├── src/
│       │   ├── index.js          # CLI entry point
│       │   ├── parser.js         # YAML loading & merging
│       │   ├── validator.js      # Schema, ID, placeholder, and tone validation
│       │   ├── generator.js      # HTML escaping, PDF generation & verification
│       │   └── templates/
│       │       ├── resume.hbs        # Resume Handlebars template
│       │       ├── cover-letter.hbs  # Cover letter Handlebars template
│       │       └── styles.css        # Shared CSS styling
│       ├── test/
│       │   └── resume-generator.test.js
│       └── package.json
├── resumes/
│   └── resume-base.yaml          # Base resume
└── hiring-processes/
    └── in-progress/
        └── [process-name]/
            ├── resume.yaml       # Customizations
            └── resume.pdf        # Generated PDF
```

## Dependencies

- `js-yaml` - YAML parsing
- `handlebars` - HTML templating
- `puppeteer` - PDF generation from HTML
- `fs-extra` - File system operations

## License

ISC
