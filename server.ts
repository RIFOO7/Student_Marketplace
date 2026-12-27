import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import nodemailer from 'nodemailer';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral in-memory signing secret fallback so no secret is ever hardcoded.
// In production, set OTP_SECRET in environment secrets for restart-stable tokens.
const OTP_SECRET = process.env.OTP_SECRET || crypto.randomBytes(32).toString('hex');

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_MAX_SENDS = 12;

interface OtpRecord {
  salt: string;
  hash: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

interface IpRateEntry {
  count: number;
  resetAt: number;
}

const otpStore = new Map<string, OtpRecord>();
const ipRateStore = new Map<string, IpRateEntry>();
const moderateRateStore = new Map<string, IpRateEntry>();

function getGeminiClient(): GoogleGenAI | null {
  const key = cleanEnv(process.env.GEMINI_API_KEY);
  if (!key) return null;
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function checkModerateRateLimit(ip: string): boolean {
  const now = Date.now();
  const existing = moderateRateStore.get(ip);
  if (!existing || existing.resetAt <= now) {
    moderateRateStore.set(ip, { count: 1, resetAt: now + IP_WINDOW_MS });
    return true;
  }
  if (existing.count >= 40) return false;
  existing.count += 1;
  return true;
}

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, rec] of otpStore.entries()) {
    if (rec.expiresAt <= now) otpStore.delete(key);
  }
  for (const [ip, entry] of ipRateStore.entries()) {
    if (entry.resetAt <= now) ipRateStore.delete(ip);
  }
  for (const [ip, entry] of moderateRateStore.entries()) {
    if (entry.resetAt <= now) moderateRateStore.delete(ip);
  }
}, 60 * 1000);
cleanupTimer.unref();

const UNIVERSITY_EMAIL_REGEX = /@([a-z0-9-]+\.)*(edu|ac)(\.[a-z]{2,})?$/i;

function isUniversityEmail(email: string): boolean {
  return UNIVERSITY_EMAIL_REGEX.test(email.trim().toLowerCase());
}

function hashOtp(salt: string, code: string): string {
  return crypto.createHash('sha256').update(`${salt}:${code}`).digest('hex');
}

function safeEqualHex(aHex: string, bHex: string): boolean {
  if (aHex.length !== bHex.length) return false;
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signSessionToken(email: string): string {
  const now = Date.now();
  const payload = Buffer.from(
    JSON.stringify({ email, iat: now, exp: now + SESSION_TTL_MS }),
    'utf8',
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', OTP_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): { email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto.createHmac('sha256', OTP_SECRET).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      email?: unknown;
      exp?: unknown;
    };
    if (typeof parsed.email !== 'string' || typeof parsed.exp !== 'number') return null;
    if (parsed.exp <= Date.now()) return null;
    return { email: parsed.email };
  } catch {
    return null;
  }
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function checkIpRateLimit(ip: string): boolean {
  const now = Date.now();
  const existing = ipRateStore.get(ip);
  if (!existing || existing.resetAt <= now) {
    ipRateStore.set(ip, { count: 1, resetAt: now + IP_WINDOW_MS });
    return true;
  }
  if (existing.count >= IP_MAX_SENDS) return false;
  existing.count += 1;
  return true;
}

function cleanEnv(value: string | undefined): string {
  const trimmed = (value || '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function extractEmailAddress(value: string): string {
  const angleMatch = value.match(/<([^<>]+)>/);
  const candidate = (angleMatch ? angleMatch[1] : value).trim();
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(candidate) ? candidate : '';
}

function getSmtpConfig() {
  const host = cleanEnv(process.env.SMTP_HOST) || 'smtp.gmail.com';
  const portRaw = Number(cleanEnv(process.env.SMTP_PORT) || 465);
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 465;
  const rawUser = cleanEnv(process.env.SMTP_USER);
  // Gmail App Passwords are often copied with spaces (e.g. "abcd efgh ijkl mnop").
  const pass = cleanEnv(process.env.SMTP_PASS).replace(/\s+/g, '');
  const rawFrom = cleanEnv(process.env.SMTP_FROM);

  if (!rawUser || !pass) {
    return { kind: 'missing' as const };
  }

  const userEmail = extractEmailAddress(rawUser);
  const parsedFrom = extractEmailAddress(rawFrom);
  const isGmail = host.toLowerCase().includes('gmail.com');

  if (isGmail && !userEmail) {
    return {
      kind: 'invalid_user' as const,
      error:
        'SMTP_USER must be your full Gmail address (for example, yourname@gmail.com) — not a name, password, or placeholder.',
    };
  }

  const fromAddress = isGmail ? userEmail : (parsedFrom || userEmail);
  if (!fromAddress) {
    return {
      kind: 'invalid_from' as const,
      error:
        'Set SMTP_FROM to a valid sender email address (for example, yourname@gmail.com).',
    };
  }

  return {
    kind: 'ok' as const,
    host,
    port,
    user: isGmail ? userEmail : rawUser,
    from: fromAddress,
    transporter: nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user: isGmail ? userEmail : rawUser, pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,
    }),
  };
}

