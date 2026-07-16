import {
  analyzeWithModel,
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
    const { resumeText, jobDescription } = req.body || {};

    if (!resumeText || !jobDescription) {
      return res.status(400).json({ error: 'Resume text and job description are required.' });
    }

    const result = await analyzeWithModel(
      sanitizeText(resumeText, MAX_RESUME_CHARS),
      sanitizeText(jobDescription, MAX_JD_CHARS)
    );
    return res.status(200).json(result);
  } catch (error) {
    console.error('[api/analyze] failed:', error?.message || error);
    const friendly = toFriendlyError(error, 'Analysis failed. Please try again in a moment.');
    return res.status(friendly.status).json({ error: friendly.message });
  }
}
