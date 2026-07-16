import { GoogleGenerativeAI } from '@google/generative-ai';

const MODEL_NAME = 'gemini-2.5-flash';

// Hard caps so a single oversized request can't burn quota or blow the token limit.
export const MAX_RESUME_CHARS = 30000;
export const MAX_JD_CHARS = 15000;

// Single stable provider: Google Gemini via GEMINI_API_KEY only.
export function getApiKey() {
  return process.env.GEMINI_API_KEY || '';
}

// ---------------------------------------------------------------------------
// Rate limiting (in-memory, per warm serverless instance). Not a distributed
// limiter, but enough to stop one client from hammering the quota in a burst.
// ---------------------------------------------------------------------------
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const rateBuckets = new Map();

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function checkRateLimit(req) {
  const now = Date.now();
  const ip = getClientIp(req);
  const bucket = rateBuckets.get(ip);

  // Buckets are pruned lazily — expired windows are simply overwritten.
  if (!bucket || now - bucket.windowStart >= RATE_LIMIT_WINDOW_MS) {
    rateBuckets.set(ip, { windowStart: now, count: 1 });
    return { allowed: true };
  }

  bucket.count += 1;
  if (bucket.count > RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.ceil((bucket.windowStart + RATE_LIMIT_WINDOW_MS - now) / 1000);
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true };
}

// ---------------------------------------------------------------------------
// Retry + timeout wrapper for every model call.
// ---------------------------------------------------------------------------
const MODEL_TIMEOUT_MS = 45 * 1000;
const MAX_ATTEMPTS = 3;

function isRetryable(error) {
  const message = String(error?.message || '');
  const status = error?.status || error?.response?.status;
  // Retry on rate limits, transient server errors, and timeouts — not on bad input / bad key.
  if (status === 429 || (status >= 500 && status < 600)) return true;
  return /429|500|502|503|504|timeout|timed out|fetch failed|ECONNRESET|network/i.test(message);
}

async function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function withRetry(fn, label) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await withTimeout(fn(), MODEL_TIMEOUT_MS, label);
    } catch (error) {
      lastError = error;
      console.error(`[api] ${label} attempt ${attempt}/${MAX_ATTEMPTS} failed:`, error?.message || error);
      if (attempt === MAX_ATTEMPTS || !isRetryable(error)) break;
      // Exponential backoff with jitter: ~1s, ~2s.
      const delay = 1000 * 2 ** (attempt - 1) + Math.random() * 250;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastError;
}

// Map raw provider errors to friendly, safe-to-display messages.
export function toFriendlyError(error, fallback) {
  const message = String(error?.message || '');
  const status = error?.status || error?.response?.status;

  if (/not configured/i.test(message)) {
    return { status: 503, message: 'The AI service is not configured yet. Please try again later.' };
  }
  if (status === 429 || /429|quota|rate limit/i.test(message)) {
    return { status: 429, message: 'The AI service is busy right now. Please wait a minute and try again.' };
  }
  if (/timed out/i.test(message)) {
    return { status: 504, message: 'The AI service took too long to respond. Please try again.' };
  }
  if (/API key|permission|401|403/i.test(message)) {
    return { status: 503, message: 'The AI service is temporarily unavailable. Please try again later.' };
  }
  return { status: 502, message: fallback };
}

// Validate and truncate user-provided text inputs.
export function sanitizeText(value, maxChars) {
  if (typeof value !== 'string') return '';
  return value.slice(0, maxChars);
}

function getGenAI() {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('AI backend is not configured. Set GEMINI_API_KEY in your deployment environment.');
  }

  return new GoogleGenerativeAI(apiKey);
}

function cleanModelText(text) {
  return text.replace(/^```(?:json|html)?\s*/i, '').replace(/```\s*$/i, '').trim();
}

function parseJson(text) {
  return JSON.parse(cleanModelText(text));
}

