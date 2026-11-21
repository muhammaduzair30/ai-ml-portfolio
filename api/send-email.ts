import { z } from 'zod';

export const config = {
  runtime: 'edge',
};

const EmailPayloadSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name too long'),
  email: z.string().trim().email('Invalid email address').max(120, 'Email too long'),
  subject: z.string().trim().min(1, 'Subject is required').max(150, 'Subject too long'),
  message: z.string().trim().min(1, 'Message is required').max(2000, 'Message too long'),
  turnstileToken: z.string().optional(),
  _hp: z.string().optional(), // Honeypot field must remain empty
});

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Recipient email MUST come strictly from server environment, never client input
  const contactEmail = process.env.CONTACT_EMAIL;
  if (!contactEmail) {
    return new Response(
      JSON.stringify({
        error: 'CONTACT_EMAIL is not configured in server environment. Please set CONTACT_EMAIL in Vercel settings.',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const clientIp = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'anonymous';

  // Shared Rate Limiting via Upstash Redis
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (upstashUrl && upstashToken) {
    try {
      const { Ratelimit } = await import('@upstash/ratelimit');
      const { Redis } = await import('@upstash/redis');
      const redis = new Redis({ url: upstashUrl, token: upstashToken });
      const ratelimit = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(3, '600 s'), // Max 3 emails per 10 minutes per IP
        analytics: true,
      });
      const { success } = await ratelimit.limit(`email_${clientIp}`);
      if (!success) {
        return new Response(
          JSON.stringify({
            error: 'Email rate limit exceeded. Please wait a few minutes before sending another message.',
          }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        );
      }
    } catch (rlErr) {
      console.warn('Upstash email ratelimit check error:', rlErr);
    }
  }

  // Parse payload
  let rawBody: any;
  try {
    rawBody = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Malformed JSON payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const parseResult = EmailPayloadSchema.safeParse(rawBody);
  if (!parseResult.success) {
    return new Response(
      JSON.stringify({ error: 'Validation failed', details: parseResult.error.flatten() }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const { name, email, subject, message, turnstileToken, _hp } = parseResult.data;

  // Honeypot check
  if (_hp && _hp.trim().length > 0) {
    // Silently reject bot submission
    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Cloudflare Turnstile Verification
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (turnstileSecret) {
    if (!turnstileToken) {
      return new Response(
        JSON.stringify({ error: 'Cloudflare Turnstile verification token missing' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    try {
      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret: turnstileSecret,
          response: turnstileToken,
          remoteip: clientIp,
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyData.success) {
        return new Response(
          JSON.stringify({ error: 'Cloudflare Turnstile bot verification failed' }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }
    } catch (err: any) {
      console.error('Turnstile verification error:', err);
      return new Response(
        JSON.stringify({ error: 'Turnstile verification service unreachable' }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }
  }

  // Dispatch Email strictly to contactEmail
  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey) {
    try {
      const resendResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Uzair Portfolio <onboarding@resend.dev>',
          to: [contactEmail],
          reply_to: email,
          subject: `[Portfolio Inquiry] ${subject}`,
          text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
        }),
      });

      if (resendResponse.ok) {
        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    } catch (resendErr) {
      console.error('Resend dispatch error:', resendErr);
    }
  }

  // Fallback server-side relay using FormSubmit to contactEmail
  try {
    const formSubmitRes = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(contactEmail)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _subject: `[Uzair Portfolio In-Chat Inquiry] ${subject}`,
        Name: name,
        Email: email,
        Message: message,
        _template: 'table',
      }),
    });

    if (formSubmitRes.ok) {
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  } catch (relayErr) {
    console.error('Relay dispatch error:', relayErr);
  }

  return new Response(
    JSON.stringify({ error: 'Failed to dispatch email. Please reach out directly on LinkedIn.' }),
    { status: 500, headers: { 'Content-Type': 'application/json' } }
  );
}
