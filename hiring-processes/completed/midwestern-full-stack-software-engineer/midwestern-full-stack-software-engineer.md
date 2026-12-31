# Midwestern (Build Midwestern) - Full-Stack Software Engineer (PATH 3.0)

**Company:** Midwestern Interactive, LLC (Build Midwestern)
**Position:** Full-Stack Software Engineer — PATH 3.0 Platform
**Start Date:** 2026-11-03
**Status:** Closed at user's request
**End Date:** 2026-12-31
**Last Update:** 2026-12-31

---

## Outcome

Process closed at the user's request before a hiring outcome was recorded. Application materials and email draft remained prepared without a confirmed submission or interview.

---

## Process Summary

- **Source:** LinkedIn hiring post supplied by the user on 2026-11-03
- **Recruiter/Contact:** Stefany Passos — stefanypassos@buildmidwestern.com
- **Application type:** Direct CV submission by email
- **Employment type:** Full-time, long-term project (2-year commitment)
- **Location:** Remote — Brazil
- **Compensation:** USD
- **Time-zone requirement:** Overlap with U.S. Central working hours (10:30 AM – 3:30 PM CT)

---

## Job Posting Details

- **Industry:** Product development agency building client platforms
- **Level:** Mid/Senior (4+ years required)
- **Team size:** Unknown
- **Core stack:** TypeScript/JavaScript, NestJS (or equivalent) REST APIs, Angular or Ionic, PostgreSQL, AI coding assistants (Claude Code or similar), Git

Full captured text: [job-description.md](job-description.md)

---

## Company Information

Midwestern Interactive, LLC ("Build Midwestern") is a product development studio founded in 2012, headquartered in Joplin, Missouri, with roughly 120+ employees (Tracxn, Jan 2026). It provides software product development services across the product lifecycle: MVP development, proof-of-concept, scaling, and maintenance, plus brand, design, engineering, and project management. Positioning on LinkedIn: "cloud-based interfaces" — "You dream it. We'll build it."

**PATH 3.0** is the platform named in the posting. No public documentation was found; it is presumably a client product. What PATH 3.0 does, its domain, team size, and architecture are unknown — treat as a discovery area.

---

## Job Requirements

### Technical

- 4+ years professional IT experience
- Strong JavaScript, preferably TypeScript
- Back-end REST API development, preferably NestJS or equivalent
- Front-end with Angular or Ionic
- Familiarity with PostgreSQL and unit testing
- Hands-on AI coding tools (Claude Code or similar), agentic development in daily workflow
- Git, secure coding practices, software development best practices

### Responsibilities

- Design, build, test, and ship features for PATH 3.0
- Architecture discussions, code reviews, software delivery
- Back-end services and REST APIs; front-end contribution; database integration
- Quality, reliability, performance, and security of the platform

### Logistics

- Remote Brazil, USD compensation, 2-year commitment, Central-hours overlap, strong English

---

## Profile Match Analysis

Strong overall match: this JD's stack (TypeScript, NestJS/Node back-end, Angular/Ionic front-end, PostgreSQL, unit testing, AI-assisted delivery) maps almost directly onto the documented profile.

| Requirement | Match | Evidence |
|---|---|---|
| 4+ years professional IT experience | Strong | 7+ years web/mobile since May 2017; E-001 |
| JavaScript/TypeScript | Strong | TypeScript across GasHub, MyTime, Twenty20, GreenAnt; E-001, E-010, E-012, E-013 |
| Back-end REST APIs, NestJS or equivalent | Strong (NestJS keyword-level) | GasHub layered back-end, API integration, Drizzle/Deno, latency work; E-003, E-005, E-006. NestJS appears in the GasHub stack line and profile skills but project-specific NestJS scope is not documented — present as a documented skill, not a project claim |
| Angular or Ionic front-end | Strong | 8+ years front-end, primary Angular; Ionic mobile app at GreenAnt; E-010, E-013, `source-of-truth/work-experience.md` - GreenAnt |
| PostgreSQL and unit testing | Strong | PostgreSQL profiling and optimization E-003; Jest/Testing Library/Playwright E-007, E-010, E-012 |
| AI coding tools, agentic daily workflow | Strong | Claude Code daily — debugging, prototype-to-code, GitHub integration, cloud environments (user-confirmed 2026-11-03; E-026); Pencil.dev AI-assisted delivery E-009; AI-agent prototype E-002 |
| Git, secure coding, best practices | Partial | Git implicit across all roles and `source-of-truth/personal-professional-profile.md`; best practices evidenced via code review, testing, CI/CD. Secure coding is not documented as dedicated experience — clarify in interview, do not overclaim |
| Architecture discussions and code reviews | Strong | Layered architecture decisions E-006, onboarding/knowledge leadership E-008, feasibility evaluation at GasHub (`source-of-truth/work-experience.md`) |
| Quality, reliability, performance | Strong | Measured performance work E-003, E-004, E-022, E-023; automated coverage E-007 |
| English | Strong | Full professional proficiency documented in `source-of-truth/personal-professional-profile.md` |
| Central-hours overlap (10:30–15:30 CT) | Needs confirmation | Brazil time zones generally cover CT overlap; confirm personal availability |

