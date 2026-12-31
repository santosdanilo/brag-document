import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs-extra';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import Handlebars from 'handlebars';
import { loadYAML, mergeResumes } from '../src/parser.js';
import {
  escapeHtml,
  formatMarkdown,
  formatSkillLabel,
  resolveChromeExecutable,
  generateResume,
  verifyPDF,
} from '../src/generator.js';
import {
  validateBaseResume,
  validateCustomResume,
  validateAllResumes,
} from '../src/validator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const generatorRoot = path.resolve(__dirname, '..');
const projectRoot = path.resolve(generatorRoot, '../../../..');
const baseResumePath = path.join(projectRoot, 'resumes', 'resume-base.yaml');

const SAMPLE_BASE = {
  name: 'Jane Doe',
  email: 'jane@example.com',
  title: 'Senior Software Engineer',
  introduction: 'Frontend-focused engineer building web apps with TypeScript and React.',
  links: {
    linkedin: 'https://www.linkedin.com/in/janedoe/',
    github: 'https://github.com/janedoe',
  },
  experiences: [
    {
      id: 'acme',
      company: 'Acme Corp',
      keySkills: 'React, TypeScript',
      roles: [
        {
          id: 'acme-fe',
          title: 'Frontend Engineer',
          period: 'Jan 2022 – Present',
          bullets: ['Reduced load latency to <2ms across A & B services.'],
        },
      ],
    },
    {
      id: 'beta',
      company: 'Beta Inc',
      keySkills: 'Angular, Jest',
      roles: [
        {
          id: 'beta-fe',
          title: 'Software Engineer',
          period: 'Jan 2020 – Dec 2021',
          bullets: ['Migrated legacy dashboard to Angular.'],
        },
      ],
    },
  ],
  education: [
    {
      degree: 'B.S. in Computer Science',
      institution: 'Example University',
      details: '2016 – 2020',
    },
  ],
  skills: {
    languages: 'TypeScript, JavaScript',
    frontend: 'React, Angular',
    devops: 'Docker, GitHub Actions',
  },
};

test('escapeHtml and formatMarkdown safely escape HTML before formatting markdown', () => {
  assert.equal(escapeHtml('<2ms'), '&lt;2ms');
  assert.equal(escapeHtml('A & B'), 'A &amp; B');
  assert.equal(escapeHtml('"quoted" \'single\''), '&quot;quoted&quot; &#39;single&#39;');

  assert.equal(
    formatMarkdown('Cut latency to **<2ms** for `A & B` pipelines.'),
    'Cut latency to <strong>&lt;2ms</strong> for <code>A &amp; B</code> pipelines.'
  );
  assert.equal(
    formatMarkdown('<script>alert(1)</script>'),
    '&lt;script&gt;alert(1)&lt;/script&gt;'
  );

  const mdTemplate = Handlebars.compile('{{{md text}}}');
  assert.equal(
    mdTemplate({ text: '**bold** & <tag> `code`' }),
    '<strong>bold</strong> &amp; &lt;tag&gt; <code>code</code>'
  );
});

test('formatSkillLabel maps standard keys and title-cases custom keys', () => {
  assert.equal(formatSkillLabel('languages'), 'Languages');
  assert.equal(formatSkillLabel('frontend'), 'Frontend');
  assert.equal(formatSkillLabel('backend'), 'Backend');
  assert.equal(formatSkillLabel('databases'), 'Databases');
  assert.equal(formatSkillLabel('testing'), 'Testing');
  assert.equal(formatSkillLabel('devops'), 'DevOps');
  assert.equal(formatSkillLabel('architecture'), 'Architecture');
  assert.equal(formatSkillLabel('ai'), 'AI');
  assert.equal(formatSkillLabel('cloud'), 'Cloud');
  assert.equal(formatSkillLabel('tools'), 'Tools');
  assert.equal(formatSkillLabel('mobile-dev'), 'Mobile Dev');
  assert.equal(formatSkillLabel('dataEngineering'), 'Data Engineering');
});

test('mergeResumes supports overrides, projects, excludeExperiences, and skill omission', () => {
  const baseCopy = structuredClone(SAMPLE_BASE);
  const custom = {
    title: 'Full Stack Engineer',
    projects: [
      {
        name: 'CLI Validator',
        stack: 'Node.js',
        bullets: ['Built schema validation for resume YAML files.'],
      },
    ],
    excludeExperiences: ['beta'],
    skills: {
      ai: 'RAG, Qdrant',
      devops: null,
      frontend: '',
    },
    experiences: [
      {
        id: 'acme',
        roles: [
          {
            id: 'acme-fe',
            bullets: ['Updated bullet for Acme.'],
          },
        ],
      },
    ],
  };

  const merged = mergeResumes(baseCopy, custom, { strict: true });

  assert.equal(merged.title, 'Full Stack Engineer');
  assert.deepEqual(merged.projects, custom.projects);
  assert.deepEqual(
    merged.experiences.map(exp => exp.id),
    ['acme']
  );
  assert.deepEqual(merged.experiences[0].roles[0].bullets, ['Updated bullet for Acme.']);
  assert.equal(merged.skills.languages, 'TypeScript, JavaScript');
  assert.equal(merged.skills.ai, 'RAG, Qdrant');
  assert.equal('devops' in merged.skills, false);
  assert.equal('frontend' in merged.skills, false);

  // Original base object must not be mutated
  assert.equal(baseCopy.experiences.length, 2);
  assert.equal(baseCopy.skills.devops, 'Docker, GitHub Actions');
  assert.equal(baseCopy.skills.frontend, 'React, Angular');
});

