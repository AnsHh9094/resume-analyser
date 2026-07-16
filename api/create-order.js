import { checkRateLimit } from './_shared.js';

// Creates a Razorpay order. Uses the REST API directly (Basic auth) so no SDK
// dependency is needed in the serverless bundle. Env-gated: if keys are not
// configured, responds 503 and the frontend degrades gracefully.
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const limit = checkRateLimit(req);
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSec));
    return res.status(429).json({ error: `Too many requests. Please wait ${limit.retryAfterSec}s and try again.` });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return res.status(503).json({ error: 'Payments are not available right now.' });
  }

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${auth}`,
      },
      body: JSON.stringify({
        amount: 7000, // smallest currency unit (paise) -> INR 70
        currency: 'INR',
        receipt: `receipt_order_${Date.now()}`,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('[api/create-order] Razorpay error:', response.status, detail);
      return res.status(502).json({ error: 'Failed to create payment order. Please try again.' });
    }

    const order = await response.json();
    // Return only what the checkout needs, plus the public key id so the
    // frontend never hardcodes it.
    return res.status(200).json({
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
    });
  } catch (error) {
    console.error('[api/create-order] failed:', error?.message || error);
    return res.status(502).json({ error: 'Failed to create payment order. Please try again.' });
  }
}
