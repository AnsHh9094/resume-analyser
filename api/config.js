import { getApiKey } from './_shared.js';

export default function handler(req, res) {
  res.status(200).json({
    hasApiKey: !!getApiKey(),
    provider: getApiKey() ? 'gemini' : null,
  });
}