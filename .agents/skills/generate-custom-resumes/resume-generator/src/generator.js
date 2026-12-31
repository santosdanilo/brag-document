import Handlebars from 'handlebars';
import puppeteer from 'puppeteer';
import fs from 'fs-extra';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { loadYAML, mergeResumes } from './parser.js';
import { validateBaseResume, validateCustomResume } from './validator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const SKILL_LABEL_MAP = {
  languages: 'Languages',
  frontend: 'Frontend',
  backend: 'Backend',
  databases: 'Databases',
  testing: 'Testing',
  devops: 'DevOps',
  architecture: 'Architecture',
  ai: 'AI',
  cloud: 'Cloud',
  tools: 'Tools',
};

const SYSTEM_CHROME_CANDIDATES = [
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

/**
 * Escape HTML special characters so raw text (e.g. "<2ms", "A & B") renders safely
 * @param {string} str - Raw text
 * @returns {string} HTML-escaped string
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>"']/g, ch => HTML_ESCAPE_MAP[ch]);
}

/**
 * HTML-escape text and convert supported inline markdown (**bold**, `code`) to HTML
 * @param {string} str - Raw markdown text
 * @returns {string} Safe HTML string
 */
export function formatMarkdown(str) {
  if (!str) return '';
  return escapeHtml(str)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
}

/**
 * Format a skills category key into a display label
 * @param {string} key - Skill category key
 * @returns {string} Display label
 */
export function formatSkillLabel(key) {
  if (!key) return '';
  const normalized = String(key).trim();
  const lower = normalized.toLowerCase();
  if (SKILL_LABEL_MAP[lower]) {
    return SKILL_LABEL_MAP[lower];
  }
  return normalized
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, ch => ch.toUpperCase());
}

/**
 * Resolve a usable Chrome/Chromium executable path for Puppeteer
 * @returns {string|undefined} Executable path if found
 */
export function resolveChromeExecutable() {
  const envPath = process.env.PUPPETEER_EXECUTABLE_PATH;
  if (envPath && fs.existsSync(envPath)) {
    return envPath;
  }

  try {
    const bundled = puppeteer.executablePath();
    if (bundled && fs.existsSync(bundled)) {
      return bundled;
    }
  } catch {
    // Ignore missing Puppeteer-managed browser and fall back to system binaries
  }

  for (const candidate of SYSTEM_CHROME_CANDIDATES) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return undefined;
}

function getPuppeteerLaunchOptions() {
  const executablePath = resolveChromeExecutable();
  return {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    ...(executablePath ? { executablePath } : {}),
  };
}

// Register Handlebars helper to convert simple markdown to HTML safely
// Supports: **bold**, `code`, and → arrow
Handlebars.registerHelper('md', function(str) {
  if (!str) return '';
  if (typeof str !== 'string') return str;
  return new Handlebars.SafeString(formatMarkdown(str));
});

// Register Handlebars helper for formatting skill labels
Handlebars.registerHelper('formatSkillLabel', function(key) {
  return formatSkillLabel(key);
});

// Register Handlebars helper returning non-empty skill entries with formatted labels
Handlebars.registerHelper('skillEntries', function(skills) {
  if (!skills || typeof skills !== 'object') return [];
  return Object.entries(skills)
    .filter(([, value]) => typeof value === 'string' && value.trim().length > 0)
    .map(([key, value]) => ({
      key,
      label: formatSkillLabel(key),
      value,
    }));
});

// Register Handlebars helper for splitting strings by paragraphs
// Handles both | (literal) and > (folded) YAML block scalars
Handlebars.registerHelper('splitLines', function(str) {
  if (!str) return [];
  // Split by double newlines (paragraph breaks) or single newlines if no double newlines exist
  // This handles both | (literal) and > (folded) YAML block scalars
  const paragraphs = str.split(/\n\s*\n/).filter(p => p.trim());
  // If no paragraph breaks found, split by single newlines (backward compatibility)
  if (paragraphs.length === 1 && str.includes('\n')) {
    return str.split('\n').filter(line => line.trim());
  }
  return paragraphs.map(p => p.replace(/\n/g, ' ').trim());
});

/**
 * Load template and CSS files
 */
function loadTemplate() {
  const templatePath = path.join(__dirname, 'templates', 'resume.hbs');
  const cssPath = path.join(__dirname, 'templates', 'styles.css');

  const templateContent = fs.readFileSync(templatePath, 'utf8');
  const cssContent = fs.readFileSync(cssPath, 'utf8');

  return {
    template: Handlebars.compile(templateContent),
    css: cssContent
  };
}

