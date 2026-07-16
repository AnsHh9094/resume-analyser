import {
  optimizeWithModel,
  checkRateLimit,
  sanitizeText,
  toFriendlyError,
  MAX_RESUME_CHARS,
  MAX_JD_CHARS,
} from './_shared.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const limit = checkRateLimit(req);
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSec));
    return res.status(429).json({ error: `Too many requests. Please wait ${limit.retryAfterSec}s and try again.` });
  }

  try {
    const { resumeText, jobDescription, analysisResult, socialLinks, githubProjects } = req.body || {};

    if (!resumeText || !jobDescription || !analysisResult) {
      return res.status(400).json({ error: 'Resume text, job description, and analysis results are required.' });
    }

    const optimizedHtml = await optimizeWithModel(
      sanitizeText(resumeText, MAX_RESUME_CHARS),
      sanitizeText(jobDescription, MAX_JD_CHARS),
      analysisResult,
      socialLinks,
      githubProjects
    );
    return res.status(200).json({ optimizedHtml });
  } catch (error) {
    console.error('[api/optimize-resume] failed:', error?.message || error);
    const friendly = toFriendlyError(error, 'Failed to optimize resume. Please try again.');
    return res.status(friendly.status).json({ error: friendly.message });
  }
}