Gaps: dedicated secure-coding track record, NestJS production project depth, PATH 3.0 domain unknown.

Detailed mapping: [job-to-evidence-matrix.md](job-to-evidence-matrix.md)

---

## Interview Preparation

### Key Talking Points

1. **GasHub prototype with AI (STAR):** market validation under three weeks with React and AI agents (E-002) — directly answers the "AI coding assistants in daily workflow" requirement.
2. **Claude Code daily workflow (E-026):** debugging frontend issues, rendering prototypes and converting them into code, GitHub integration, and cloud agent environments.
3. **Back-end architecture (STAR):** Supabase client lacked transactions → layered architecture with Zod validation, use cases, repositories, Unit of Work (E-006). Frame the API-integration adapter layer (E-005) as contract ownership between frontend and back-end.
4. **PostgreSQL performance (STAR):** Products API 3010ms → 132ms via parallelization, RLS transaction consolidation, EXPLAIN ANALYZE (E-003).
5. **Angular depth:** MyTime payment-system migration without downtime (E-010), GreenAnt zero-downtime AngularJS→Angular migration (E-013), Ionic mobile launch (`source-of-truth/work-experience.md` - GreenAnt).
6. **Quality and testing:** Jest, Testing Library, Playwright across roles (E-007, E-010, E-012).
7. **Full-stack fit for an agency product team:** feature ownership end to end — design, build, test, ship — mirroring the JD's first bullet.

### Potential Interview Questions

- Walk through how you use Claude Code in a typical day; how do you review and validate AI-generated code?
- How would you structure a NestJS service with modules, pipes, validation, and tests?
- Describe your approach to REST API design and versioning when frontend and backend evolve together.
- How did you diagnose and fix the GasHub API latency? What would you check first in a slow PostgreSQL-backed endpoint?
- Experience with Angular vs React — how do you adapt quickly between frameworks?
- What does secure coding mean to you in practice (input validation, authz/RLS, secrets, dependency hygiene)?
- How do you approach code reviews and architecture discussions on a small product team?

### Topics to Review

- NestJS fundamentals: modules, dependency injection, pipes/guards/interceptors, testing (`hiring-processes/completed/sigma-software-senior-software-engineer/` has a prepared review list)
- REST API design, status codes, versioning, auth patterns
- PostgreSQL: indexes, EXPLAIN ANALYZE, transactions, RLS
- Angular: standalone components, signals, NgRx recap (E-010 context)
- Secure coding: OWASP basics, input validation (Zod evidence), secrets management
- Claude Code workflows to describe concretely: debugging loops, prototype→code, GitHub integration, cloud environments

---

## Questions to Ask

- What is PATH 3.0 — domain, users, and current stage of the platform?
- How is the team split between front-end and back-end for this role?
- Is the back-end already NestJS, or is "or equivalent" the realistic case?
- Which AI coding tools does the team use daily, and are there usage policies or shared agent workflows?
- What does secure coding look like in practice here — reviews, threat modeling, tooling?
- What is the interview process and expected timeline?
- How is the 2-year commitment structured — contract via Midwestern, and to which client does the work belong?
- Confirm working hours overlap expectations (10:30–15:30 CT) and any flexibility.

---

## Interview Process

_(to be filled as the process progresses)_

---

## Application Materials

- [Job description](job-description.md)
- [Job-to-evidence matrix](job-to-evidence-matrix.md)
- [Resume YAML](resume.yaml)
- [Resume PDF](resume.pdf)
- [Application email draft](application-email.md)
