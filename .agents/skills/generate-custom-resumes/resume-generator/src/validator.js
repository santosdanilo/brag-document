import fs from 'fs-extra';
import path from 'path';
import { loadYAML } from './parser.js';

const PLACEHOLDER_INNER_PATTERNS = [
  /^your\b.*$/i,
  /^project\s+name$/i,
  /^another\s+project$/i,
  /^company(?:\s+name)?$/i,
  /^role(?:\s+title)?$/i,
  /^date$/i,
  /^(?:start|end)\s+date$/i,
  /^period$/i,
  /^metric$/i,
  /^quantified\s+metric$/i,
  /^number$/i,
  /^percentage$/i,
  /^degree$/i,
  /^institution(?:\s+name)?$/i,
  /^university$/i,
  /^location$/i,
  /^city$/i,
  /^skill\s*\d*$/i,
  /^technology$/i,
  /^insert\b.*$/i,
  /^replace\b.*$/i,
  /^tbd$/i,
  /^todo$/i,
];

const BRACKET_TOKEN_REGEX = /(?<!\\)\[([^\[\]\n]+)\](?!\()/g;

export const BANNED_TERMS = [
  'world-class',
  'exceptional',
  'unparalleled',
  'amazing',
  'results-driven',
  'team player',
  'passionate',
  'hard-working',
  'spearheaded',
];

const BANNED_TERMS_REGEX = new RegExp(
  `\\b(${BANNED_TERMS.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`,
  'gi'
);

const MAX_BULLET_LENGTH = 260;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function checkTextQuality(text, context, errors, warnings, { checkLength = false } = {}) {
  if (typeof text !== 'string') return;

  // Check unfilled template placeholders while ignoring markdown links [text](url)
  BRACKET_TOKEN_REGEX.lastIndex = 0;
  let match;
  while ((match = BRACKET_TOKEN_REGEX.exec(text)) !== null) {
    const inner = match[1].trim();
    if (PLACEHOLDER_INNER_PATTERNS.some(pattern => pattern.test(inner))) {
      errors.push(`${context}: contains unfilled template placeholder "${match[0]}"`);
    }
  }

  // Check banned superlatives and fluff (warnings)
  const foundTerms = new Set();
  BANNED_TERMS_REGEX.lastIndex = 0;
  while ((match = BANNED_TERMS_REGEX.exec(text)) !== null) {
    foundTerms.add(match[1].toLowerCase());
  }
  for (const term of foundTerms) {
    warnings.push(`${context}: contains discouraged term "${term}" (see guidelines/resume-tone-rubric.md)`);
  }

  // Check overly long bullets (warnings)
  if (checkLength && text.trim().length > MAX_BULLET_LENGTH) {
    warnings.push(`${context}: bullet is ${text.trim().length} chars (recommended <= ${MAX_BULLET_LENGTH})`);
  }
}

function validateBullets(bullets, context, errors, warnings) {
  if (!Array.isArray(bullets) || bullets.length === 0) {
    errors.push(`${context}: "bullets" must be a non-empty array of strings`);
    return;
  }

  bullets.forEach((bullet, index) => {
    const bulletContext = `${context}.bullets[${index}]`;
    if (!isNonEmptyString(bullet)) {
      errors.push(`${bulletContext}: bullet must be a non-empty string`);
      return;
    }
    checkTextQuality(bullet, bulletContext, errors, warnings, { checkLength: true });
  });
}

function validateProjects(projects, context, errors, warnings) {
  if (!Array.isArray(projects)) {
    errors.push(`${context}: "projects" must be an array`);
    return;
  }

  projects.forEach((project, index) => {
    const projContext = `${context}.projects[${index}]`;
    if (!isPlainObject(project)) {
      errors.push(`${projContext}: project entry must be an object`);
      return;
    }

    if (!isNonEmptyString(project.name)) {
      errors.push(`${projContext}: missing required field "name"`);
    } else {
      checkTextQuality(project.name, `${projContext}.name`, errors, warnings);
    }

    const hasBullets = project.bullets !== undefined;
    const hasDescription = isNonEmptyString(project.description);

    if (!hasBullets && !hasDescription) {
      errors.push(`${projContext}: must define either "bullets" or "description"`);
    }

    if (project.description !== undefined) {
      if (!isNonEmptyString(project.description)) {
        errors.push(`${projContext}.description: must be a non-empty string`);
      } else {
        checkTextQuality(project.description, `${projContext}.description`, errors, warnings);
      }
    }

    if (hasBullets) {
      validateBullets(project.bullets, projContext, errors, warnings);
    }

    if (typeof project.stack === 'string') {
      checkTextQuality(project.stack, `${projContext}.stack`, errors, warnings);
    }
    if (typeof project.period === 'string') {
      checkTextQuality(project.period, `${projContext}.period`, errors, warnings);
    }
    if (typeof project.link === 'string') {
      checkTextQuality(project.link, `${projContext}.link`, errors, warnings);
    }
  });
}

function validateSkills(skills, context, errors, warnings, { allowOmit = false } = {}) {
  if (!isPlainObject(skills)) {
    errors.push(`${context}.skills: must be an object`);
    return;
  }

  for (const [key, value] of Object.entries(skills)) {
    const skillContext = `${context}.skills.${key}`;
    if (allowOmit && (value === null || value === '')) {
      continue;
    }
    if (typeof value !== 'string') {
      errors.push(`${skillContext}: skill value must be a string`);
      continue;
    }
    if (!allowOmit && value.trim().length === 0) {
      errors.push(`${skillContext}: skill value must be a non-empty string`);
      continue;
    }
    checkTextQuality(value, skillContext, errors, warnings);
  }
}

function validateEducation(education, context, errors, warnings) {
  if (!Array.isArray(education)) {
    errors.push(`${context}.education: must be an array`);
    return;
  }

  education.forEach((item, index) => {
    const eduContext = `${context}.education[${index}]`;
    if (!isPlainObject(item)) {
      errors.push(`${eduContext}: education entry must be an object`);
      return;
    }
    if (typeof item.degree === 'string') {
      checkTextQuality(item.degree, `${eduContext}.degree`, errors, warnings);
    }
    if (typeof item.institution === 'string') {
      checkTextQuality(item.institution, `${eduContext}.institution`, errors, warnings);
    }
    if (typeof item.details === 'string') {
      checkTextQuality(item.details, `${eduContext}.details`, errors, warnings);
    }
  });
}

/**
 * Validate a base resume YAML object
 * @param {Object} baseData - Parsed base resume data
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
export function validateBaseResume(baseData) {
  const errors = [];
  const warnings = [];
  const context = 'base';

  if (!isPlainObject(baseData)) {
    return {
      valid: false,
      errors: [`${context}: resume data must be a YAML mapping/object`],
      warnings,
    };
  }

  for (const field of ['name', 'email', 'title']) {
    if (!isNonEmptyString(baseData[field])) {
      errors.push(`${context}: missing required top-level field "${field}"`);
    } else {
      checkTextQuality(baseData[field], `${context}.${field}`, errors, warnings);
    }
  }

  if (baseData.introduction !== undefined) {
    if (!isNonEmptyString(baseData.introduction)) {
      errors.push(`${context}.introduction: must be a non-empty string`);
    } else {
      checkTextQuality(baseData.introduction, `${context}.introduction`, errors, warnings);
    }
  }

  if (!Array.isArray(baseData.experiences) || baseData.experiences.length === 0) {
    errors.push(`${context}: "experiences" must be a non-empty array`);
  } else {
    const seenCompanyIds = new Set();

    baseData.experiences.forEach((exp, expIndex) => {
      const expContext = `${context}.experiences[${expIndex}]`;
      if (!isPlainObject(exp)) {
        errors.push(`${expContext}: experience entry must be an object`);
        return;
      }

      if (!isNonEmptyString(exp.id)) {
        errors.push(`${expContext}: missing required field "id"`);
      } else if (seenCompanyIds.has(exp.id)) {
        errors.push(`${expContext}: duplicate experience id "${exp.id}"`);
      } else {
        seenCompanyIds.add(exp.id);
      }

      if (typeof exp.company === 'string') {
        checkTextQuality(exp.company, `${expContext}.company`, errors, warnings);
      }

      if (exp.roles !== undefined) {
        if (!Array.isArray(exp.roles)) {
          errors.push(`${expContext}.roles: must be an array`);
        } else {
          const seenRoleIds = new Set();
          exp.roles.forEach((role, roleIndex) => {
            const roleContext = `${expContext}.roles[${roleIndex}]`;
            if (!isPlainObject(role)) {
              errors.push(`${roleContext}: role entry must be an object`);
              return;
            }

            if (!isNonEmptyString(role.id)) {
              errors.push(`${roleContext}: missing required field "id"`);
            } else if (seenRoleIds.has(role.id)) {
              errors.push(`${roleContext}: duplicate role id "${role.id}" in experience "${exp.id || expIndex}"`);
            } else {
              seenRoleIds.add(role.id);
            }

            if (typeof role.title === 'string') {
              checkTextQuality(role.title, `${roleContext}.title`, errors, warnings);
            }
            if (typeof role.period === 'string') {
              checkTextQuality(role.period, `${roleContext}.period`, errors, warnings);
            }
            if (typeof role.note === 'string') {
              checkTextQuality(role.note, `${roleContext}.note`, errors, warnings);
            }
            if (role.bullets !== undefined) {
              validateBullets(role.bullets, roleContext, errors, warnings);
            }
          });
        }
      }
    });
  }

  if (baseData.projects !== undefined) {
    validateProjects(baseData.projects, context, errors, warnings);
  }

  if (baseData.skills !== undefined) {
    validateSkills(baseData.skills, context, errors, warnings, { allowOmit: false });
  }

  if (baseData.education !== undefined) {
    validateEducation(baseData.education, context, errors, warnings);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validate a custom override resume YAML object against the base resume
 * @param {Object} baseData - Parsed base resume data
 * @param {Object} customData - Parsed custom resume data
 * @param {string} [filePath='custom'] - File path label for error reporting
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
export function validateCustomResume(baseData, customData, filePath = 'custom') {
  const errors = [];
  const warnings = [];
  const context = filePath;

  if (!isPlainObject(customData)) {
    return {
      valid: false,
      errors: [`${context}: custom resume data must be a YAML mapping/object`],
      warnings,
    };
  }

  // Build map of base company IDs -> Set of role IDs
  const baseExpMap = new Map();
  if (isPlainObject(baseData) && Array.isArray(baseData.experiences)) {
    for (const exp of baseData.experiences) {
      if (isPlainObject(exp) && isNonEmptyString(exp.id)) {
        const roleIds = new Set();
        if (Array.isArray(exp.roles)) {
          for (const role of exp.roles) {
            if (isPlainObject(role) && isNonEmptyString(role.id)) {
              roleIds.add(role.id);
            }
          }
        }
        baseExpMap.set(exp.id, roleIds);
      }
    }
  }

  if (customData.title !== undefined) {
    if (!isNonEmptyString(customData.title)) {
      errors.push(`${context}.title: must be a non-empty string`);
    } else {
      checkTextQuality(customData.title, `${context}.title`, errors, warnings);
    }
  }

  if (customData.introduction !== undefined) {
    if (!isNonEmptyString(customData.introduction)) {
      errors.push(`${context}.introduction: must be a non-empty string`);
    } else {
      checkTextQuality(customData.introduction, `${context}.introduction`, errors, warnings);
    }
  }

  if (customData.excludeExperiences !== undefined) {
    if (!Array.isArray(customData.excludeExperiences)) {
      errors.push(`${context}.excludeExperiences: must be an array of company IDs`);
    } else {
      customData.excludeExperiences.forEach((id, index) => {
        if (!isNonEmptyString(id)) {
          errors.push(`${context}.excludeExperiences[${index}]: must be a non-empty string`);
        } else if (!baseExpMap.has(id)) {
          warnings.push(`${context}.excludeExperiences[${index}]: id "${id}" not found in base resume`);
        }
      });
    }
  }

  if (customData.experiences !== undefined) {
    if (!Array.isArray(customData.experiences)) {
      errors.push(`${context}.experiences: must be an array`);
    } else {
      const seenCompanyIds = new Set();

      customData.experiences.forEach((exp, expIndex) => {
        const expContext = `${context}.experiences[${expIndex}]`;
        if (!isPlainObject(exp)) {
          errors.push(`${expContext}: experience entry must be an object`);
          return;
        }

        let isNewCompany = false;

        if (!isNonEmptyString(exp.id)) {
          errors.push(`${expContext}: missing required field "id"`);
        } else {
          if (seenCompanyIds.has(exp.id)) {
            errors.push(`${expContext}: duplicate experience id "${exp.id}"`);
          } else {
            seenCompanyIds.add(exp.id);
          }

          if (!baseExpMap.has(exp.id)) {
            if (exp.allowNew === true) {
              isNewCompany = true;
            } else {
              errors.push(
                `${expContext}: experience id "${exp.id}" not found in base resume (set allowNew: true if intentional)`
              );
            }
          }
        }

        if (typeof exp.company === 'string') {
          checkTextQuality(exp.company, `${expContext}.company`, errors, warnings);
        }

        if (exp.roles !== undefined) {
          if (!Array.isArray(exp.roles)) {
            errors.push(`${expContext}.roles: must be an array`);
          } else {
            const baseRoleIds = isNonEmptyString(exp.id) ? baseExpMap.get(exp.id) : null;
            const seenRoleIds = new Set();

            exp.roles.forEach((role, roleIndex) => {
              const roleContext = `${expContext}.roles[${roleIndex}]`;
              if (!isPlainObject(role)) {
                errors.push(`${roleContext}: role entry must be an object`);
                return;
              }

              if (!isNonEmptyString(role.id)) {
                errors.push(`${roleContext}: missing required field "id"`);
              } else {
                if (seenRoleIds.has(role.id)) {
                  errors.push(`${roleContext}: duplicate role id "${role.id}" in experience "${exp.id || expIndex}"`);
                } else {
                  seenRoleIds.add(role.id);
                }

                if (baseRoleIds && !isNewCompany && !baseRoleIds.has(role.id) && role.allowNew !== true) {
                  errors.push(
                    `${roleContext}: role id "${role.id}" not found under experience "${exp.id}" in base resume (set allowNew: true if intentional)`
                  );
                }
              }

              if (typeof role.title === 'string') {
                checkTextQuality(role.title, `${roleContext}.title`, errors, warnings);
              }
              if (typeof role.period === 'string') {
                checkTextQuality(role.period, `${roleContext}.period`, errors, warnings);
              }
              if (typeof role.note === 'string') {
                checkTextQuality(role.note, `${roleContext}.note`, errors, warnings);
              }
              if (role.bullets !== undefined) {
                validateBullets(role.bullets, roleContext, errors, warnings);
              }
            });
          }
        }
      });
    }
  }

  if (customData.projects !== undefined) {
    validateProjects(customData.projects, context, errors, warnings);
  }

  if (customData.skills !== undefined) {
    validateSkills(customData.skills, context, errors, warnings, { allowOmit: true });
  }

  if (customData.education !== undefined) {
    validateEducation(customData.education, context, errors, warnings);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

function discoverCustomResumeFiles(projectRoot) {
  const discovered = [];

  // resumes/*/resume.yaml
  const resumesDir = path.join(projectRoot, 'resumes');
  if (fs.existsSync(resumesDir)) {
    const entries = fs.readdirSync(resumesDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const candidate = path.join(resumesDir, entry.name, 'resume.yaml');
        if (fs.existsSync(candidate)) {
          discovered.push(candidate);
        }
      }
    }
  }

  // hiring-processes/*/*/resume.yaml
  const hiringDir = path.join(projectRoot, 'hiring-processes');
  if (fs.existsSync(hiringDir)) {
    const statusEntries = fs.readdirSync(hiringDir, { withFileTypes: true });
    for (const statusEntry of statusEntries) {
      if (!statusEntry.isDirectory()) continue;
      const statusDir = path.join(hiringDir, statusEntry.name);
      const processEntries = fs.readdirSync(statusDir, { withFileTypes: true });
      for (const processEntry of processEntries) {
        if (!processEntry.isDirectory()) continue;
        const candidate = path.join(statusDir, processEntry.name, 'resume.yaml');
        if (fs.existsSync(candidate)) {
          discovered.push(candidate);
        }
      }
    }
  }

  return discovered.sort();
}