test('mergeResumes supports excludeExperiences without custom.experiences', () => {
  const merged = mergeResumes(SAMPLE_BASE, { excludeExperiences: ['acme'] });
  assert.deepEqual(
    merged.experiences.map(exp => exp.id),
    ['beta']
  );
});

test('mergeResumes strict mode throws on unknown IDs unless allowNew is true', () => {
  assert.throws(
    () =>
      mergeResumes(
        SAMPLE_BASE,
        { experiences: [{ id: 'acmee', roles: [{ id: 'acme-fe', bullets: ['x'] }] }] },
        { strict: true }
      ),
    /Unknown custom experience id "acmee"/
  );

  assert.throws(
    () =>
      mergeResumes(
        SAMPLE_BASE,
        { experiences: [{ id: 'acme', roles: [{ id: 'acme-typo', bullets: ['x'] }] }] },
        { strict: true }
      ),
    /Unknown custom role id "acme-typo"/
  );

  // Non-strict mode preserves backward compatibility
  const nonStrictMerged = mergeResumes(SAMPLE_BASE, {
    experiences: [
      {
        id: 'new-co',
        company: 'New Co',
        roles: [{ id: 'new-role', title: 'Engineer', bullets: ['Shipped feature.'] }],
      },
    ],
  });
  assert.ok(nonStrictMerged.experiences.some(exp => exp.id === 'new-co'));

  // Strict mode allows intentional allowNew: true and strips the flag from output
  const allowNewMerged = mergeResumes(
    SAMPLE_BASE,
    {
      experiences: [
        {
          id: 'side-project',
          allowNew: true,
          company: 'Side Project',
          roles: [{ id: 'side-role', title: 'Creator', bullets: ['Built tool.'] }],
        },
      ],
    },
    { strict: true }
  );
  const added = allowNewMerged.experiences.find(exp => exp.id === 'side-project');
  assert.ok(added);
  assert.equal('allowNew' in added, false);
});

test('validateBaseResume catches missing required fields and duplicate/missing IDs', () => {
  const validResult = validateBaseResume(SAMPLE_BASE);
  assert.equal(validResult.valid, true);
  assert.equal(validResult.errors.length, 0);

  const invalidBase = {
    name: '',
    email: '',
    experiences: [
      { id: 'dup', company: 'One', roles: [{ id: 'r1', bullets: [] }] },
      { id: 'dup', company: 'Two', roles: [{ title: 'No ID', bullets: [123] }] },
    ],
  };
  const invalidResult = validateBaseResume(invalidBase);
  assert.equal(invalidResult.valid, false);
  assert.ok(invalidResult.errors.some(e => e.includes('"name"')));
  assert.ok(invalidResult.errors.some(e => e.includes('"email"')));
  assert.ok(invalidResult.errors.some(e => e.includes('"title"')));
  assert.ok(invalidResult.errors.some(e => e.includes('duplicate experience id "dup"')));
  assert.ok(invalidResult.errors.some(e => e.includes('non-empty array')));
  assert.ok(invalidResult.errors.some(e => e.includes('missing required field "id"')));
  assert.ok(invalidResult.errors.some(e => e.includes('non-empty string')));
});

test('validateCustomResume catches typo IDs, placeholders, invalid projects, and tone warnings', () => {
  const longBullet = 'Built a modular dashboard platform '.repeat(9).trim();
  const custom = {
    introduction: 'Results-driven engineer who loves building [Your Product].',
    experiences: [
      {
        id: 'acme-typo',
        roles: [{ id: 'r1', bullets: ['Delivered [Project Name] in [Date] with [Metric].'] }],
      },
      {
        id: 'acme',
        roles: [
          {
            id: 'role-typo',
            bullets: [
              'Spearheaded an exceptional, world-class, unparalleled migration.',
              longBullet,
              'Read [Project Name](https://example.com) and check array[0] in [WIP] notes.',
            ],
          },
        ],
      },
    ],
    projects: [
      { bullets: ['Missing name project.'] },
      { name: 'Empty Project' },
    ],
  };

  const result = validateCustomResume(SAMPLE_BASE, custom, 'test/custom.yaml');
  assert.equal(result.valid, false);

  // Errors
  assert.ok(result.errors.some(e => e.includes('experience id "acme-typo"')));
  assert.ok(result.errors.some(e => e.includes('role id "role-typo"')));
  assert.ok(result.errors.some(e => e.includes('"[Your Product]"')));
  assert.ok(result.errors.some(e => e.includes('"[Project Name]"')));
  assert.ok(result.errors.some(e => e.includes('"[Date]"')));
  assert.ok(result.errors.some(e => e.includes('"[Metric]"')));
  assert.ok(result.errors.some(e => e.includes('missing required field "name"')));
  assert.ok(result.errors.some(e => e.includes('must define either "bullets" or "description"')));

  // Must NOT false-positive on markdown link [Project Name](url) or legitimate brackets
  assert.equal(
    result.errors.some(e => e.includes('"[WIP]"')),
    false
  );
  assert.equal(
    result.errors.filter(e => e.includes('"[Project Name]"')).length,
    1
  );

  // Warnings
  assert.ok(result.warnings.some(w => w.includes('"results-driven"')));
  assert.ok(result.warnings.some(w => w.includes('"spearheaded"')));
  assert.ok(result.warnings.some(w => w.includes('"exceptional"')));
  assert.ok(result.warnings.some(w => w.includes('"world-class"')));
  assert.ok(result.warnings.some(w => w.includes('"unparalleled"')));
  assert.ok(result.warnings.some(w => w.includes('chars (recommended <= 260)')));
});

