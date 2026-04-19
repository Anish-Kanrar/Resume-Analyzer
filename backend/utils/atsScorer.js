/**
 * ATS Scoring Engine
 * Deterministic, explainable scoring system for resume analysis
 * NO random numbers - all scores are logic-driven
 */

// ─── Constants ────────────────────────────────────────────────────────────────

const RESUME_SECTIONS = [
  'experience', 'work experience', 'employment', 'professional experience',
  'education', 'academic background', 'qualifications',
  'skills', 'technical skills', 'core competencies', 'expertise',
  'summary', 'objective', 'profile', 'about',
  'projects', 'portfolio', 'achievements',
  'certifications', 'certificates', 'licenses',
  'awards', 'honors', 'accomplishments',
  'publications', 'research', 'presentations',
  'volunteer', 'leadership', 'activities',
  'languages', 'interests', 'references',
];

const ACTION_VERBS = [
  // Leadership
  'led', 'managed', 'directed', 'supervised', 'oversaw', 'spearheaded', 'championed',
  'coordinated', 'mentored', 'coached', 'facilitated', 'guided', 'headed',
  // Achievement
  'achieved', 'accomplished', 'exceeded', 'surpassed', 'delivered', 'attained',
  'completed', 'earned', 'won', 'secured', 'obtained',
  // Technical
  'developed', 'built', 'designed', 'architected', 'engineered', 'implemented',
  'deployed', 'integrated', 'automated', 'optimized', 'refactored', 'created',
  'programmed', 'configured', 'established', 'launched', 'shipped',
  // Analysis
  'analyzed', 'evaluated', 'assessed', 'researched', 'identified', 'investigated',
  'diagnosed', 'measured', 'tracked', 'monitored', 'audited',
  // Improvement
  'improved', 'enhanced', 'increased', 'reduced', 'decreased', 'streamlined',
  'accelerated', 'boosted', 'strengthened', 'transformed', 'revamped', 'upgraded',
  'modernized', 'consolidated', 'simplified',
  // Collaboration
  'collaborated', 'partnered', 'liaised', 'communicated', 'presented', 'negotiated',
  'consulted', 'advised', 'supported', 'contributed',
  // Business
  'generated', 'drove', 'grew', 'expanded', 'scaled', 'launched', 'pioneered',
  'initiated', 'proposed', 'formulated', 'strategized',
];

const WEAK_VERBS = [
  'worked', 'helped', 'assisted', 'did', 'made', 'was', 'were', 'had', 'got',
  'used', 'handled', 'dealt', 'took', 'went', 'came', 'gave', 'tried',
];

const TECH_SKILLS_DICT = [
  // Languages
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'ruby', 'go', 'rust',
  'kotlin', 'swift', 'php', 'scala', 'r', 'matlab', 'perl', 'bash', 'sql',
  // Frontend
  'react', 'vue', 'angular', 'svelte', 'next.js', 'nuxt', 'html', 'css', 'sass',
  'tailwind', 'bootstrap', 'webpack', 'vite', 'redux', 'graphql',
  // Backend
  'node.js', 'express', 'django', 'flask', 'fastapi', 'spring', 'rails', 'laravel',
  'asp.net', 'nestjs', 'fastify',
  // Cloud & DevOps
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins', 'github actions',
  'ci/cd', 'ansible', 'linux', 'nginx', 'apache',
  // Databases
  'mongodb', 'postgresql', 'mysql', 'redis', 'elasticsearch', 'cassandra', 'dynamodb',
  'sqlite', 'oracle', 'sql server',
  // AI/ML
  'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'scikit-learn',
  'nlp', 'computer vision', 'data science', 'pandas', 'numpy', 'spark',
  // Tools
  'git', 'jira', 'figma', 'postman', 'swagger', 'junit', 'jest', 'pytest',
  'tableau', 'power bi', 'excel', 'salesforce',
];

const SOFT_SKILLS_DICT = [
  'leadership', 'communication', 'teamwork', 'problem solving', 'critical thinking',
  'project management', 'time management', 'adaptability', 'creativity', 'collaboration',
  'analytical', 'strategic', 'agile', 'scrum', 'kanban',
];

// ─── Text Utilities ───────────────────────────────────────────────────────────

/**
 * Normalize text for comparison
 */
const normalizeText = (text) => text.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Extract meaningful words (remove stopwords)
 */
const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should',
  'may', 'might', 'must', 'shall', 'can', 'not', 'no', 'nor', 'so', 'yet',
  'both', 'either', 'neither', 'each', 'few', 'more', 'most', 'other', 'some',
  'such', 'than', 'that', 'this', 'these', 'those', 'about', 'above', 'after',
  'also', 'any', 'because', 'before', 'between', 'during', 'if', 'into', 'its',
  'just', 'like', 'me', 'my', 'our', 'out', 'over', 'same', 'since', 'their',
  'them', 'then', 'there', 'they', 'through', 'under', 'up', 'us', 'very',
  'we', 'well', 'when', 'where', 'which', 'who', 'why', 'you', 'your',
]);