function formatSmtpError(err: unknown, host: string, port: number): string {
  const smtpErr = err as { code?: string; responseCode?: number } | null;
  const code = typeof smtpErr?.code === 'string' ? smtpErr.code : '';
  const responseCode = typeof smtpErr?.responseCode === 'number' ? smtpErr.responseCode : 0;

  if (code === 'EAUTH' || responseCode === 535 || responseCode === 534 || responseCode === 530) {
    return 'Gmail rejected the SMTP login. Set SMTP_USER to your Gmail address and SMTP_PASS to a 16-character Gmail App Password (with 2-Step Verification enabled), not your regular password.';
  }
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
    return `Could not resolve SMTP host (${host}). For Gmail, use SMTP_HOST=smtp.gmail.com.`;
  }
  if (
    code === 'ETIMEDOUT' ||
    code === 'ECONNECTION' ||
    code === 'ECONNREFUSED' ||
    code === 'ENETUNREACH' ||
    code === 'EHOSTUNREACH'
  ) {
    return `Could not connect to ${host}:${port}. Try SMTP_PORT=587 or use Continue with Google.`;
  }
  if (code === 'ESOCKET' || code === 'ETLS' || code === 'ERR_SSL_WRONG_VERSION_NUMBER') {
    return `TLS handshake failed for ${host}:${port}. Use port 465 (SSL) or port 587 (STARTTLS).`;
  }
  if (code === 'EENVELOPE') {
    const codeTag = responseCode ? `SMTP ${responseCode}` : 'EENVELOPE';
    return `The mail server rejected the sender or recipient address (${codeTag}). Ensure SMTP_USER and SMTP_FROM are plain valid email addresses (matching your Gmail account), and verify the recipient email.`;
  }
  const suffix = code || (responseCode ? `SMTP ${responseCode}` : 'unknown');
  return `Could not send verification email (${suffix}). Check your SMTP settings or use Continue with Google.`;
}

const sendSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
});

const verifySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit numeric code.'),
});

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const moderateSchema = z.object({
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
    dataBase64: z.string().min(16).max(1_500_000).regex(/^[A-Za-z0-9+/=]+$/),
  });

  // Route-scoped higher limit solely for image moderation payloads
  app.post(
    '/api/moderate-image',
    express.json({ limit: '2mb' }),
    async (req: Request, res: Response) => {
      const ip = getClientIp(req);
      if (!checkModerateRateLimit(ip)) {
        res.status(429).json({
          error: 'Too many image checks. Please wait a few minutes and try again.',
        });
        return;
      }

      const parsed = moderateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid image payload.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Image safety scanning is unavailable right now because the Gemini API key is not configured.',
        });
        return;
      }

      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          store: false,
          generation_config: { thinking_level: 'minimal' },
          system_instruction:
            'You are a strict chat image safety moderator for a student and local services marketplace. ' +
            'Inspect the image carefully and decide whether it is safe to send in private chat. ' +
            'Set allowed=false if the image contains ANY of the following: ' +
            '(1) nudity_or_explicit: nudity, partial/full intimate body exposure, lingerie/underwear focus, or sexually explicit/suggestive content; ' +
            '(2) personal_sensitive_info: personal identity documents (NID card, passport, driver license, student ID with personal numbers), bank/debit/credit cards, OTP codes, passwords, private medical records, or sensitive personal financial info; ' +
            '(3) violence_or_harm: graphic violence, blood, gore, self-harm, abuse, or weapons used threateningly; ' +
            '(4) harassment_or_hate: hate speech, slurs, harassment, or threatening screenshots. ' +
            'Otherwise set allowed=true, category="safe", and reason="Safe to share." ' +
            'When uncertain about explicit content or private ID cards, prefer allowed=false to protect users.',
          input: [
            {
              type: 'image',
              mime_type: parsed.data.mimeType,
              data: parsed.data.dataBase64,
            },
            {
              type: 'text',
              text: 'Analyze this image for chat safety and return JSON matching the schema.',
            },
          ],
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                allowed: { type: 'boolean' },
                category: {
                  type: 'string',
                  enum: [
                    'safe',
                    'nudity_or_explicit',
                    'personal_sensitive_info',
                    'violence_or_harm',
                    'harassment_or_hate',
                  ],
                },
                reason: { type: 'string' },
              },
              required: ['allowed', 'category', 'reason'],
            },
          },
        });

        const raw = (interaction.output_text || '').trim();
        const result = JSON.parse(raw) as {
          allowed?: unknown;
          category?: unknown;
          reason?: unknown;
        };

        if (typeof result.allowed !== 'boolean' || typeof result.category !== 'string') {
          res.status(502).json({
            error: 'Could not verify image safety right now. Image was not sent.',
          });
          return;
        }

        res.json({
          allowed: result.allowed,
          category: result.category,
          reason:
            typeof result.reason === 'string' && result.reason.trim()
              ? result.reason.trim().slice(0, 220)
              : result.allowed
                ? 'Safe to share.'
                : 'Blocked by safety filter.',
        });
      } catch (err) {
        console.error('Image moderation failed:', err instanceof Error ? err.message : 'unknown');
        res.status(502).json({
          error: 'Could not verify image safety right now. Image was not sent.',
        });
      }
    },
  );

  app.use(express.json({ limit: '16kb' }));

  app.post('/api/otp/send', async (req: Request, res: Response) => {
    const parsed = sendSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const ip = getClientIp(req);
    if (!checkIpRateLimit(ip)) {
      res.status(429).json({ error: 'Too many OTP requests. Please try again in a few minutes.' });
      return;
    }

    const email = parsed.data.email;
    const now = Date.now();
    const existing = otpStore.get(email);
    if (existing && now - existing.lastSentAt < RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      res.status(429).json({ error: `Please wait ${waitSec}s before requesting another code.` });
      return;
    }

    const smtp = getSmtpConfig();
    if (smtp.kind === 'missing') {
      res.status(503).json({
        error:
          'Email OTP delivery is not configured yet. Add SMTP_USER and SMTP_PASS (Gmail App Password) in Secrets, or use Continue with Google.',
      });
      return;
    }
    if (smtp.kind !== 'ok') {
      res.status(502).json({ error: smtp.error });
      return;
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashOtp(salt, code);

    try {
      await smtp.transporter.sendMail({
        from: { name: 'NIRVOR', address: smtp.from },
        envelope: { from: smtp.from, to: email },
        to: email,
        subject: 'Your NIRVOR verification code',
        text: `Your NIRVOR sign-in code is ${code}. It expires in 5 minutes. If you did not request this, ignore this email.`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8e5;border-radius:12px;color:#1f2937;">
            <div style="font-weight:700;font-size:18px;letter-spacing:0.08em;color:#064e3b;margin-bottom:12px;">NIRVOR</div>
            <p style="margin:0 0 16px;font-size:14px;color:#475569;">Use this 6-digit code to finish signing in. It expires in <strong>5 minutes</strong>.</p>
            <div style="font-size:32px;font-weight:700;letter-spacing:0.25em;color:#087f5b;background:#ecfdf5;padding:14px 18px;border-radius:10px;text-align:center;margin:0 0 16px;">${code}</div>
            <p style="margin:0;font-size:12px;color:#64748b;">Never share this code with anyone. If you did not request it, you can safely ignore this email.</p>
          </div>
        `,
      });

      otpStore.set(email, {
        salt,
        hash,
        expiresAt: now + OTP_TTL_MS,
        attempts: 0,
        lastSentAt: now,
      });

      res.json({
        sent: true,
        expiresInSec: Math.floor(OTP_TTL_MS / 1000),
        resendAfterSec: Math.floor(RESEND_COOLDOWN_MS / 1000),
        isUniversityEmail: isUniversityEmail(email),
      });
    } catch (err) {
      const smtpErr = err as { code?: string; responseCode?: number } | null;
      console.error('OTP email send failed:', {
        code: smtpErr?.code || 'unknown',
        responseCode: smtpErr?.responseCode || 0,
        host: smtp.host,
        port: smtp.port,
      });
      res.status(502).json({
        error: formatSmtpError(err, smtp.host, smtp.port),
      });
    }
  });

  app.post('/api/otp/verify', (req: Request, res: Response) => {
    const parsed = verifySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a valid email and 6-digit code.' });
      return;
    }

    const { email, code } = parsed.data;
    const record = otpStore.get(email);
    const now = Date.now();

    if (!record || record.expiresAt <= now) {
      otpStore.delete(email);
      res.status(400).json({ error: 'Code expired or not found. Please request a new OTP.' });
      return;
    }

    if (record.attempts >= MAX_VERIFY_ATTEMPTS) {
      otpStore.delete(email);
      res.status(429).json({ error: 'Too many invalid attempts. Please request a new code.' });
      return;
    }

    const computed = hashOtp(record.salt, code);
    if (!safeEqualHex(record.hash, computed)) {
      record.attempts += 1;
      const attemptsLeft = MAX_VERIFY_ATTEMPTS - record.attempts;
      if (attemptsLeft <= 0) {
        otpStore.delete(email);
        res.status(429).json({ error: 'Too many invalid attempts. Please request a new code.' });
        return;
      }
      res.status(400).json({
        error: `Invalid code. ${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} remaining.`,
      });
      return;
    }

    // Single-use OTP: remove immediately after successful verification.
    otpStore.delete(email);
    const token = signSessionToken(email);

    res.json({
      verified: true,
      email,
      isUniversityEmail: isUniversityEmail(email),
      token,
    });
  });

  app.get('/api/otp/me', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const session = token ? verifySessionToken(token) : null;
    if (!session) {
      res.status(401).json({ error: 'Invalid or expired session.' });
      return;
    }
    res.json({
      email: session.email,
      isUniversityEmail: isUniversityEmail(session.email),
    });
  });

  app.post('/api/otp/logout', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    // Vite 8 still emits transport.connect() inside /@vite/client even with hmr: false & ws: false,
    // which causes WebSocket errors behind the preview proxy. Keep all CSS/style helpers intact while
    // skipping the HMR WebSocket handshake.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in preview */',
          )
          .replace(
            'setupForwardConsoleHandler(transport, forwardConsole);',
            '/* Console forwarding disabled without HMR WebSocket */',
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
        return;
      }
      next();
    });
  }

  app.use((_err: unknown, _req: Request, res: Response, _next: express.NextFunction) => {
    res.status(400).json({ error: 'Invalid request payload.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NIRVOR server listening on http://0.0.0.0:${PORT}`);
  });
}

void createApp();