/**
 * Verify a generated PDF for page count and ATS text extractability
 * @param {string} pdfPath - Path to the generated PDF file
 * @param {Object} resumeData - Merged resume data used to generate the PDF
 * @param {Object} [options] - Verification options
 * @param {number} [options.maxPages=2] - Maximum allowed page count
 * @returns {{ pdfPath: string, pages: number|null, wordCount: number, atsReadable: boolean, errors: string[], warnings: string[] }}
 */
export function verifyPDF(pdfPath, resumeData, { maxPages = 2 } = {}) {
  const errors = [];
  const warnings = [];
  let pages = null;
  let wordCount = 0;
  let atsReadable = false;

  if (!fs.existsSync(pdfPath)) {
    return {
      pdfPath,
      pages,
      wordCount,
      atsReadable,
      errors: [`PDF file not found: ${pdfPath}`],
      warnings,
    };
  }

  try {
    const info = execFileSync('pdfinfo', [pdfPath], { encoding: 'utf8' });
    const pagesMatch = info.match(/^Pages:\s*(\d+)/m);
    if (pagesMatch) {
      pages = Number.parseInt(pagesMatch[1], 10);
      if (pages > maxPages) {
        errors.push(`PDF has ${pages} page(s), exceeding maxPages (${maxPages})`);
      }
    } else {
      warnings.push('Could not parse page count from pdfinfo output');
    }
  } catch (error) {
    if (error.code === 'ENOENT') {
      warnings.push('pdfinfo binary not found; skipped page-count verification');
    } else {
      errors.push(`pdfinfo failed: ${error.message}`);
    }
  }

  try {
    const text = execFileSync('pdftotext', [pdfPath, '-'], { encoding: 'utf8' });
    const trimmed = text.trim();
    wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

    if (!trimmed) {
      errors.push('Extracted PDF text is empty (not ATS-readable)');
    } else {
      let checksPassed = true;

      if (resumeData?.name && !text.includes(resumeData.name)) {
        errors.push(`Extracted PDF text is missing resume name: "${resumeData.name}"`);
        checksPassed = false;
      }

      const expectedSections = [];
      if (resumeData?.introduction) expectedSections.push('Summary');
      if (Array.isArray(resumeData?.experiences) && resumeData.experiences.length > 0) {
        expectedSections.push('Experience');
      }
      if (Array.isArray(resumeData?.projects) && resumeData.projects.length > 0) {
        expectedSections.push('Projects');
      }
      if (Array.isArray(resumeData?.education) && resumeData.education.length > 0) {
        expectedSections.push('Education');
      }
      if (
        resumeData?.skills &&
        Object.values(resumeData.skills).some(value => typeof value === 'string' && value.trim().length > 0)
      ) {
        expectedSections.push('Skills');
      }

      for (const section of expectedSections) {
        const sectionRegex = new RegExp(`\\b${section}\\b`, 'i');
        if (!sectionRegex.test(text)) {
          errors.push(`Extracted PDF text is missing expected section header: "${section}"`);
          checksPassed = false;
        }
      }

      if (text.includes('**')) {
        errors.push('Extracted PDF text contains raw "**" markdown tokens');
        checksPassed = false;
      }

      if (text.includes('{{')) {
        errors.push('Extracted PDF text contains raw "{{" Handlebars template tags');
        checksPassed = false;
      }

      atsReadable = checksPassed;
    }
  } catch (error) {
    if (error.code === 'ENOENT') {
      warnings.push('pdftotext binary not found; skipped ATS text-extractability verification');
    } else {
      errors.push(`pdftotext failed: ${error.message}`);
    }
  }

  return {
    pdfPath,
    pages,
    wordCount,
    atsReadable,
    errors,
    warnings,
  };
}

/**
 * Generate PDF from resume data
 * @param {Object} resumeData - Merged resume data
 * @param {string} outputPath - Path to save the PDF
 */
export async function generatePDF(resumeData, outputPath) {
  const { template, css } = loadTemplate();

  // Prepare data for template
  const templateData = {
    ...resumeData,
    css: css
  };

  // Render HTML
  const html = template(templateData);

  // Generate PDF using Puppeteer
  const browser = await puppeteer.launch(getPuppeteerLaunchOptions());

  try {
    const page = await browser.newPage();

    // Set content
    await page.setContent(html, {
      waitUntil: 'networkidle0'
    });

    // Generate PDF
    await page.pdf({
      path: outputPath,
      format: 'A4',
      printBackground: true,
    });

    console.log(`✅ PDF generated: ${outputPath}`);
  } finally {
    await browser.close();
  }
}

/**
 * Generate resume from base and optional customization
 * @param {string} basePath - Path to base resume YAML
 * @param {string} customPath - Optional path to customization YAML
 * @param {string} outputPath - Path to save the PDF
 * @param {Object} [options] - Generation options
 * @param {boolean} [options.verifyPdf=false] - Run PDF verification after rendering
 * @param {number} [options.maxPages=2] - Maximum allowed PDF pages when verifying
 * @param {boolean} [options.strict=false] - Fail on validation or unknown ID errors
 */
