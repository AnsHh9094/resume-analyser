import {
  inferJobWithModel,
  checkRateLimit,
  sanitizeText,
  toFriendlyError,
  MAX_RESUME_CHARS,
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
    const { resumeText } = req.body || {};

    if (!resumeText) {
      return res.status(400).json({ error: 'Resume text is required.' });
    }

    const result = await inferJobWithModel(sanitizeText(resumeText, MAX_RESUME_CHARS));
    return res.status(200).json(result);
  } catch (error) {
    console.error('[api/infer-job] failed:', error?.message || error);
    const friendly = toFriendlyError(error, 'Failed to auto-generate job target. Please try again.');
    return res.status(friendly.status).json({ error: friendly.message });
  }
}