export function normalizeAnalysisResult(data) {
  if (!data) return {};

  const matchScore = typeof data.matchScore === 'number' ? data.matchScore : (typeof data.match_score === 'number' ? data.match_score : 50);
  const summary = data.summary || data.match_summary || '';
  const rawMetrics = data.metrics || data.sub_metrics || {};
  const metrics = {
    impact: typeof rawMetrics.impact === 'number' ? rawMetrics.impact : (typeof rawMetrics.impact_score === 'number' ? rawMetrics.impact_score : 50),
    ats: typeof rawMetrics.ats === 'number' ? rawMetrics.ats : (typeof rawMetrics.ats_score === 'number' ? rawMetrics.ats_score : 50),
    tone: typeof rawMetrics.tone === 'number' ? rawMetrics.tone : (typeof rawMetrics.tone_score === 'number' ? rawMetrics.tone_score : 50)
  };

  const strengths = Array.isArray(data.strengths) ? data.strengths : [];
  const weaknesses = Array.isArray(data.weaknesses) ? data.weaknesses : [];
  const missingKeywords = Array.isArray(data.missingKeywords) ? data.missingKeywords : (Array.isArray(data.missing_keywords) ? data.missing_keywords : []);
  const matchedKeywords = Array.isArray(data.matchedKeywords) ? data.matchedKeywords : (Array.isArray(data.matched_keywords) ? data.matched_keywords : []);
  const rawBullets = Array.isArray(data.bullets) ? data.bullets : (Array.isArray(data.optimized_bullets) ? data.optimized_bullets : []);
  const bullets = rawBullets.map((b) => ({
    original: b.original || b.originalText || b.original_bullet || b.orig || '',
    improved: b.improved || b.improvedText || b.improved_bullet || b.imp || '',
    explanation: b.explanation || b.explanationText || b.explanation_text || b.exp || ''
  }));
  const interviewQuestions = Array.isArray(data.interviewQuestions) ? data.interviewQuestions : (Array.isArray(data.interview_questions) ? data.interview_questions : []);
  const elevatorPitch = data.elevatorPitch || data.elevator_pitch || data.pitch || '';
  const rawSkillsGap = Array.isArray(data.skillsGap) ? data.skillsGap : (Array.isArray(data.skills_gap) ? data.skills_gap : []);
  const skillsGap = rawSkillsGap.map((s) => ({
    name: s.name || s.skillName || s.skill || '',
    score: typeof s.score === 'number' ? s.score : (typeof s.alignmentScore === 'number' ? s.alignmentScore : 50)
  }));

  return {
    matchScore,
    summary,
    metrics,
    strengths,
    weaknesses,
    missingKeywords,
    matchedKeywords,
    bullets,
    interviewQuestions,
    elevatorPitch,
    skillsGap
  };
}

function buildSystemPrompt() {
  return `You are an expert ATS (Applicant Tracking System) optimizer and professional resume writer.
Analyze the provided resume text against the target job description. Focus on:
1. Scoring the overall match rate (0 to 100). Calculate this score strictly, objectively, and critically based on how well the candidate's actual skills, experience years, and qualifications match the core requirements of the job description. Do NOT default to high scores. Be extremely critical:
   - 90-100: Exceptional candidate meeting 100% of all required AND preferred criteria, with clear years of experience in the exact technologies/domains.
   - 75-89: Good candidate matching all core requirements, but might have minor gaps in secondary/preferred skills.
   - 55-74: Fair candidate who has some relevant experience but lacks multiple core requirements or has fewer years of experience than specified.
   - 30-54: Poor match with major gaps in critical technical skills, experience levels, or domain knowledge.
   - 0-29: Unrelated background or severe mismatch.
   If key languages, frameworks, or experience years are missing, deduct points heavily. E.g., if the JD requires 5 years of React experience and the resume shows only 2 years, this is a significant gap and the score MUST reflect that (e.g. max 60).
2. Breaking down sub-metrics: Impact/Results, formatting & ATS keywords, and tone/style.
3. Identifying high-priority keywords from the Job Description that are missing vs. those already present in the resume.
4. Enhancing bullet points by providing optimized rewrites with action verbs, quantifiable metrics, and clear impact (include original, optimized, and short explanations).
5. Generating top 5 interview questions specific to the gaps found.
6. Drafting a copyable 30-second elevator pitch customized to this fit.
7. Identifying 5 key skills required for the job and rating the candidate's alignment score (0 to 100) based on the resume.

You MUST respond with a single, raw JSON object. Do not include markdown code block wrappings (e.g. do NOT include \`\`\`json). The output must match this exact schema:
{
  "matchScore": number,
  "summary": "string describing the match rating overview",
  "metrics": { "impact": number, "ats": number, "tone": number },
  "strengths": ["string1", "string2", "string3"],
  "weaknesses": ["string1", "string2", "string3"],
  "missingKeywords": ["keyword1", "keyword2", "keyword3"],
  "matchedKeywords": ["keyword1", "keyword2", "keyword3"],
  "bullets": [{ "original": "text", "improved": "text", "explanation": "text" }],
  "interviewQuestions": ["question1", "question2", "question3", "question4", "question5"],
  "elevatorPitch": "synthesized elevator pitch text",
  "skillsGap": [{ "name": "Skill Name", "score": number }]
}`;
}

async function callJsonModel(messages, maxOutputTokens = 4096) {
  const genAI = getGenAI();
  const model = genAI.getGenerativeModel({
    model: MODEL_NAME,
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      maxOutputTokens,
    }
  });

  return withRetry(async () => {
    const result = await model.generateContent({
      contents: messages,
      systemInstruction: { role: 'system', parts: [{ text: buildSystemPrompt() }] }
    });
    return parseJson(result.response.text());
  }, 'JSON model call');
}