const extractKeywords = (text, minLength = 3) => {
  const normalized = normalizeText(text);
  const words = normalized.split(' ');
  return [...new Set(
    words.filter(w => w.length >= minLength && !STOPWORDS.has(w) && isNaN(w))
  )];
};

// ─── Section Detection ────────────────────────────────────────────────────────

const detectSections = (resumeText) => {
  const normalized = normalizeText(resumeText);
  const found = [];
  const missing = [];

  const coreRequired = ['experience', 'education', 'skills', 'summary'];
  const coreOptional = ['projects', 'certifications', 'awards'];

  RESUME_SECTIONS.forEach(section => {
    if (normalized.includes(section)) {
      // Group similar sections
      const group = coreRequired.find(r => section.includes(r)) || section;
      if (!found.includes(group)) found.push(group);
    }
  });

  coreRequired.forEach(req => {
    if (!found.some(f => f.includes(req))) {
      missing.push(req);
    }
  });

  return { found, missing };
};

// ─── Skills Extraction ────────────────────────────────────────────────────────

const extractSkills = (text) => {
  const normalized = normalizeText(text);
  const techFound = TECH_SKILLS_DICT.filter(skill => normalized.includes(skill));
  const softFound = SOFT_SKILLS_DICT.filter(skill => normalized.includes(skill));
  return [...new Set([...techFound, ...softFound])];
};

const extractJobSkills = (jobDescription) => {
  const normalized = normalizeText(jobDescription);
  const allSkills = [...TECH_SKILLS_DICT, ...SOFT_SKILLS_DICT];
  return allSkills.filter(skill => normalized.includes(skill));
};

// ─── Action Verb Analysis ─────────────────────────────────────────────────────

const analyzeActionVerbs = (resumeText) => {
  const normalized = normalizeText(resumeText);
  const words = normalized.split(/\s+/);

  const found = ACTION_VERBS.filter(verb => words.includes(verb));
  const weakFound = WEAK_VERBS.filter(verb => words.includes(verb));

  return { found, weakFound };
};

// ─── Impact Number Detection ──────────────────────────────────────────────────

const hasImpactNumbers = (text) => {
  // Look for percentages, numbers with $, multipliers
  const patterns = [
    /\d+%/g,
    /\$[\d,]+/g,
    /\d+x\b/gi,
    /\b\d{2,}\+?\s*(users|clients|customers|employees|members|people|projects|products)/gi,
    /increased|decreased|reduced|improved.*\d+/gi,
  ];
  return patterns.some(p => p.test(text));
};

// ─── Keyword Matching ─────────────────────────────────────────────────────────

const matchKeywords = (resumeText, jobDescription) => {
  const resumeKeywords = new Set(extractKeywords(resumeText));
  const jobKeywords = extractKeywords(jobDescription, 4); // min 4 chars for job keywords

  const matched = jobKeywords.filter(kw => resumeKeywords.has(kw));
  const missing = jobKeywords.filter(kw => !resumeKeywords.has(kw));

  return {
    matched: [...new Set(matched)].slice(0, 30),
    missing: [...new Set(missing)].slice(0, 30),
    matchRate: jobKeywords.length > 0 ? matched.length / jobKeywords.length : 0,
  };
};

// ─── Master Scoring Function ──────────────────────────────────────────────────

/**
 * Calculate ATS score deterministically
 * Total: 100 points
 * - Keyword Match: 40pts
 * - Skills Relevance: 30pts
 * - Structure Completeness: 20pts
 * - Action Verbs: 10pts
 */