test('validateAllResumes passes with zero errors across the entire repository', () => {
  const report = validateAllResumes(projectRoot);
  assert.equal(report.valid, true, `Expected 0 errors, got:\n${report.errors.join('\n')}`);
  assert.equal(report.errors.length, 0);
  assert.ok(report.filesChecked >= 17, `Expected at least 17 resume YAML files, got ${report.filesChecked}`);
  assert.ok(report.results.some(r => r.file === 'resumes/resume-base.yaml' && r.valid));
  assert.ok(report.results.some(r => r.file === 'resumes/fullstack-2026-01/resume.yaml' && r.valid));
});

test('CLI --validate-all --json exits 0 and outputs machine-readable report', () => {
  const stdout = execFileSync(
    process.execPath,
    [path.join(generatorRoot, 'src', 'index.js'), '--validate-all', '--json'],
    { encoding: 'utf8' }
  );
  const parsed = JSON.parse(stdout);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.errors.length, 0);
  assert.ok(parsed.filesChecked >= 17, `Expected at least 17 resume YAML files, got ${parsed.filesChecked}`);
});

test('end-to-end PDF generation preserves <2ms and A & B, renders Projects and AI skills, and passes verifyPDF', async () => {
  const chrome = resolveChromeExecutable();
  assert.ok(chrome, 'Expected a Chrome/Chromium executable to be available');

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'resume-gen-test-'));
  try {
    const customFixturePath = path.join(tmpDir, 'custom.yaml');
    const outputPdfPath = path.join(tmpDir, 'resume.pdf');

    const customFixture = {
      title: 'Senior Full Stack Engineer',
      experiences: [
        {
          id: 'gashub',
          roles: [
            {
              id: 'gashub-fullstack',
              bullets: [
                'Reduced per-block data-load commits to **<2ms** across `A & B` trading workflows.',
                'Reduced marketplace startup code with shell-first rendering, shrinking the initial JavaScript entry by **78.2%** (**75.9% gzip**).',
              ],
            },
          ],
        },
      ],
      excludeExperiences: ['finatec'],
      projects: [
        {
          name: 'SEC Filings RAG Application',
          stack: 'Python, Qdrant, Groq API',
          period: 'Personal Project',
          link: 'https://github.com/santosdanilo/ai-specialization',
          bullets: [
            'Built hybrid retrieval combining dense embeddings, **BM25**, and **ColBERT** reranking.',
          ],
        },
      ],
      skills: {
        ai: 'RAG, Qdrant, LLM APIs',
        devops: null,
      },
    };

    await fs.writeFile(customFixturePath, yaml.dump(customFixture), 'utf8');

    const merged = await generateResume(baseResumePath, customFixturePath, outputPdfPath, {
      verifyPdf: true,
      maxPages: 2,
      strict: true,
    });

    assert.equal('devops' in merged.skills, false);
    assert.equal(merged.skills.ai, 'RAG, Qdrant, LLM APIs');

    const verification = verifyPDF(outputPdfPath, merged, { maxPages: 2 });
    assert.equal(verification.atsReadable, true);
    assert.ok(verification.pages !== null && verification.pages <= 2);
    assert.equal(verification.errors.length, 0);
    assert.ok(verification.wordCount > 100);

    const extracted = execFileSync('pdftotext', [outputPdfPath, '-'], { encoding: 'utf8' });
    assert.ok(extracted.includes('<2ms'), 'Expected extracted text to contain "<2ms"');
    assert.ok(extracted.includes('A & B'), 'Expected extracted text to contain "A & B"');
    assert.ok(!extracted.includes('**'), 'Expected zero raw "**" markdown tokens');
    assert.ok(!extracted.includes('{{'), 'Expected zero raw "{{" Handlebars tags');
    assert.ok(/\bProjects\b/i.test(extracted), 'Expected extracted text to contain Projects section');
    assert.ok(extracted.includes('AI:'), 'Expected extracted text to contain "AI:" skill label');
    assert.ok(!extracted.includes('DevOps:'), 'Expected omitted skill "DevOps:" to be absent');
  } finally {
    await fs.remove(tmpDir);
  }
});
