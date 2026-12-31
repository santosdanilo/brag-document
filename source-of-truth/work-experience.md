# Work Experience

<!-- This can be considered the source of truth for my work history.
Use the format below for each position. Include metrics and impact where possible. -->

## GasHub (Jun 2025 - Present)
**Role:** Full Stack Engineer
**Stack:** React, Supabase, Deno, Drizzle ORM, Zod, NestJS, PostgreSQL, pgTAP, Node.js, Testing Library, Playwright, Tailwind CSS, TypeScript, Pencil.dev

Early-stage startup building a natural gas sales platform connecting sellers and buyers in real time.
- Developed a natural gas sales application connecting sellers and buyers in real time, including instant notifications, leveraging **Supabase** as the backend.
- Delivered a functional prototype for market validation in under **three weeks** using **React** and AI agents.
- Used **Pencil.dev** to accelerate frontend implementation and create a shared source of truth for Product and Engineering, documenting the design system and enabling both teams to collaborate directly on the same design artifacts.
- Refactored the codebase for maintainability and quality, and implemented comprehensive unit tests with **Testing Library** plus end-to-end tests using **Playwright**.
- Collaborated in refining requirements and validating business workflows to ensure product-market fit.
- Worked with an **npm monorepo**, including dependency linking between packages, at **GasHub**.
- Integrated frontend and backend APIs by analyzing backend contracts, proposing response structures, and introducing an adapter layer that isolated payload transformations, kept most frontend layers untouched during backend changes, and supported the migration of the API structure.
- Conducted a full performance analysis of the Products API, reducing response latency from **3010ms** to **132ms (−95.7%)** by parallelizing independent queries, merging RLS transactions, and profiling with **EXPLAIN ANALYZE**. Documented index recommendations to further cut database query time from ~198ms to ~2-5ms. Evidence: [Products endpoint performance analysis](evidence/gashub/products-endpoint-performance-analysis.md).
- Led architecture modernization by migrating from **Supabase JS client** to **Drizzle ORM** with **Deno**, enabling transaction support via the **Unit of Work** pattern. Introduced layered architecture with **Zod** validation at the API layer, business rules in use cases, and database queries isolated in repositories.
- Built the ProductsAvailablePage with **5 independently-filtered blocks**, each supporting infinite scroll, using **TanStack Virtual** for row virtualization to handle potentially thousands of rows across blocks without performance degradation.
- Conducted **three rounds of React 18 profiler analysis** on the sales page, diagnosing render bottlenecks through flame graphs and fiber-level metrics. Applied **React.memo**, **useCallback**, and CSS-only hover state (replacing `useState`) to eliminate cascade re-renders; reduced initial mount from **59.1ms to 1.8ms (−97%)** and per-block data-load commits from **13–31ms to under 2ms (−94%)**.
- Evaluated prototype ideas raised by the team and stakeholders, assessing technical feasibility and providing concrete recommendations on viability — helping the team avoid dead ends early and prioritize high-confidence approaches.
- Contributed to refactoring and validating the codebase using better design patterns — decoupling business logic from **Supabase**-specific abstractions to enable a future direct migration to a cloud provider, reducing vendor lock-in and improving long-term portability.
- Led onboarding and training for new team members, documenting business rules and highlighting critical areas of the platform to accelerate ramp-up and reduce knowledge silos.
- Accelerated frontend delivery with **Pencil.dev**, using AI-generated design artifacts as a starting point, critically reviewing and adapting them to match existing codebase patterns — reducing feature delivery time from one week to three days for form changes and design restructuring work.
- Reduced marketplace startup code by redesigning frontend loading with shell-first rendering, intent-aware preloading, and dependency-aligned **Vite** code splitting, shrinking the initial JavaScript entry by **78.2%** (**75.9% gzip**). Extracted a reusable **React** preloading library and added production-build **Playwright** asset checks (**GBDEV-230**, PR #1654, merged October 23, 2026).
- Evaluated the loading redesign across **240 staging reloads on six routes**; median Contracts readiness improved **44.4%** and Products readiness **33.2%** on cold-cache **Slow 4G with 4× CPU throttling**. Results varied by scenario and included Backend dependencies; these are staging route-readiness measurements, not production-wide speed or Core Web Vitals claims.
- Extended startup optimization with **SVG** logo preload hints, eager/high-priority authentication-image loading, intrinsic image dimensions, decorative accessibility semantics, and regression tests (PR #1692, merged October 28, 2026); no quantified LCP/CLS improvement was established.
- **Loading-optimization evidence:** [GBDEV-230 supplied achievement report](evidence/gashub/gbdev-230-frontend-optimization-brag.md), imported unchanged on 2026-10-30. PR verification and measurement statements are attributed to that report; original benchmarks were not rerun during import.

## MyTime (Apr 2022 - Mar 2025)
**Role:** Frontend Software Engineer
**Location:** Los Angeles, California
**Stack:** Angular, NgRx, TypeScript, AngularJS, CoffeeScript, Jest, Testing Library

MyTime is a scheduling and point-of-sale (POS) platform used by businesses globally.
- Migrated a legacy **AngularJS** (CoffeeScript) payment system to a modern **Angular/TypeScript** stack, improving code reliability and enhancing maintainability. Implemented automated unit tests with **Jest** and **Testing Library**, achieving high test coverage and ensuring the system's stability post-migration.
- Delivered a seamless integration between legacy and modern systems, enabling uninterrupted operations during the transition phase.
- Rebuilt and optimized several core modules in the legacy POS system, significantly improving user experience and enabling a successful re-launch of the application. These optimizations enhanced performance and reduced the effort required for future maintenance, making the system more scalable for future updates.
- Implemented **NgRx** state management with dedicated feature stores per POS module, coordinating complex multi-step checkout and payment flows through **effects and actions** — isolating state boundaries across modules and making async orchestration predictable and testable.
- Implemented components ensuring the support of **W3C accessibility standards**, so even visually impaired users could operate on the system.

## Twenty20 Solutions (Jan 2022 - Mar 2022)
**Role:** Frontend Software Engineer
**Location:** Irving, TX
**Stack:** Angular, Jest, GitHub Actions, TypeScript

Twenty20 Solutions was building a browser-based desktop environment product. The project was cut off due to the pandemic.
- Architected a browser-based desktop environment using **Angular**, enabling dynamic interaction with modular "mini-applications" and ensuring long-term scalability through **SOLID** and **Clean Architecture** principles.
- Introduced **Jest** for unit testing and implemented **CI/CD** workflows with **GitHub Actions**, streamlining the development process and improving team velocity.
- Set up environment configurations and integrated linters, enforcing code quality standards and maintaining consistency across the development process.

## GreenAnt (Jan 2020 - Dec 2021)
**Role:** Frontend Software Engineer
**Stack:** Angular, AngularJS, RxJS, Ionic, Webpack, AWS Lambda, GitLab CI, TypeScript

GreenAnt is an energy tech company providing electric energy data dashboards and mobile tools for invoice management.
- Developed a front-end architecture of an electric energy data dashboard using **Angular**, creating reusable UI components and improving real-time data visualization. Used **RxJS** observables as a lightweight state management layer — enabling live data updates and reactive coordination across components without a dedicated state library.
- Led the migration from **AngularJS** to **Angular**, integrating both environments and implementing **Webpack**-based bundling, which enabled the gradual upgrade of legacy code while maintaining stability.
- Evaluated each imported **AngularJS** library during the migration, identifying legacy module and package-compatibility constraints and adapting its integration for the **Webpack** build so older dependencies could coexist with modern **Angular** code.
- Developed a PDF generation microservice with **AWS Lambda** and implemented **CI/CD** pipelines using **GitLab CI**, streamlining the deployment process and accelerating release cycles.
- Launched a mobile app using **Ionic** for invoice payment and data monitoring, significantly enhancing customer accessibility and providing a faster, more intuitive experience.

## Universidade de Brasília (Aug 2018 - Aug 2020)
**Role:** Frontend Software Developer
**Location:** Brasília
**Stack:** Angular, Angular Material, Next.js, Docker, mobile-first development

Academic research and development role at the university, focused on making government data accessible to the public.
- Developed a mobile-first dashboard to simplify access to government data, ensuring clarity and accessibility for the general public.
- Focused on UX principles to enhance data discoverability and engagement.

## Gera Energia Brasil (Feb 2019 - Dec 2019)
**Role:** Frontend Software Engineer
**Location:** Brasília
**Stack:** Angular, PrimeNG, Jasmine, CI/CD, UX

Gera Energia Brasil provides energy analytics solutions for enterprise clients.
- Led the design and development of a dashboard for energy consumption analytics, empowering enterprise clients to monitor and reduce energy costs.
- Applied **Angular** and UX techniques to improve usability and responsiveness.

## Finatec - Fundação de Empreendimentos Científicos e Tecnológicos (May 2017 - Jun 2018)
**Location:** Brasília

### Frontend Software Developer (May 2017 - Jan 2018)
**Stack:** Angular

- Created a SPA with **Angular** for managing internal data for military administration, applying UX best practices for ease of use.

### Junior Java Developer (Dec 2017 - Jun 2018)
**Stack:** Java, Docker, microservices

Finatec is a Brazilian scientific and technological foundation supporting government and military projects.
- Worked on **Java EE** backend systems and learned DevOps fundamentals, including **Docker** and microservices architecture.