const calculateATSScore = (resumeText, jobDescription) => {
  const resumeNorm = normalizeText(resumeText);

  // ── 1. Keyword Match (40 pts) ──────────────────────────────────────────────
  const { matched, missing, matchRate } = matchKeywords(resumeText, jobDescription);
  const keywordScore = Math.round(matchRate * 40);

  // ── 2. Skills Relevance (30 pts) ───────────────────────────────────────────
  const resumeSkills = extractSkills(resumeText);
  const jobSkills = extractJobSkills(jobDescription);

  let skillScore = 0;
  if (jobSkills.length > 0) {
    const matchedSkills = resumeSkills.filter(s => jobSkills.includes(s));
    skillScore = Math.round((matchedSkills.length / jobSkills.length) * 30);
  } else {
    // If no specific skills in JD, score based on resume skill density
    skillScore = Math.min(30, Math.round(resumeSkills.length * 2));
  }

  // ── 3. Structure Completeness (20 pts) ─────────────────────────────────────
  const { found: sectionsFound, missing: sectionsMissing } = detectSections(resumeText);
  const structureScore = Math.round(
    Math.min(1, sectionsFound.length / 5) * 20 // Full marks for 5+ sections
  );

  // ── 4. Action Verbs & Impact (10 pts) ──────────────────────────────────────
  const { found: actionVerbsFound, weakFound } = analyzeActionVerbs(resumeText);
  const hasNumbers = hasImpactNumbers(resumeText);
  const wordCount = resumeText.split(/\s+/).length;

  let verbScore = 0;
  // 5 pts for having 3+ strong action verbs
  if (actionVerbsFound.length >= 3) verbScore += 5;
  else if (actionVerbsFound.length >= 1) verbScore += 2;
  // 3 pts for impact numbers
  if (hasNumbers) verbScore += 3;
  // 2 pts for appropriate length
  if (wordCount >= 300 && wordCount <= 800) verbScore += 2;
  else if (wordCount >= 150) verbScore += 1;

  // ── Total Score ────────────────────────────────────────────────────────────
  const totalScore = Math.min(100, keywordScore + skillScore + structureScore + verbScore);

  // ── Generate Weaknesses ────────────────────────────────────────────────────
  const weaknesses = [];
  if (keywordScore < 24) weaknesses.push('Low keyword alignment with job description');
  if (skillScore < 18) weaknesses.push('Missing key skills required for this role');
  if (structureScore < 12) weaknesses.push('Resume is missing important sections (e.g., Summary, Skills)');
  if (!hasNumbers) weaknesses.push('No quantifiable achievements or impact metrics found');
  if (weakFound.length > actionVerbsFound.length) weaknesses.push('Overuse of weak verbs (worked, helped, did)');
  if (wordCount < 200) weaknesses.push('Resume is too short - add more detail to your experience');
  if (wordCount > 1000) weaknesses.push('Resume may be too long - aim for 400-700 words');
  if (sectionsMissing.length > 2) weaknesses.push('Several key resume sections are missing');

  // ── Generate Suggestions ───────────────────────────────────────────────────
  const suggestions = [];

  if (!hasNumbers) {
    suggestions.push({
      category: 'Impact',
      priority: 'high',
      text: 'Add measurable achievements with numbers (e.g., "Increased sales by 35%", "Managed team of 8 engineers")',
    });
  }

  if (missing.length > 5) {
    suggestions.push({
      category: 'Keywords',
      priority: 'high',
      text: `Add ${missing.slice(0, 5).join(', ')} and other missing keywords from the job description`,
    });
  }

  if (weakFound.length > 3) {
    suggestions.push({
      category: 'Language',
      priority: 'medium',
      text: `Replace weak verbs (${weakFound.slice(0, 3).join(', ')}) with strong action verbs like "Led", "Engineered", "Accelerated"`,
    });
  }

  if (sectionsMissing.includes('summary')) {
    suggestions.push({
      category: 'Structure',
      priority: 'high',
      text: 'Add a professional summary section highlighting your top 3 qualifications for this role',
    });
  }

  if (sectionsMissing.includes('skills')) {
    suggestions.push({
      category: 'Structure',
      priority: 'high',
      text: 'Add a dedicated Skills section listing technical tools, languages, and methodologies',
    });
  }

  const missingJobSkills = jobSkills.filter(s => !resumeSkills.includes(s));
  if (missingJobSkills.length > 0) {
    suggestions.push({
      category: 'Skills',
      priority: 'medium',
      text: `Consider gaining or highlighting: ${missingJobSkills.slice(0, 4).join(', ')}`,
    });
  }

  if (actionVerbsFound.length < 5) {
    suggestions.push({
      category: 'Language',
      priority: 'medium',
      text: 'Start bullet points with powerful action verbs: "Architected", "Spearheaded", "Delivered", "Optimized"',
    });
  }

  if (!resumeNorm.includes('github') && !resumeNorm.includes('linkedin') && !resumeNorm.includes('portfolio')) {
    suggestions.push({
      category: 'Completeness',
      priority: 'low',
      text: 'Add links to LinkedIn, GitHub portfolio, or personal website to strengthen your application',
    });
  }

  return {
    atsScore: totalScore,
    scoreBreakdown: {
      keywordMatch: { score: keywordScore, weight: 40, details: `${matched.length} of ${matched.length + missing.length} job keywords matched` },
      skillsRelevance: { score: skillScore, weight: 30, details: `${resumeSkills.length} skills detected; ${jobSkills.length} required` },
      structureCompleteness: { score: structureScore, weight: 20, details: `${sectionsFound.length} sections found; ${sectionsMissing.length} missing` },
      actionVerbs: { score: verbScore, weight: 10, details: `${actionVerbsFound.length} strong verbs; ${hasNumbers ? 'impact numbers present' : 'no numbers found'}` },
    },
    matchedKeywords: matched,
    missingKeywords: missing,
    detectedSkills: resumeSkills,
    jobRequiredSkills: jobSkills,
    weaknesses,
    suggestions,
    sectionsFound,
    sectionsMissing,
    actionVerbsFound: actionVerbsFound.slice(0, 20),
    wordCount,
  };
};

module.exports = {
  calculateATSScore,
  extractSkills,
  matchKeywords,
  detectSections,
  analyzeActionVerbs,
};
