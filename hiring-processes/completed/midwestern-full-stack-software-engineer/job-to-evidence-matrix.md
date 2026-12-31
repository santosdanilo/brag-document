# Job-to-Evidence Matrix

## Process

- **Company:** Midwestern Interactive, LLC (Build Midwestern)
- **Position:** Full-Stack Software Engineer — PATH 3.0 Platform
- **Source job description:** LinkedIn hiring post supplied by the user on 2026-11-03 ([job-description.md](job-description.md))
- **Last reviewed:** 2026-11-03
- **Status:** Ready for resume

## Requirement Mapping

| ID | Requirement or responsibility | Priority | Evidence IDs / source paths | Match | Claim status | Resume treatment or gap | Recruiter question |
|---|---|---|---|---|---|---|---|
| R-001 | 4+ years professional IT experience | High | E-001; `source-of-truth/work-experience.md` | Strong | confirmed | State 7+ years of professional web/software experience since 2017. |  |
| R-002 | Strong JavaScript, preferably TypeScript | High | E-001, E-010, E-012, E-013; `source-of-truth/personal-professional-profile.md` | Strong | confirmed | TypeScript leads the title, summary, and per-role keySkills. |  |
| R-003 | Back-end services and REST APIs, preferably NestJS or equivalent | High | E-003, E-005, E-006; `source-of-truth/work-experience.md` - GasHub stack | Strong for equivalent (Node/Deno layered back-end); partial for NestJS project depth | confirmed | Feature API integration, layered architecture, Unit of Work, and latency results. List NestJS as a documented stack keyword only; do not invent a NestJS project claim. | Is the back-end already NestJS, or is an equivalent Node framework the realistic case? |
| R-004 | Front-end with Angular or Ionic | High | E-010, E-013; `source-of-truth/work-experience.md` - GreenAnt Ionic app | Strong | confirmed | Lead with Angular roles (MyTime, GreenAnt, Twenty20) and the Ionic mobile launch. |  |
| R-005 | Familiarity with PostgreSQL and unit testing | High | E-003, E-006, E-007, E-010, E-012 | Strong | confirmed | PostgreSQL profiling/optimization results plus Jest, Testing Library, Playwright coverage. |  |
| R-006 | Hands-on AI coding tools (Claude Code or similar) in daily workflow | High | E-026 (user-confirmed 2026-11-03), E-002, E-009 | Strong | confirmed | Claim daily Claude Code use for debugging, prototype-to-code conversion, GitHub-integrated workflows, and cloud environments; add Pencil.dev AI-assisted delivery. No productivity metric — do not quantify. | Which AI tools and usage policies does the team apply today? |
| R-007 | Git, secure coding practices, best practices | High | Git and CI/CD across `source-of-truth/work-experience.md`; Zod validation E-006; RLS work E-003 | Partial (secure coding not documented as dedicated experience) | needs confirmation for a secure-coding claim | Include Git and best practices (testing, CI/CD, code review) without a dedicated security claim. Do not state "secure coding experience" beyond validation and RLS evidence in the resume. | What does secure coding mean in practice for this team — reviews, threat modeling, tooling? |
| R-008 | Design, build, test, and ship features for the PATH 3.0 platform | High | E-002, E-005, E-006, E-007 | Strong (agency-style product delivery context) | confirmed | Position end-to-end feature ownership at GasHub from prototype through tests and release. | What is PATH 3.0 — domain, users, and current stage? |
| R-009 | Architecture discussions and code reviews | High | E-006, E-008; `source-of-truth/work-experience.md` - GasHub feasibility evaluation and onboarding | Strong | confirmed | Highlight architecture modernization decisions, feasibility recommendations, and onboarding documentation. |  |
| R-010 | Quality, reliability, performance, security of the platform | High | E-003, E-004, E-007, E-022, E-023; security aspect Partial | confirmed (except security ownership) | confirmed / security = do not overclaim | Feature measured performance and automated coverage; keep security to validation and RLS evidence only. | How are quality and security responsibilities shared with the team? |
| R-011 | Strong written and spoken English | High | `source-of-truth/personal-professional-profile.md` - Languages (Full Professional) | Strong | confirmed | Reflected in the English application email and resume; no resume bullet needed. |  |
| R-012 | Remote Brazil, USD compensation, Central-hours overlap, 2-year commitment | High | No professional evidence required | None | needs confirmation | Keep logistics out of the resume; confirm in the email/interview. Brazil hours cover 10:30–15:30 CT comfortably. | How is the 2-year commitment structured, and through which entity is the contract? |

## Completion Checklist

- [x] All requirements and major responsibilities are represented.
- [x] Evidence points to the ledger or a canonical source file.
- [x] Every high-priority requirement has a treatment, gap, or question.
- [x] No `needs confirmation` or `do not claim` item is used as a resume claim.
- [x] Resume claims reviewed against `guidelines/resume-tone-rubric.md`.