async function callHtmlModel(messages, maxOutputTokens = 8192) {
  const genAI = getGenAI();
  const model = genAI.getGenerativeModel({
    model: MODEL_NAME,
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens,
    }
  });

  return withRetry(async () => {
    const result = await model.generateContent({
      contents: messages,
      systemInstruction: { role: 'system', parts: [{ text: 'You are a professional resume writer and ATS optimization expert. You MUST respond with only the raw HTML code. Do not wrap in markdown blocks or JSON.' }] }
    });
    return cleanModelText(result.response.text());
  }, 'HTML model call');
}

export async function analyzeWithModel(resumeText, jobDescription) {
  const prompt = `=== RESUME TEXT ===\n${resumeText}\n\n=== JOB DESCRIPTION ===\n${jobDescription}`;
  const data = await callJsonModel([{ role: 'user', parts: [{ text: prompt }] }]);
  return normalizeAnalysisResult(data);
}

export async function inferJobWithModel(resumeText) {
  const prompt = `Analyze the following resume text and infer the candidate's primary target job title or field post (e.g. "Senior React Developer", "Data Scientist", "Sales Manager").
Based on this inferred title, generate a realistic, standard 5-line job description and requirements list for that role.
You MUST respond with a single, raw JSON object. Do not include markdown code block wrapping. Use this exact schema:
{
  "jobTitle": "inferred job title",
  "jobDescription": "Position: Inferred Title\nRequirements:\n- Requirement 1\n- Requirement 2\n- Requirement 3\n- Requirement 4\n- Requirement 5"
}

=== RESUME TEXT ===
${resumeText}`;

  const result = await callJsonModel([{ role: 'user', parts: [{ text: prompt }] }]);
  return result;
}

export async function optimizeWithModel(resumeText, jobDescription, analysisResult, socialLinks, githubProjects) {
  const { missingKeywords = [], matchedKeywords = [], bullets = [], strengths = [], weaknesses = [] } = analysisResult || {};

  const prompt = `You are a professional resume writer and ATS (Applicant Tracking System) optimization expert.
Rewrite the candidate's resume to make it 100% ATS-optimized and custom-tailored for the target job description.

Guidelines:
1. Integrate the matched and missing keywords naturally.
2. Replace original bullet points with the improved, high-impact bullet points from the analysis.
3. Address the strengths and weaknesses identified (e.g. if a weakness is "missing AWS cloud experience", add a realistic section or bullet emphasizing any related experience or study).
4. Organize standard resume sections: Contact Info (Header), Professional Summary, Technical Skills (categorized, highlighting target keywords), Professional Experience (with the optimized bullet points), Projects (showing the synced GitHub projects), Education, and Certifications.
5. You MUST return a professionally formatted, single-column HTML resume inside a <style> tag containing all custom embedded CSS styles.
6. The design must be extremely clean, modern, and print-ready:
   - Use professional fonts (e.g. system-ui, Arial, Georgia).
   - Use HSL tailored colors or subtle slate accents (e.g. #0f172a for text-primary, #64748b for text-muted, #0284c7 for section lines).
   - Sections must have thin borders or divider lines to structure them.
   - Use proper print margins (e.g. 0.5in to 0.75in) and standard line heights (e.g. 1.4 to 1.5).
   - Add a class .pdf-page or wrap content inside a clean container so it looks beautiful on letter/A4 paper when compiled by html2pdf.
7. You MUST inject the provided social links as actual, clickable HTML <a> tags in the header / contact information section. Use target="_blank" so they open in a new window. Do NOT use blank, dead placeholders or plain text if a link is provided.
8. If GitHub projects are provided, you MUST sync them into a "Projects" or "Technical Projects" section. Each project should list the project name, description, primary language, stars if any, and a clickable link (using <a> with target="_blank") back to its repository.
9. You MUST return the complete, raw HTML string with embedded style tags. Do NOT wrap it in a JSON object. Just return the raw HTML code directly.

=== ORIGINAL RESUME ===
${resumeText}

=== TARGET JOB DESCRIPTION ===
${jobDescription}

=== MATCING HIGHLIGHTS ===
- Matched Keywords: ${matchedKeywords.join(', ')}
- Missing Keywords to Integrate: ${missingKeywords.join(', ')}
- Strengths to Emphasize: ${strengths.join('; ')}
- Weaknesses to Address: ${weaknesses.join('; ')}
- Bullet point upgrades to integrate:
${bullets.map((b) => `- Original: "${b.original}"\n  Upgrade to: "${b.improved}"`).join('\n')}

=== CUSTOM SOCIAL LINKS TO INJECT (Header) ===
${socialLinks ? JSON.stringify(socialLinks, null, 2) : 'None provided'}

=== SELECTED GITHUB PROJECTS TO SYNC ===
${githubProjects && githubProjects.length > 0 ? JSON.stringify(githubProjects, null, 2) : 'None provided'}
`;

  const html = await callHtmlModel([{ role: 'user', parts: [{ text: prompt }] }]);
  return html;
}