/**
 * Discover and validate base resume and all custom resume.yaml files in the repository
 * @param {string} projectRoot - Absolute path to the repository root
 * @returns {{ valid: boolean, filesChecked: number, errors: string[], warnings: string[], results: Array }}
 */
export function validateAllResumes(projectRoot) {
  const results = [];
  const allErrors = [];
  const allWarnings = [];

  const basePath = path.join(projectRoot, 'resumes', 'resume-base.yaml');
  const baseRelative = path.relative(projectRoot, basePath);
  let baseData = null;

  if (!fs.existsSync(basePath)) {
    const error = `${baseRelative}: base resume file not found`;
    results.push({ file: baseRelative, type: 'base', valid: false, errors: [error], warnings: [] });
    allErrors.push(error);
  } else {
    try {
      baseData = loadYAML(basePath);
      const baseResult = validateBaseResume(baseData);
      const prefixedErrors = baseResult.errors.map(e => `${baseRelative}: ${e}`);
      const prefixedWarnings = baseResult.warnings.map(w => `${baseRelative}: ${w}`);
      results.push({
        file: baseRelative,
        type: 'base',
        valid: baseResult.valid,
        errors: prefixedErrors,
        warnings: prefixedWarnings,
      });
      allErrors.push(...prefixedErrors);
      allWarnings.push(...prefixedWarnings);
    } catch (err) {
      const error = `${baseRelative}: ${err.message}`;
      results.push({ file: baseRelative, type: 'base', valid: false, errors: [error], warnings: [] });
      allErrors.push(error);
    }
  }

  const customFiles = discoverCustomResumeFiles(projectRoot);
  for (const customPath of customFiles) {
    const relativePath = path.relative(projectRoot, customPath);
    try {
      const customData = loadYAML(customPath);
      const customResult = validateCustomResume(baseData, customData, relativePath);
      results.push({
        file: relativePath,
        type: 'custom',
        valid: customResult.valid,
        errors: customResult.errors,
        warnings: customResult.warnings,
      });
      allErrors.push(...customResult.errors);
      allWarnings.push(...customResult.warnings);
    } catch (err) {
      const error = `${relativePath}: ${err.message}`;
      results.push({
        file: relativePath,
        type: 'custom',
        valid: false,
        errors: [error],
        warnings: [],
      });
      allErrors.push(error);
    }
  }

  return {
    valid: allErrors.length === 0,
    filesChecked: results.length,
    errors: allErrors,
    warnings: allWarnings,
    results,
  };
}