export async function generateResume(
  basePath,
  customPath = null,
  outputPath,
  { verifyPdf = false, maxPages = 2, strict = false } = {}
) {
  try {
    // Load base resume
    const baseResume = loadYAML(basePath);

    // Load customization if provided
    let customResume = null;
    if (customPath) {
      if (fs.existsSync(customPath)) {
        customResume = loadYAML(customPath);
      } else if (strict) {
        throw new Error(`Custom resume file not found: ${customPath}`);
      }
    }

    if (strict) {
      const validationErrors = [];
      const baseResult = validateBaseResume(baseResume);
      validationErrors.push(...baseResult.errors);
      if (customResume) {
        const customResult = validateCustomResume(baseResume, customResume, customPath);
        validationErrors.push(...customResult.errors);
      }
      if (validationErrors.length > 0) {
        throw new Error(`Resume validation failed:\n- ${validationErrors.join('\n- ')}`);
      }
    }

    // Merge resumes
    const mergedResume = mergeResumes(baseResume, customResume, { strict });

    // Ensure output directory exists
    const outputDir = path.dirname(outputPath);
    await fs.ensureDir(outputDir);

    // Generate PDF
    await generatePDF(mergedResume, outputPath);

    if (verifyPdf) {
      const verification = verifyPDF(outputPath, mergedResume, { maxPages });
      for (const warning of verification.warnings) {
        console.warn(`⚠️  ${warning}`);
      }
      if (verification.errors.length > 0) {
        throw new Error(`PDF verification failed:\n- ${verification.errors.join('\n- ')}`);
      }
      console.log(
        `✅ PDF verified: ${verification.pages ?? 'unknown'} page(s), ${verification.wordCount} words, ATS readable: ${verification.atsReadable}`
      );
    }

    return mergedResume;
  } catch (error) {
    console.error('❌ Error generating resume:', error.message);
    throw error;
  }
}

/**
 * Generate cover letter PDF from a markdown file and base resume header info
 * @param {Object} resumeData - Resume data (for header: name, email, links)
 * @param {string} coverLetterContent - Raw markdown text of the cover letter
 * @param {string} outputPath - Path to save the PDF
 */
export async function generateCoverLetterPDF(resumeData, coverLetterContent, outputPath) {
  const templatePath = path.join(__dirname, 'templates', 'cover-letter.hbs');
  const cssPath = path.join(__dirname, 'templates', 'styles.css');

  const templateContent = fs.readFileSync(templatePath, 'utf8');
  const cssContent = fs.readFileSync(cssPath, 'utf8');
  const template = Handlebars.compile(templateContent);

  // Split cover letter into paragraphs (blank-line separated)
  const paragraphs = coverLetterContent
    .split(/\n\s*\n/)
    .map(p => p.replace(/\n/g, ' ').trim())
    .filter(p => p.length > 0);

  const templateData = {
    name: resumeData.name,
    email: resumeData.email,
    links: resumeData.links,
    paragraphs,
    css: cssContent,
  };

  const html = template(templateData);

  const browser = await puppeteer.launch(getPuppeteerLaunchOptions());

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    await page.pdf({
      path: outputPath,
      format: 'A4',
      printBackground: true,
    });
    console.log(`✅ Cover letter PDF generated: ${outputPath}`);
  } finally {
    await browser.close();
  }
}

/**
 * Generate cover letter from a markdown file and base resume
 * @param {string} basePath - Path to base resume YAML (for header info)
 * @param {string} customPath - Optional path to customization YAML
 * @param {string} coverLetterPath - Path to the cover letter markdown file
 * @param {string} outputPath - Path to save the cover letter PDF
 */
export async function generateCoverLetter(basePath, customPath = null, coverLetterPath, outputPath) {
  try {
    const baseResume = loadYAML(basePath);

    let customResume = null;
    if (customPath && fs.existsSync(customPath)) {
      customResume = loadYAML(customPath);
    }

    const mergedResume = mergeResumes(baseResume, customResume);

    if (!fs.existsSync(coverLetterPath)) {
      throw new Error(`Cover letter file not found: ${coverLetterPath}`);
    }

    const coverLetterContent = fs.readFileSync(coverLetterPath, 'utf8');

    const outputDir = path.dirname(outputPath);
    await fs.ensureDir(outputDir);

    await generateCoverLetterPDF(mergedResume, coverLetterContent, outputPath);
  } catch (error) {
    console.error('❌ Error generating cover letter:', error.message);
    throw error;
  }
}
