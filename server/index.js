import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool, testConnection } from './db.js';
import { sendShopkeeperOtpEmail } from './mailer.js';
import { WALLET_CARD_THEMES } from '../src/utils/constants.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 5000);

const AUTH_SECRET =
  process.env.AUTH_SECRET ||
  crypto
    .createHash('sha256')
    .update(
      `${process.env.DB_HOST || '127.0.0.1'}|${process.env.DB_NAME || 'oncemore_db'}|oncemore-auth-v1`
    )
    .digest('hex');

const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
  : null;

app.use(
  cors({
    origin: corsOrigins && corsOrigins.length > 0 ? corsOrigins : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));

// ============================================================================
// REAL-TIME SERVER-SENT EVENTS (SSE) STREAM
// ============================================================================
const sseClients = new Set();

function broadcastEvent(payload) {
  const data = `data: ${JSON.stringify({ ...payload, ts: Date.now() })}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(data);
    } catch {
      sseClients.delete(client);
    }
  }
}

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ type: 'connected', ts: Date.now() })}\n\n`);
  sseClients.add(res);

  const keepalive = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
    } catch {
      clearInterval(keepalive);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepalive);
    sseClients.delete(res);
  });
});

// Auto-broadcast generic data updates for other successful DB mutations
app.use((req, res, next) => {
  if (
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
    !req.path.startsWith('/api/auth/') &&
    !req.path.startsWith('/api/stamp-requests') &&
    !req.path.startsWith('/api/reward-requests') &&
    req.path !== '/api/stamps/manual'
  ) {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        broadcastEvent({ type: 'data_updated', path: req.path });
      }
    });
  }
  next();
});

function normalizeDigits(m = '') {
  const d = m.replace(/\D/g, '');
  return d.length > 10 ? d.slice(-10) : d;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function todayDateStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function nowDateTimeStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(
    d.getHours()
  )}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

function toIsoTs(mysqlDt) {
  if (!mysqlDt) return null;
  const s = String(mysqlDt).trim();
  const d = new Date(s.includes('T') ? s : s.replace(' ', 'T'));
  return Number.isNaN(d.getTime()) ? s.replace(' ', 'T') : d.toISOString();
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
}

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(plain, storedHash) {
  if (!storedHash || !plain) return false;
  const raw = String(storedHash);
  if (raw.startsWith('scrypt:')) {
    const parts = raw.split(':');
    if (parts.length !== 3) return false;
    const [, salt, hexDigest] = parts;
    const derived = crypto.scryptSync(String(plain), salt, 64);
    const expected = Buffer.from(hexDigest, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  return raw === String(plain);
}

function signAuthToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({
      ...payload,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(`${header}.${body}`)
    .digest();
  const providedSig = Buffer.from(sig, 'base64url');
  if (expectedSig.length !== providedSig.length) return null;
  if (!crypto.timingSafeEqual(expectedSig, providedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

app.use((req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const queryToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  req.auth = verifyAuthToken(bearer || queryToken);
  next();
});

function requireAuth(req, res, next) {
  if (!req.auth) {
    return res.status(401).json({ ok: false, error: 'Authentication required. Please sign in.' });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.auth) {
    return res.status(401).json({ ok: false, error: 'Authentication required. Please sign in.' });
  }
  if (req.auth.role !== 'admin') {
    return res.status(403).json({ ok: false, error: 'Super Admin access required.' });
  }
  next();
}

function canAccessShop(req, shopCode) {
  if (!req.auth) return false;
  if (req.auth.role === 'admin') return true;
  return req.auth.role === 'shopkeeper' && req.auth.shopCode === shopCode;
}

let passwordsMigrated = false;
async function ensureHashedPasswords() {
  if (passwordsMigrated) return;
  const [admins] = await pool.query('SELECT id, password_hash FROM admins');
  for (const a of admins) {
    if (a.password_hash && !String(a.password_hash).startsWith('scrypt:')) {
      await pool.query('UPDATE admins SET password_hash = ? WHERE id = ?', [
        hashPassword(a.password_hash),
        a.id,
      ]);
    }
  }
  const [owners] = await pool.query('SELECT id, password_hash FROM shop_owners');
  for (const o of owners) {
    if (o.password_hash && !String(o.password_hash).startsWith('scrypt:')) {
      await pool.query('UPDATE shop_owners SET password_hash = ? WHERE id = ?', [
        hashPassword(o.password_hash),
        o.id,
      ]);
    }
  }
  passwordsMigrated = true;
}

function generateSecureQrToken() {
  return crypto.randomBytes(16).toString('hex');
}

async function ensureSecureShopQrTokens() {
  const [rows] = await pool.query(
    `SELECT s.id AS shop_id, qr.id AS qr_id, qr.qr_token
     FROM shops s
     LEFT JOIN shop_qr_codes qr ON qr.shop_id = s.id
     WHERE qr.id IS NULL OR qr.qr_token LIKE 'QR-%' OR CHAR_LENGTH(qr.qr_token) < 16`
  );
  for (const row of rows) {
    const token = generateSecureQrToken();
    const joinPath = `/join/${token}`;
    if (row.qr_id) {
      await pool.query(
        'UPDATE shop_qr_codes SET qr_token = ?, join_path = ? WHERE id = ?',
        [token, joinPath, row.qr_id]
      );
    } else {
      await pool.query(
        'INSERT INTO shop_qr_codes (shop_id, qr_token, join_path) VALUES (?, ?, ?)',
        [row.shop_id, token, joinPath]
      );
    }
  }
}

let cooldownColumnChecked = false;
async function ensureProgramCooldownColumn() {
  if (cooldownColumnChecked) return;
  const dbName = process.env.DB_NAME || 'oncemore_db';
  const [[col]] = await pool.query(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'loyalty_programs' AND COLUMN_NAME = 'stamp_cooldown_hours'
     LIMIT 1`,
    [dbName]
  );
  if (!col) {
    await pool.query(
      `ALTER TABLE loyalty_programs
       ADD COLUMN stamp_cooldown_hours INT UNSIGNED NOT NULL DEFAULT 12 AFTER earning_rules`
    );
  }
  cooldownColumnChecked = true;
}

function parseMysqlLocalDateTimeMs(dt) {
  if (!dt) return 0;
  const d = new Date(String(dt).replace(' ', 'T'));
  const ms = d.getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

function formatDurationShort(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

async function nextCode(conn, table, codeCol, prefix, startNum) {
  const [rows] = await conn.query(`SELECT \`${codeCol}\` AS code FROM \`${table}\``);
  let maxNum = startNum - 1;
  for (const row of rows) {
    const num = Number(String(row.code || '').split('-').pop());
    if (!Number.isNaN(num) && num > maxNum) maxNum = num;
  }
  return `${prefix}-${maxNum + 1}`;
}

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await testConnection();
    res.json({ ok: true, database: process.env.DB_NAME || 'oncemore_db' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ============================================================================
// AUTHENTICATION APIs (Admin Password + Shopkeeper Email OTP)
// ============================================================================

app.post('/api/auth/admin/login', async (req, res) => {
  try {
    await ensureHashedPasswords();
    const { email = '', password = '' } = req.body;
    const [[admin]] = await pool.query(
      'SELECT id, name, email, phone, role, password_hash, is_active FROM admins WHERE LOWER(email) = LOWER(?) LIMIT 1',
      [email.trim()]
    );
    if (!admin || !admin.is_active) {
      return res.status(401).json({ ok: false, error: 'Admin account not found or inactive.' });
    }
    if (!verifyPassword(password, admin.password_hash)) {
      return res.status(401).json({ ok: false, error: 'Invalid admin email or password.' });
    }
    if (!String(admin.password_hash).startsWith('scrypt:')) {
      await pool.query('UPDATE admins SET password_hash = ? WHERE id = ?', [
        hashPassword(password),
        admin.id,
      ]);
    }
    const token = signAuthToken({
      role: 'admin',
      adminId: admin.id,
      email: admin.email,
    });
    res.json({
      ok: true,
      role: 'admin',
      token,
      admin: {
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        role: admin.role,
      },
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Direct passwordless login disabled — shopkeepers must verify via Email OTP
app.post('/api/auth/shopkeeper/login', (_req, res) => {
  return res.status(403).json({
    ok: false,
    error: 'Email OTP verification is required to sign in as a Shop Owner.',
  });
});

app.post('/api/auth/shopkeeper/send-otp', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { ownerName = '', email = '' } = req.body;
    const cleanName = ownerName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail) {
      return res.status(400).json({
        ok: false,
        error: 'Please enter both Shopkeeper Name and Email Address.',
      });
    }

    const [[owner]] = await conn.query(
      `SELECT o.id AS owner_id, o.full_name, o.email, o.status AS owner_status,
              s.shop_code, s.name AS shop_name, s.status AS shop_status
       FROM shop_owners o
       JOIN shops s ON s.owner_id = o.id
       WHERE LOWER(o.email) = ?
       LIMIT 1`,
      [cleanEmail]
    );

    if (!owner) {
      return res.status(404).json({
        ok: false,
        error: 'No shopkeeper account found with that email address.',
      });
    }

    if (owner.full_name.trim().toLowerCase() !== cleanName.toLowerCase()) {
      return res.status(401).json({
        ok: false,
        error: 'Shopkeeper name does not match our records for this email.',
      });
    }

    if (owner.shop_status === 'Suspended' || owner.owner_status === 'Suspended') {
      return res.status(403).json({
        ok: false,
        error: 'This shop account is currently suspended. Contact Super Admin.',
      });
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const otpHash = hashOtp(otp);

    await conn.beginTransaction();
    await conn.query(
      `UPDATE shop_owner_otps SET is_used = 1 WHERE owner_id = ? AND is_used = 0`,
      [owner.owner_id]
    );
    await conn.query(
      `INSERT INTO shop_owner_otps (owner_id, email, otp_hash, expires_at)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
      [owner.owner_id, owner.email, otpHash]
    );
    await conn.commit();

    const mailInfo = await sendShopkeeperOtpEmail({
      to: owner.email,
      ownerName: owner.full_name,
      shopName: owner.shop_name,
      otp,
    });

    res.json({
      ok: true,
      message: `A 6-digit OTP has been sent to ${owner.email}.`,
      shopName: owner.shop_name,
      ownerName: owner.full_name,
      previewUrl: mailInfo.previewUrl || null,
      isTestInbox: mailInfo.isTestInbox,
      devOtp: mailInfo.isTestInbox && process.env.NODE_ENV !== 'production' ? otp : undefined,
    });
  } catch (err) {
    await conn.rollback().catch(() => {});
    res.status(500).json({ ok: false, error: `Failed to send OTP: ${err.message}` });
  } finally {
    conn.release();
  }
});

app.post('/api/auth/shopkeeper/verify-otp', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { email = '', otp = '' } = req.body;
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();

    if (!cleanEmail || !/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({ ok: false, error: 'Enter the 6-digit OTP code.' });
    }

    await conn.beginTransaction();

    const [[record]] = await conn.query(
      `SELECT otp.*, o.full_name, o.email AS owner_email, s.shop_code, s.name AS shop_name,
              (otp.expires_at < NOW()) AS is_expired
       FROM shop_owner_otps otp
       JOIN shop_owners o ON o.id = otp.owner_id
       JOIN shops s ON s.owner_id = o.id
       WHERE LOWER(otp.email) = ? AND otp.is_used = 0
       ORDER BY otp.id DESC
       LIMIT 1
       FOR UPDATE`,
      [cleanEmail]
    );

    if (!record) {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'No active OTP found. Please request a new OTP.' });
    }

    if (record.is_expired) {
      await conn.query('UPDATE shop_owner_otps SET is_used = 1 WHERE id = ?', [record.id]);
      await conn.commit();
      return res.status(400).json({ ok: false, error: 'OTP has expired. Please request a new one.' });
    }

    if (record.attempts >= 5) {
      await conn.query('UPDATE shop_owner_otps SET is_used = 1 WHERE id = ?', [record.id]);
      await conn.commit();
      return res.status(429).json({ ok: false, error: 'Too many invalid attempts. Request a new OTP.' });
    }

    if (record.otp_hash !== hashOtp(cleanOtp)) {
      await conn.query('UPDATE shop_owner_otps SET attempts = attempts + 1 WHERE id = ?', [record.id]);
      await conn.commit();
      return res.status(401).json({ ok: false, error: 'Invalid OTP code. Please check your email.' });
    }

    await conn.query('UPDATE shop_owner_otps SET is_used = 1 WHERE id = ?', [record.id]);
    await conn.commit();

    const token = signAuthToken({
      role: 'shopkeeper',
      shopCode: record.shop_code,
      ownerName: record.full_name,
      email: record.owner_email,
    });

    res.json({
      ok: true,
      role: 'shopkeeper',
      token,
      shopCode: record.shop_code,
      shopName: record.shop_name,
      ownerName: record.full_name,
      ownerEmail: record.owner_email,
    });
  } catch (err) {
    await conn.rollback().catch(() => {});
    res.status(500).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

// ============================================================================
// BOOTSTRAP DYNAMIC DATA FROM MYSQL
// ============================================================================

app.get('/api/bootstrap', async (req, res) => {
  try {
    await ensureHashedPasswords();
    await ensureProgramCooldownColumn();
    await ensureSecureShopQrTokens();
    const [admins] = await pool.query('SELECT id, name, email, phone, role FROM admins LIMIT 1');
    const [settingsRows] = await pool.query('SELECT * FROM platform_settings WHERE id = 1');
    const sRow = settingsRows[0];
    const adminRow = admins[0];

    const platformSettings = sRow
      ? {
          platformName: sRow.platform_name,
          logoStyle: sRow.logo_style,
          supportEmail: sRow.support_email,
          supportPhone: sRow.support_phone,
          supportAddress: sRow.support_address,
        }
      : null;

    if (!req.auth) {
      return res.json({
        authenticated: false,
        shops: [],
        programs: [],
        customers: [],
        memberships: [],
        stampTransactions: [],
        rewardRedemptions: [],
        stampRequests: [],
        rewardRequests: [],
        shopkeeperPrefs: {},
        adminProfile: adminRow
          ? { name: adminRow.name, role: adminRow.role }
          : null,
        platformSettings,
      });
    }

    const isShopkeeper = req.auth.role === 'shopkeeper';
    const scopedShopCode = isShopkeeper ? req.auth.shopCode : null;

    const [shopRows] = await pool.query(
      `SELECT s.*, o.full_name AS owner_name, o.mobile AS owner_mobile, o.email AS owner_email,
              sl.website_url, sl.google_review_url, sl.instagram_url, sl.facebook_url,
              sp.notify_stamp_requests, sp.notify_reward_claims, sp.notify_new_customers,
              sp.show_social_on_card, sp.require_visit_note,
              qr.qr_token
       FROM shops s
       JOIN shop_owners o ON o.id = s.owner_id
       LEFT JOIN shop_social_links sl ON sl.shop_id = s.id
       LEFT JOIN shop_preferences sp ON sp.shop_id = s.id
       LEFT JOIN shop_qr_codes qr ON qr.shop_id = s.id
       ${scopedShopCode ? 'WHERE s.shop_code = ?' : ''}
       ORDER BY s.id DESC`,
      scopedShopCode ? [scopedShopCode] : []
    );

    const [progRows] = await pool.query(
      `SELECT p.*, s.shop_code,
              d.card_title, d.theme_key, d.bg_color, d.gradient_end, d.use_gradient,
              d.primary_text_color, d.secondary_text_color, d.border_style,
              d.corner_radius, d.font_style, d.stamp_icon, d.stamp_active_color,
              d.stamp_inactive_color, d.bg_image_url
       FROM loyalty_programs p
       JOIN shops s ON s.id = p.shop_id
       LEFT JOIN wallet_card_designs d ON d.program_id = p.id
       ${scopedShopCode ? 'WHERE s.shop_code = ?' : ''}
       ORDER BY p.id DESC`,
      scopedShopCode ? [scopedShopCode] : []
    );

    const [custRows] = await pool.query(
      scopedShopCode
        ? `SELECT DISTINCT c.*
           FROM customers c
           JOIN customer_memberships m ON m.customer_id = c.id
           JOIN shops s ON s.id = m.shop_id
           WHERE s.shop_code = ?
           ORDER BY c.id DESC`
        : 'SELECT * FROM customers ORDER BY id DESC',
      scopedShopCode ? [scopedShopCode] : []
    );

    const [memRows] = await pool.query(
      `SELECT m.*, c.customer_code, s.shop_code, p.program_code
       FROM customer_memberships m
       JOIN customers c ON c.id = m.customer_id
       JOIN shops s ON s.id = m.shop_id
       JOIN loyalty_programs p ON p.id = m.program_id
       ${scopedShopCode ? 'WHERE s.shop_code = ?' : ''}
       ORDER BY m.id DESC`,
      scopedShopCode ? [scopedShopCode] : []
    );

    const [txnRows] = await pool.query(
      `SELECT t.*, m.membership_code, c.customer_code, s.shop_code, p.program_code
       FROM stamp_transactions t
       JOIN customer_memberships m ON m.id = t.membership_id
       JOIN customers c ON c.id = t.customer_id
       JOIN shops s ON s.id = t.shop_id
       JOIN loyalty_programs p ON p.id = t.program_id
       ${scopedShopCode ? 'WHERE s.shop_code = ?' : ''}
       ORDER BY t.issued_at DESC, t.id DESC`,
      scopedShopCode ? [scopedShopCode] : []
    );

    const [redRows] = await pool.query(
      `SELECT r.*, m.membership_code, c.customer_code, s.shop_code, p.program_code
       FROM reward_redemptions r
       JOIN customer_memberships m ON m.id = r.membership_id
       JOIN customers c ON c.id = r.customer_id
       JOIN shops s ON s.id = r.shop_id
       JOIN loyalty_programs p ON p.id = r.program_id
       ${scopedShopCode ? 'WHERE s.shop_code = ?' : ''}
       ORDER BY r.redeemed_at DESC, r.id DESC`,
      scopedShopCode ? [scopedShopCode] : []
    );

    const [sReqRows] = await pool.query(
      `SELECT sr.*, m.membership_code, c.customer_code, s.shop_code, p.program_code
       FROM stamp_requests sr
       JOIN customer_memberships m ON m.id = sr.membership_id
       JOIN customers c ON c.id = sr.customer_id
       JOIN shops s ON s.id = sr.shop_id
       JOIN loyalty_programs p ON p.id = sr.program_id
       ${scopedShopCode ? 'WHERE s.shop_code = ?' : ''}
       ORDER BY sr.requested_at DESC, sr.id DESC`,
      scopedShopCode ? [scopedShopCode] : []
    );

    const [rReqRows] = await pool.query(
      `SELECT rr.*, m.membership_code, c.customer_code, s.shop_code, p.program_code
       FROM reward_requests rr
       JOIN customer_memberships m ON m.id = rr.membership_id
       JOIN customers c ON c.id = rr.customer_id
       JOIN shops s ON s.id = rr.shop_id
       JOIN loyalty_programs p ON p.id = rr.program_id
       ${scopedShopCode ? 'WHERE s.shop_code = ?' : ''}
       ORDER BY rr.requested_at DESC, rr.id DESC`,
      scopedShopCode ? [scopedShopCode] : []
    );

    const shopkeeperPrefs = {};
    const shops = shopRows.map((r) => {
      shopkeeperPrefs[r.shop_code] = {
        notifyStampRequests: Boolean(r.notify_stamp_requests ?? 1),
        notifyRewardClaims: Boolean(r.notify_reward_claims ?? 1),
        notifyNewCustomers: Boolean(r.notify_new_customers ?? 1),
        showSocialOnCard: Boolean(r.show_social_on_card ?? 1),
        requireVisitNote: Boolean(r.require_visit_note ?? 0),
      };
      return {
        id: r.shop_code,
        name: r.name,
        ownerName: r.owner_name,
        ownerMobile: r.owner_mobile,
        ownerEmail: r.owner_email,
        category: r.category,
        description: r.description || '',
        address: r.address,
        city: r.city,
        openingHours: r.opening_hours || '',
        registrationDate: r.registration_date,
        status: r.status,
        subscriptionPlan: r.subscription_plan,
        logoColor: r.logo_color,
        logoUrl: r.logo_url || '',
        coverImageUrl: r.cover_image_url || '',
        websiteUrl: r.website_url || '',
        googleReviewUrl: r.google_review_url || '',
        instagramUrl: r.instagram_url || '',
        facebookUrl: r.facebook_url || '',
        qrToken: r.qr_token || '',
      };
    });

    const programs = progRows.map((p) => ({
      id: p.program_code,
      shopId: p.shop_code,
      name: p.name,
      description: p.description,
      requiredStamps: p.required_stamps,
      rewardName: p.reward_title,
      rewardTitle: p.reward_title,
      rewardDescription: p.reward_description || '',
      rewardType: p.reward_type,
      rewardValue: p.reward_value || '',
      minPurchaseAmount: Number(p.min_purchase_amount || 0),
      earningRules: p.earning_rules || '',
      stampCooldownHours:
        p.stamp_cooldown_hours !== null && p.stamp_cooldown_hours !== undefined
          ? Number(p.stamp_cooldown_hours)
          : 12,
      programImageUrl: p.program_image_url || '',
      status: p.status,
      createdAt: p.created_date,
      cardDesign: {
        cardTitle: p.card_title || `${p.name} Pass`,
        themeKey: p.theme_key || 'sunset-gradient',
        bgColor: p.bg_color || '#F75D3E',
        gradientEnd: p.gradient_end || '#FB923C',
        useGradient: Boolean(p.use_gradient),
        primaryTextColor: p.primary_text_color || '#FFFFFF',
        secondaryTextColor: p.secondary_text_color || '#FFF7ED',
        borderStyle: p.border_style || 'none',
        cornerRadius: p.corner_radius || 'rounded-2xl',
        fontStyle: p.font_style || 'modern',
        stampIcon: p.stamp_icon || 'stamp',
        stampActiveColor: p.stamp_active_color || '#111317',
        stampInactiveColor: p.stamp_inactive_color || 'rgba(255,255,255,0.24)',
        bgImageUrl: p.bg_image_url || '',
      },
    }));

    const customers = custRows.map((c) => ({
      id: c.customer_code,
      name: c.full_name,
      mobile: c.mobile,
      email: c.email || '',
      registrationDate: c.registration_date,
      status: c.status,
    }));

    const memberships = memRows.map((m) => ({
      id: m.membership_code,
      customerId: m.customer_code,
      shopId: m.shop_code,
      programId: m.program_code,
      enrollmentDate: m.enrollment_date,
      currentStamps: m.current_stamps,
      totalVisits: m.total_visits,
      lastVisitDate: m.last_visit_date,
      rewardStatus: m.reward_status,
      isActive: Boolean(m.is_active),
    }));

    const stampTransactions = txnRows.map((t) => ({
      id: t.transaction_code,
      membershipId: t.membership_code,
      customerId: t.customer_code,
      shopId: t.shop_code,
      programId: t.program_code,
      stampsIssued: t.stamps_issued,
      date: t.issued_date,
      timestamp: toIsoTs(t.issued_at),
      note: t.note || '',
      issuedBy: t.issued_by,
    }));

    const rewardRedemptions = redRows.map((r) => ({
      id: r.redemption_code,
      membershipId: r.membership_code,
      customerId: r.customer_code,
      shopId: r.shop_code,
      programId: r.program_code,
      rewardName: r.reward_name,
      rewardType: r.reward_type,
      stampsUsed: r.stamps_used,
      date: r.redeemed_date,
      timestamp: toIsoTs(r.redeemed_at),
      verifiedBy: r.verified_by,
    }));

    const stampRequests = sReqRows.map((sr) => ({
      id: sr.request_code,
      shopId: sr.shop_code,
      programId: sr.program_code,
      customerId: sr.customer_code,
      membershipId: sr.membership_code,
      stampsRequested: sr.stamps_requested,
      billAmount: Number(sr.bill_amount || 0),
      note: sr.note || '',
      requestedAt: toIsoTs(sr.requested_at),
      status: sr.status,
      processedAt: toIsoTs(sr.processed_at),
    }));

    const rewardRequests = rReqRows.map((rr) => ({
      id: rr.request_code,
      shopId: rr.shop_code,
      programId: rr.program_code,
      customerId: rr.customer_code,
      membershipId: rr.membership_code,
      rewardTitle: rr.reward_title,
      requestedAt: toIsoTs(rr.requested_at),
      status: rr.status,
      processedAt: toIsoTs(rr.processed_at),
    }));

    res.json({
      authenticated: true,
      role: req.auth.role,
      shops,
      programs,
      customers,
      memberships,
      stampTransactions,
      rewardRedemptions,
      stampRequests,
      rewardRequests,
      shopkeeperPrefs,
      adminProfile:
        req.auth.role === 'admin' && adminRow
          ? {
              name: adminRow.name,
              email: adminRow.email,
              phone: adminRow.phone,
              role: adminRow.role,
            }
          : adminRow
          ? { name: adminRow.name, role: adminRow.role }
          : null,
      platformSettings,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// PUBLIC CUSTOMER QR CHECK-IN API (Scoped strictly to 1 QR token & 1 customer)
// ============================================================================

app.get('/api/public/join/:qrToken', async (req, res) => {
  try {
    await ensureProgramCooldownColumn();
    await ensureSecureShopQrTokens();
    const { qrToken } = req.params;
    const customerCode = typeof req.query.customerCode === 'string' ? req.query.customerCode.trim() : '';

    const [[shopRow]] = await pool.query(
      `SELECT s.*, o.full_name AS owner_name,
              sl.website_url, sl.google_review_url, sl.instagram_url, sl.facebook_url,
              qr.qr_token
       FROM shop_qr_codes qr
       JOIN shops s ON s.id = qr.shop_id
       JOIN shop_owners o ON o.id = s.owner_id
       LEFT JOIN shop_social_links sl ON sl.shop_id = s.id
       WHERE qr.qr_token = ?
       LIMIT 1`,
      [qrToken]
    );

    if (!shopRow) {
      return res.status(404).json({ ok: false, error: 'Invalid or unverified QR link.' });
    }

    const shop = {
      id: shopRow.shop_code,
      name: shopRow.name,
      ownerName: shopRow.owner_name,
      category: shopRow.category,
      description: shopRow.description || '',
      address: shopRow.address,
      city: shopRow.city,
      openingHours: shopRow.opening_hours || '',
      status: shopRow.status,
      logoColor: shopRow.logo_color,
      logoUrl: shopRow.logo_url || '',
      coverImageUrl: shopRow.cover_image_url || '',
      websiteUrl: shopRow.website_url || '',
      googleReviewUrl: shopRow.google_review_url || '',
      instagramUrl: shopRow.instagram_url || '',
      facebookUrl: shopRow.facebook_url || '',
      qrToken: shopRow.qr_token,
    };

    const [progRows] = await pool.query(
      `SELECT p.*, d.card_title, d.theme_key, d.bg_color, d.gradient_end, d.use_gradient,
              d.primary_text_color, d.secondary_text_color, d.border_style,
              d.corner_radius, d.font_style, d.stamp_icon, d.stamp_active_color,
              d.stamp_inactive_color, d.bg_image_url
       FROM loyalty_programs p
       LEFT JOIN wallet_card_designs d ON d.program_id = p.id
       WHERE p.shop_id = ? AND p.status = 'Active'
       ORDER BY p.id DESC`,
      [shopRow.id]
    );

    const programs = progRows.map((p) => ({
      id: p.program_code,
      shopId: shopRow.shop_code,
      name: p.name,
      description: p.description,
      requiredStamps: p.required_stamps,
      rewardName: p.reward_title,
      rewardTitle: p.reward_title,
      rewardDescription: p.reward_description || '',
      rewardType: p.reward_type,
      rewardValue: p.reward_value || '',
      minPurchaseAmount: Number(p.min_purchase_amount || 0),
      earningRules: p.earning_rules || '',
      stampCooldownHours:
        p.stamp_cooldown_hours !== null && p.stamp_cooldown_hours !== undefined
          ? Number(p.stamp_cooldown_hours)
          : 12,
      programImageUrl: p.program_image_url || '',
      status: p.status,
      createdAt: p.created_date,
      cardDesign: {
        cardTitle: p.card_title || `${p.name} Pass`,
        themeKey: p.theme_key || 'sunset-gradient',
        bgColor: p.bg_color || '#F75D3E',
        gradientEnd: p.gradient_end || '#FB923C',
        useGradient: Boolean(p.use_gradient),
        primaryTextColor: p.primary_text_color || '#FFFFFF',
        secondaryTextColor: p.secondary_text_color || '#FFF7ED',
        borderStyle: p.border_style || 'none',
        cornerRadius: p.corner_radius || 'rounded-2xl',
        fontStyle: p.font_style || 'modern',
        stampIcon: p.stamp_icon || 'stamp',
        stampActiveColor: p.stamp_active_color || '#111317',
        stampInactiveColor: p.stamp_inactive_color || 'rgba(255,255,255,0.24)',
        bgImageUrl: p.bg_image_url || '',
      },
    }));

    let customer = null;
    let memberships = [];
    let stampTransactions = [];
    let rewardRedemptions = [];
    let stampRequests = [];
    let rewardRequests = [];
    const cooldownByProgram = {};

    if (customerCode) {
      const [[custRow]] = await pool.query(
        'SELECT * FROM customers WHERE customer_code = ? LIMIT 1',
        [customerCode]
      );
      if (custRow) {
        customer = {
          id: custRow.customer_code,
          name: custRow.full_name,
          mobile: custRow.mobile,
          email: custRow.email || '',
          registrationDate: custRow.registration_date,
          status: custRow.status,
        };

        const [memRows] = await pool.query(
          `SELECT m.*, p.program_code
           FROM customer_memberships m
           JOIN loyalty_programs p ON p.id = m.program_id
           WHERE m.shop_id = ? AND m.customer_id = ?`,
          [shopRow.id, custRow.id]
        );
        memberships = memRows.map((m) => ({
          id: m.membership_code,
          customerId: custRow.customer_code,
          shopId: shopRow.shop_code,
          programId: m.program_code,
          enrollmentDate: m.enrollment_date,
          currentStamps: m.current_stamps,
          totalVisits: m.total_visits,
          lastVisitDate: m.last_visit_date,
          rewardStatus: m.reward_status,
          isActive: Boolean(m.is_active),
        }));

        const [txnRows] = await pool.query(
          `SELECT t.*, m.membership_code, p.program_code
           FROM stamp_transactions t
           JOIN customer_memberships m ON m.id = t.membership_id
           JOIN loyalty_programs p ON p.id = t.program_id
           WHERE t.shop_id = ? AND t.customer_id = ?
           ORDER BY t.issued_at DESC, t.id DESC`,
          [shopRow.id, custRow.id]
        );
        stampTransactions = txnRows.map((t) => ({
          id: t.transaction_code,
          membershipId: t.membership_code,
          customerId: custRow.customer_code,
          shopId: shopRow.shop_code,
          programId: t.program_code,
          stampsIssued: t.stamps_issued,
          date: t.issued_date,
          timestamp: toIsoTs(t.issued_at),
          note: t.note || '',
          issuedBy: t.issued_by,
        }));

        const [redRows] = await pool.query(
          `SELECT r.*, m.membership_code, p.program_code
           FROM reward_redemptions r
           JOIN customer_memberships m ON m.id = r.membership_id
           JOIN loyalty_programs p ON p.id = r.program_id
           WHERE r.shop_id = ? AND r.customer_id = ?
           ORDER BY r.redeemed_at DESC, r.id DESC`,
          [shopRow.id, custRow.id]
        );
        rewardRedemptions = redRows.map((r) => ({
          id: r.redemption_code,
          membershipId: r.membership_code,
          customerId: custRow.customer_code,
          shopId: shopRow.shop_code,
          programId: r.program_code,
          rewardName: r.reward_name,
          rewardType: r.reward_type,
          stampsUsed: r.stamps_used,
          date: r.redeemed_date,
          timestamp: toIsoTs(r.redeemed_at),
          verifiedBy: r.verified_by,
        }));

        const [sReqRows] = await pool.query(
          `SELECT sr.*, m.membership_code, p.program_code
           FROM stamp_requests sr
           JOIN customer_memberships m ON m.id = sr.membership_id
           JOIN loyalty_programs p ON p.id = sr.program_id
           WHERE sr.shop_id = ? AND sr.customer_id = ?
           ORDER BY sr.requested_at DESC, sr.id DESC`,
          [shopRow.id, custRow.id]
        );
        stampRequests = sReqRows.map((sr) => ({
          id: sr.request_code,
          shopId: shopRow.shop_code,
          programId: sr.program_code,
          customerId: custRow.customer_code,
          membershipId: sr.membership_code,
          stampsRequested: sr.stamps_requested,
          billAmount: Number(sr.bill_amount || 0),
          note: sr.note || '',
          requestedAt: toIsoTs(sr.requested_at),
          status: sr.status,
          processedAt: toIsoTs(sr.processed_at),
        }));

        const [rReqRows] = await pool.query(
          `SELECT rr.*, m.membership_code, p.program_code
           FROM reward_requests rr
           JOIN customer_memberships m ON m.id = rr.membership_id
           JOIN loyalty_programs p ON p.id = rr.program_id
           WHERE rr.shop_id = ? AND rr.customer_id = ?
           ORDER BY rr.requested_at DESC, rr.id DESC`,
          [shopRow.id, custRow.id]
        );
        rewardRequests = rReqRows.map((rr) => ({
          id: rr.request_code,
          shopId: shopRow.shop_code,
          programId: rr.program_code,
          customerId: custRow.customer_code,
          membershipId: rr.membership_code,
          rewardTitle: rr.reward_title,
          requestedAt: toIsoTs(rr.requested_at),
          status: rr.status,
          processedAt: toIsoTs(rr.processed_at),
        }));

        const nowEpoch = Date.now();
        for (const p of programs) {
          const cooldownHours =
            p.stampCooldownHours !== null && p.stampCooldownHours !== undefined
              ? Number(p.stampCooldownHours)
              : 12;
          const latestStampMs = Math.max(
            0,
            ...txnRows
              .filter((t) => t.program_code === p.id)
              .map((t) => parseMysqlLocalDateTimeMs(t.issued_at)),
            ...sReqRows
              .filter((sr) => sr.program_code === p.id && sr.status === 'Approved')
              .map((sr) => parseMysqlLocalDateTimeMs(sr.processed_at))
          );
          const latestRedeemMs = Math.max(
            0,
            ...redRows
              .filter((r) => r.program_code === p.id)
              .map((r) => parseMysqlLocalDateTimeMs(r.redeemed_at)),
            ...rReqRows
              .filter((rr) => rr.program_code === p.id && rr.status === 'Redeemed')
              .map((rr) => parseMysqlLocalDateTimeMs(rr.processed_at))
          );
          const latestActionMs = Math.max(latestStampMs, latestRedeemMs);
          if (cooldownHours > 0 && latestActionMs > 0) {
            const remainingMs = Math.max(
              0,
              latestActionMs + cooldownHours * 60 * 60 * 1000 - nowEpoch
            );
            cooldownByProgram[p.id] = {
              cooldownHours,
              remainingMs,
              reason: latestRedeemMs >= latestStampMs ? 'redeemed' : 'stamp',
            };
          } else {
            cooldownByProgram[p.id] = {
              cooldownHours,
              remainingMs: 0,
              reason: null,
            };
          }
        }
      }
    }

    res.json({
      ok: true,
      shop,
      programs,
      customer,
      memberships,
      stampTransactions,
      rewardRedemptions,
      stampRequests,
      rewardRequests,
      cooldownByProgram,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ============================================================================
// SHOPS CRUD (Main Admin + Shopkeeper)
// ============================================================================

app.post('/api/shops', requireAdmin, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const f = req.body;
    await conn.beginTransaction();

    const ownerCode = await nextCode(conn, 'shop_owners', 'owner_code', 'OWN', 1001);
    const [ownerRes] = await conn.query(
      `INSERT INTO shop_owners (owner_code, full_name, mobile, email, password_hash, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        ownerCode,
        f.ownerName.trim(),
        f.ownerMobile.trim(),
        f.ownerEmail.trim(),
        hashPassword('shop123'),
        f.status || 'Active',
      ]
    );

    const shopCode = await nextCode(conn, 'shops', 'shop_code', 'SHP', 1001);
    const city = f.city?.trim() || f.address.split(',').slice(-2, -1)[0]?.trim() || 'Mumbai';

    const [shopRes] = await conn.query(
      `INSERT INTO shops (
        shop_code, owner_id, name, category, description, address, city,
        opening_hours, subscription_plan, status, logo_color, registration_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        shopCode,
        ownerRes.insertId,
        f.name.trim(),
        f.category,
        `${f.name.trim()} digital loyalty card powered by Once More.`,
        f.address.trim(),
        city,
        '08:30 AM – 10:30 PM',
        f.subscriptionPlan || 'Starter',
        f.status || 'Active',
        '#F75D3E',
        todayDateStr(),
      ]
    );
    const dbShopId = shopRes.insertId;

    await conn.query('INSERT INTO shop_social_links (shop_id) VALUES (?)', [dbShopId]);
    await conn.query('INSERT INTO shop_preferences (shop_id) VALUES (?)', [dbShopId]);
    const qrToken = generateSecureQrToken();
    await conn.query(
      'INSERT INTO shop_qr_codes (shop_id, qr_token, join_path) VALUES (?, ?, ?)',
      [dbShopId, qrToken, `/join/${qrToken}`]
    );

    if (f.initialProgramName?.trim()) {
      const progCode = await nextCode(conn, 'loyalty_programs', 'program_code', 'PRG', 2001);
      const reqStamps = Number(f.requiredStamps) || 8;
      const rewTitle = f.rewardName?.trim() || '1 Free Item';
      const [progRes] = await conn.query(
        `INSERT INTO loyalty_programs (
          program_code, shop_id, name, description, required_stamps, reward_title,
          reward_type, status, created_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Active', ?)`,
        [
          progCode,
          dbShopId,
          f.initialProgramName.trim(),
          `Collect ${reqStamps} stamps to unlock ${rewTitle}.`,
          reqStamps,
          rewTitle,
          'Free Product',
          todayDateStr(),
        ]
      );
      const t = WALLET_CARD_THEMES['sunset-gradient'];
      await conn.query(
        `INSERT INTO wallet_card_designs (
          program_id, card_title, theme_key, bg_color, gradient_end, use_gradient,
          primary_text_color, secondary_text_color, border_style, stamp_active_color, stamp_inactive_color
        ) VALUES (?, ?, 'sunset-gradient', ?, ?, 1, ?, ?, 'none', ?, ?)`,
        [
          progRes.insertId,
          `${f.initialProgramName.trim()} Pass`,
          t.bgColor,
          t.gradientEnd,
          t.primaryTextColor,
          t.secondaryTextColor,
          t.stampActiveColor,
          t.stampInactiveColor,
        ]
      );
    }

    await conn.commit();
    res.json({ ok: true, shopCode });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.put('/api/shops/:shopCode', requireAuth, async (req, res) => {
  if (!canAccessShop(req, req.params.shopCode)) {
    return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
  }
  const conn = await pool.getConnection();
  try {
    const { shopCode } = req.params;
    const u = req.body;
    await conn.beginTransaction();

    const [[shop]] = await conn.query('SELECT id, owner_id FROM shops WHERE shop_code = ?', [
      shopCode,
    ]);
    if (!shop) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Shop not found' });
    }

    await conn.query(
      `UPDATE shops
       SET name = COALESCE(?, name),
           category = COALESCE(?, category),
           description = COALESCE(?, description),
           address = COALESCE(?, address),
           city = COALESCE(?, city),
           opening_hours = COALESCE(?, opening_hours),
           subscription_plan = COALESCE(?, subscription_plan),
           logo_url = COALESCE(?, logo_url),
           cover_image_url = COALESCE(?, cover_image_url)
       WHERE id = ?`,
      [
        u.name ?? null,
        u.category ?? null,
        u.description ?? null,
        u.address ?? null,
        u.city ?? null,
        u.openingHours ?? null,
        u.subscriptionPlan ?? null,
        u.logoUrl ?? null,
        u.coverImageUrl ?? null,
        shop.id,
      ]
    );

    if (u.ownerName || u.ownerMobile || u.ownerEmail) {
      await conn.query(
        `UPDATE shop_owners
         SET full_name = COALESCE(?, full_name),
             mobile = COALESCE(?, mobile),
             email = COALESCE(?, email)
         WHERE id = ?`,
        [u.ownerName ?? null, u.ownerMobile ?? null, u.ownerEmail ?? null, shop.owner_id]
      );
    }

    if (
      u.websiteUrl !== undefined ||
      u.googleReviewUrl !== undefined ||
      u.instagramUrl !== undefined ||
      u.facebookUrl !== undefined
    ) {
      await conn.query(
        `UPDATE shop_social_links
         SET website_url = COALESCE(?, website_url),
             google_review_url = COALESCE(?, google_review_url),
             instagram_url = COALESCE(?, instagram_url),
             facebook_url = COALESCE(?, facebook_url)
         WHERE shop_id = ?`,
        [
          u.websiteUrl ?? null,
          u.googleReviewUrl ?? null,
          u.instagramUrl ?? null,
          u.facebookUrl ?? null,
          shop.id,
        ]
      );
    }

    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.patch('/api/shops/:shopCode/status', requireAdmin, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { shopCode } = req.params;
    const { status } = req.body;
    await conn.beginTransaction();
    const [[shop]] = await conn.query('SELECT id, owner_id FROM shops WHERE shop_code = ?', [
      shopCode,
    ]);
    if (!shop) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Shop not found' });
    }
    await conn.query('UPDATE shops SET status = ? WHERE id = ?', [status, shop.id]);
    await conn.query('UPDATE shop_owners SET status = ? WHERE id = ?', [status, shop.owner_id]);
    await conn.query('UPDATE customer_memberships SET is_active = ? WHERE shop_id = ?', [
      status === 'Active' ? 1 : 0,
      shop.id,
    ]);
    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.delete('/api/shops/:shopCode', requireAdmin, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { shopCode } = req.params;
    await conn.beginTransaction();
    const [[shop]] = await conn.query('SELECT id, owner_id FROM shops WHERE shop_code = ?', [
      shopCode,
    ]);
    if (!shop) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Shop not found' });
    }
    await conn.query('DELETE FROM shops WHERE id = ?', [shop.id]);
    await conn.query('DELETE FROM shop_owners WHERE id = ?', [shop.owner_id]);
    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.patch('/api/shops/:shopCode/preferences', requireAuth, async (req, res) => {
  if (!canAccessShop(req, req.params.shopCode)) {
    return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
  }
  try {
    const { shopCode } = req.params;
    const p = req.body;
    const [[shop]] = await pool.query('SELECT id FROM shops WHERE shop_code = ?', [shopCode]);
    if (!shop) return res.status(404).json({ ok: false, error: 'Shop not found' });
    await pool.query(
      `UPDATE shop_preferences
       SET notify_stamp_requests = COALESCE(?, notify_stamp_requests),
           notify_reward_claims = COALESCE(?, notify_reward_claims),
           notify_new_customers = COALESCE(?, notify_new_customers),
           show_social_on_card = COALESCE(?, show_social_on_card),
           require_visit_note = COALESCE(?, require_visit_note)
       WHERE shop_id = ?`,
      [
        p.notifyStampRequests !== undefined ? (p.notifyStampRequests ? 1 : 0) : null,
        p.notifyRewardClaims !== undefined ? (p.notifyRewardClaims ? 1 : 0) : null,
        p.notifyNewCustomers !== undefined ? (p.notifyNewCustomers ? 1 : 0) : null,
        p.showSocialOnCard !== undefined ? (p.showSocialOnCard ? 1 : 0) : null,
        p.requireVisitNote !== undefined ? (p.requireVisitNote ? 1 : 0) : null,
        shop.id,
      ]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// ============================================================================
// LOYALTY PROGRAMS & WALLET CARD DESIGNER CRUD
// ============================================================================

app.post('/api/programs', requireAuth, async (req, res) => {
  const { shopId: shopCode, ...d } = req.body;
  if (!canAccessShop(req, shopCode)) {
    return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[shop]] = await conn.query('SELECT id FROM shops WHERE shop_code = ?', [shopCode]);
    if (!shop) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Shop not found' });
    }
    const programCode = await nextCode(conn, 'loyalty_programs', 'program_code', 'PRG', 2001);
    const cooldownVal =
      d.stampCooldownHours !== undefined && d.stampCooldownHours !== ''
        ? Math.max(0, Math.min(168, Number(d.stampCooldownHours) || 0))
        : 12;
    const [progRes] = await conn.query(
      `INSERT INTO loyalty_programs (
        program_code, shop_id, name, description, required_stamps, reward_title,
        reward_description, reward_type, reward_value, min_purchase_amount,
        earning_rules, stamp_cooldown_hours, program_image_url, status, created_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        programCode,
        shop.id,
        d.name.trim(),
        d.description.trim(),
        Number(d.requiredStamps),
        d.rewardTitle.trim(),
        d.rewardDescription || null,
        d.rewardType || 'Free Item',
        d.rewardValue || null,
        Number(d.minPurchaseAmount || 0),
        d.earningRules || null,
        cooldownVal,
        d.programImageUrl || null,
        d.status || 'Active',
        todayDateStr(),
      ]
    );
    const t = WALLET_CARD_THEMES['sunset-gradient'];
    await conn.query(
      `INSERT INTO wallet_card_designs (
        program_id, card_title, theme_key, bg_color, gradient_end, use_gradient,
        primary_text_color, secondary_text_color, border_style, stamp_active_color, stamp_inactive_color
      ) VALUES (?, ?, 'sunset-gradient', ?, ?, 1, ?, ?, 'none', ?, ?)`,
      [
        progRes.insertId,
        `${d.name.trim()} Pass`,
        t.bgColor,
        t.gradientEnd,
        t.primaryTextColor,
        t.secondaryTextColor,
        t.stampActiveColor,
        t.stampInactiveColor,
      ]
    );
    await conn.commit();
    res.json({ ok: true, programCode });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.put('/api/programs/:programCode', requireAuth, async (req, res) => {
  try {
    const { programCode } = req.params;
    const [[ownerRow]] = await pool.query(
      `SELECT s.shop_code FROM loyalty_programs p JOIN shops s ON s.id = p.shop_id WHERE p.program_code = ?`,
      [programCode]
    );
    if (!ownerRow) return res.status(404).json({ ok: false, error: 'Program not found' });
    if (!canAccessShop(req, ownerRow.shop_code)) {
      return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
    }
    const u = req.body;
    const cooldownUpdate =
      u.stampCooldownHours !== undefined && u.stampCooldownHours !== ''
        ? Math.max(0, Math.min(168, Number(u.stampCooldownHours) || 0))
        : null;
    await pool.query(
      `UPDATE loyalty_programs
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           required_stamps = COALESCE(?, required_stamps),
           reward_title = COALESCE(?, reward_title),
           reward_description = COALESCE(?, reward_description),
           reward_type = COALESCE(?, reward_type),
           reward_value = COALESCE(?, reward_value),
           min_purchase_amount = COALESCE(?, min_purchase_amount),
           earning_rules = COALESCE(?, earning_rules),
           stamp_cooldown_hours = COALESCE(?, stamp_cooldown_hours),
           program_image_url = COALESCE(?, program_image_url),
           status = COALESCE(?, status)
       WHERE program_code = ?`,
      [
        u.name ?? null,
        u.description ?? null,
        u.requiredStamps !== undefined ? Number(u.requiredStamps) : null,
        u.rewardTitle ?? null,
        u.rewardDescription ?? null,
        u.rewardType ?? null,
        u.rewardValue ?? null,
        u.minPurchaseAmount !== undefined ? Number(u.minPurchaseAmount) : null,
        u.earningRules ?? null,
        cooldownUpdate,
        u.programImageUrl ?? null,
        u.status ?? null,
        programCode,
      ]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.patch('/api/programs/:programCode/status', requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { programCode } = req.params;
    const { status } = req.body;
    await conn.beginTransaction();
    const [[prog]] = await conn.query(
      `SELECT p.id, s.shop_code, s.status AS shop_status
       FROM loyalty_programs p JOIN shops s ON s.id = p.shop_id
       WHERE p.program_code = ?`,
      [programCode]
    );
    if (!prog) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Program not found' });
    }
    if (!canAccessShop(req, prog.shop_code)) {
      await conn.rollback();
      return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
    }
    await conn.query('UPDATE loyalty_programs SET status = ? WHERE id = ?', [status, prog.id]);
    await conn.query('UPDATE customer_memberships SET is_active = ? WHERE program_id = ?', [
      status === 'Active' && prog.shop_status === 'Active' ? 1 : 0,
      prog.id,
    ]);
    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.delete('/api/programs/:programCode', requireAuth, async (req, res) => {
  try {
    const [[prog]] = await pool.query(
      `SELECT p.id, s.shop_code FROM loyalty_programs p JOIN shops s ON s.id = p.shop_id WHERE p.program_code = ?`,
      [req.params.programCode]
    );
    if (!prog) return res.status(404).json({ ok: false, error: 'Program not found' });
    if (!canAccessShop(req, prog.shop_code)) {
      return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
    }
    const [result] = await pool.query('DELETE FROM loyalty_programs WHERE program_code = ?', [
      req.params.programCode,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, error: 'Program not found' });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.put('/api/programs/:programCode/card-design', requireAuth, async (req, res) => {
  try {
    const { programCode } = req.params;
    const d = req.body;
    const [[prog]] = await pool.query(
      `SELECT p.id, s.shop_code FROM loyalty_programs p JOIN shops s ON s.id = p.shop_id WHERE p.program_code = ?`,
      [programCode]
    );
    if (!prog) return res.status(404).json({ ok: false, error: 'Program not found' });
    if (!canAccessShop(req, prog.shop_code)) {
      return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
    }
    await pool.query(
      `UPDATE wallet_card_designs
       SET card_title = ?, theme_key = ?, bg_color = ?, gradient_end = ?, use_gradient = ?,
           primary_text_color = ?, secondary_text_color = ?, border_style = ?,
           corner_radius = ?, font_style = ?, stamp_icon = ?, stamp_active_color = ?,
           stamp_inactive_color = ?, bg_image_url = ?
       WHERE program_id = ?`,
      [
        d.cardTitle,
        d.themeKey || 'custom',
        d.bgColor,
        d.gradientEnd,
        d.useGradient ? 1 : 0,
        d.primaryTextColor,
        d.secondaryTextColor,
        d.borderStyle || 'none',
        d.cornerRadius || 'rounded-2xl',
        d.fontStyle || 'modern',
        d.stampIcon || 'stamp',
        d.stampActiveColor,
        d.stampInactiveColor,
        d.bgImageUrl || null,
        prog.id,
      ]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// ============================================================================
// CUSTOMERS & MEMBERSHIPS CRUD (Main Admin + Shopkeeper + Customer)
// ============================================================================

app.post('/api/customers', requireAdmin, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { name = '', mobile = '', email = '', status = 'Active' } = req.body;
    const digits = normalizeDigits(mobile);
    if (!name.trim() || digits.length < 10) {
      return res.status(400).json({ ok: false, error: 'Valid name and 10-digit mobile required.' });
    }
    const [[existing]] = await conn.query(
      'SELECT id FROM customers WHERE mobile_digits = ?',
      [digits]
    );
    if (existing) {
      return res.status(400).json({ ok: false, error: 'A customer with this mobile already exists.' });
    }
    const customerCode = await nextCode(conn, 'customers', 'customer_code', 'CUS', 3001);
    const formattedMobile = mobile.trim().startsWith('+')
      ? mobile.trim()
      : `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;

    await conn.query(
      `INSERT INTO customers (customer_code, full_name, mobile, mobile_digits, email, status, registration_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [customerCode, name.trim(), formattedMobile, digits, email.trim() || null, status, todayDateStr()]
    );
    res.json({ ok: true, customerCode });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.put('/api/customers/:customerCode', requireAdmin, async (req, res) => {
  try {
    const { customerCode } = req.params;
    const { name, mobile, email, status } = req.body;
    const digits = mobile ? normalizeDigits(mobile) : null;
    if (mobile && (!digits || digits.length < 10)) {
      return res.status(400).json({ ok: false, error: 'Enter a valid 10-digit mobile number.' });
    }
    await pool.query(
      `UPDATE customers
       SET full_name = COALESCE(?, full_name),
           mobile = COALESCE(?, mobile),
           mobile_digits = COALESCE(?, mobile_digits),
           email = COALESCE(?, email),
           status = COALESCE(?, status)
       WHERE customer_code = ?`,
      [
        name?.trim() ?? null,
        mobile?.trim() ?? null,
        digits ?? null,
        email !== undefined ? email.trim() || null : null,
        status ?? null,
        customerCode,
      ]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.patch('/api/customers/:customerCode/status', requireAdmin, async (req, res) => {
  try {
    await pool.query('UPDATE customers SET status = ? WHERE customer_code = ?', [
      req.body.status,
      req.params.customerCode,
    ]);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.delete('/api/customers/:customerCode', requireAdmin, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM customers WHERE customer_code = ?', [
      req.params.customerCode,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, error: 'Customer not found' });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/shops/:shopCode/customers', requireAuth, async (req, res) => {
  if (!canAccessShop(req, req.params.shopCode)) {
    return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
  }
  const conn = await pool.getConnection();
  try {
    const { shopCode } = req.params;
    const { name = '', mobile = '', email = '', programId: programCode } = req.body;
    const digits = normalizeDigits(mobile);
    if (digits.length < 10 || !programCode) {
      return res.status(400).json({ ok: false, error: 'Valid mobile number and program required.' });
    }

    await conn.beginTransaction();
    const [[shop]] = await conn.query('SELECT id, status FROM shops WHERE shop_code = ?', [shopCode]);
    const [[prog]] = await conn.query(
      'SELECT id, status FROM loyalty_programs WHERE program_code = ? AND shop_id = ?',
      [programCode, shop?.id]
    );
    if (!shop || !prog) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Shop or loyalty program not found.' });
    }

    let [[cust]] = await conn.query('SELECT * FROM customers WHERE mobile_digits = ?', [digits]);
    if (!cust) {
      if (!name.trim()) {
        await conn.rollback();
        return res.status(400).json({ ok: false, error: 'Customer name is required for new customers.' });
      }
      const customerCode = await nextCode(conn, 'customers', 'customer_code', 'CUS', 3001);
      const formattedMobile = mobile.trim().startsWith('+')
        ? mobile.trim()
        : `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
      const [custIns] = await conn.query(
        `INSERT INTO customers (customer_code, full_name, mobile, mobile_digits, email, status, registration_date)
         VALUES (?, ?, ?, ?, ?, 'Active', ?)`,
        [customerCode, name.trim(), formattedMobile, digits, email.trim() || null, todayDateStr()]
      );
      cust = { id: custIns.insertId, customer_code: customerCode };
    }

    const [[dupMem]] = await conn.query(
      'SELECT id FROM customer_memberships WHERE customer_id = ? AND program_id = ?',
      [cust.id, prog.id]
    );
    if (dupMem) {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'Customer is already enrolled in this program.' });
    }

    const memCode = await nextCode(conn, 'customer_memberships', 'membership_code', 'MEM', 4001);
    const today = todayDateStr();
    await conn.query(
      `INSERT INTO customer_memberships (
        membership_code, customer_id, shop_id, program_id, enrollment_date,
        current_stamps, total_visits, last_visit_date, reward_status, is_active
      ) VALUES (?, ?, ?, ?, ?, 0, 0, ?, 'In Progress', ?)`,
      [
        memCode,
        cust.id,
        shop.id,
        prog.id,
        today,
        today,
        shop.status === 'Active' && prog.status === 'Active' ? 1 : 0,
      ]
    );

    await conn.commit();
    res.json({ ok: true, customerCode: cust.customer_code, membershipCode: memCode });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.delete('/api/memberships/:membershipCode', requireAuth, async (req, res) => {
  try {
    const [[mem]] = await pool.query(
      `SELECT m.id, s.shop_code FROM customer_memberships m JOIN shops s ON s.id = m.shop_id WHERE m.membership_code = ?`,
      [req.params.membershipCode]
    );
    if (!mem) return res.status(404).json({ ok: false, error: 'Membership not found' });
    if (!canAccessShop(req, mem.shop_code)) {
      return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
    }
    const [result] = await pool.query('DELETE FROM customer_memberships WHERE membership_code = ?', [
      req.params.membershipCode,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, error: 'Membership not found' });
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// ============================================================================
// CUSTOMER QR AUTH & MEMBERSHIP ENROLLMENT
// ============================================================================

app.post('/api/customer-qr/auth', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { name = '', mobile = '', email = '' } = req.body;
    const digits = normalizeDigits(mobile);
    if (digits.length < 10) {
      return res.status(400).json({ ok: false, error: 'Enter a valid 10-digit mobile number.' });
    }

    const [[existing]] = await conn.query(
      'SELECT * FROM customers WHERE mobile_digits = ?',
      [digits]
    );

    if (existing) {
      if (existing.status === 'Blocked') {
        return res.status(403).json({
          ok: false,
          error: 'This customer account has been blocked by the platform administrator.',
        });
      }
      return res.json({
        ok: true,
        isNew: false,
        customer: {
          id: existing.customer_code,
          name: existing.full_name,
          mobile: existing.mobile,
          email: existing.email || '',
          registrationDate: existing.registration_date,
          status: existing.status,
        },
      });
    }

    if (!name.trim()) {
      return res.status(400).json({
        ok: false,
        needsProfile: true,
        error: 'First time visiting? Please enter your full name and mobile number.',
      });
    }

    const customerCode = await nextCode(conn, 'customers', 'customer_code', 'CUS', 3001);
    const formattedMobile = mobile.trim().startsWith('+')
      ? mobile.trim()
      : `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
    const regDate = todayDateStr();

    await conn.query(
      `INSERT INTO customers (customer_code, full_name, mobile, mobile_digits, email, status, registration_date)
       VALUES (?, ?, ?, ?, ?, 'Active', ?)`,
      [customerCode, name.trim(), formattedMobile, digits, email.trim() || null, regDate]
    );

    res.json({
      ok: true,
      isNew: true,
      customer: {
        id: customerCode,
        name: name.trim(),
        mobile: formattedMobile,
        email: email.trim(),
        registrationDate: regDate,
        status: 'Active',
      },
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/memberships/ensure', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { shopId: shopCode, programId: programCode, customerId: customerCode } = req.body;
    const [[shop]] = await conn.query('SELECT id, status FROM shops WHERE shop_code = ?', [shopCode]);
    const [[prog]] = await conn.query(
      'SELECT id, status FROM loyalty_programs WHERE program_code = ? AND shop_id = ?',
      [programCode, shop?.id]
    );
    const [[cust]] = await conn.query('SELECT id FROM customers WHERE customer_code = ?', [
      customerCode,
    ]);
    if (!shop || !prog || !cust) {
      return res.status(404).json({ ok: false, error: 'Shop, program, or customer not found.' });
    }

    const [[existing]] = await conn.query(
      'SELECT * FROM customer_memberships WHERE customer_id = ? AND program_id = ?',
      [cust.id, prog.id]
    );
    if (existing) {
      return res.json({ ok: true, membershipCode: existing.membership_code });
    }

    const memCode = await nextCode(conn, 'customer_memberships', 'membership_code', 'MEM', 4001);
    const today = todayDateStr();
    await conn.query(
      `INSERT INTO customer_memberships (
        membership_code, customer_id, shop_id, program_id, enrollment_date,
        current_stamps, total_visits, last_visit_date, reward_status, is_active
      ) VALUES (?, ?, ?, ?, ?, 0, 0, ?, 'In Progress', ?)`,
      [
        memCode,
        cust.id,
        shop.id,
        prog.id,
        today,
        today,
        shop.status === 'Active' && prog.status === 'Active' ? 1 : 0,
      ]
    );

    res.json({ ok: true, membershipCode: memCode });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

// ============================================================================
// STAMP REQUESTS & MANUAL STAMPS
// ============================================================================

app.post('/api/stamp-requests', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { shopId: shopCode, programId: programCode, customerId: customerCode, note } = req.body;
    await conn.beginTransaction();

    const [[shop]] = await conn.query('SELECT id, name, status FROM shops WHERE shop_code = ?', [shopCode]);
    const [[prog]] = await conn.query(
      'SELECT id, name, required_stamps, stamp_cooldown_hours, status FROM loyalty_programs WHERE program_code = ? AND shop_id = ?',
      [programCode, shop?.id]
    );
    const [[cust]] = await conn.query('SELECT id, full_name FROM customers WHERE customer_code = ?', [
      customerCode,
    ]);
    if (!shop || !prog || !cust) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Invalid shop, program, or customer.' });
    }

    let [[mem]] = await conn.query(
      'SELECT * FROM customer_memberships WHERE customer_id = ? AND program_id = ? FOR UPDATE',
      [cust.id, prog.id]
    );
    if (!mem) {
      const memCode = await nextCode(conn, 'customer_memberships', 'membership_code', 'MEM', 4001);
      const today = todayDateStr();
      const [ins] = await conn.query(
        `INSERT INTO customer_memberships (
          membership_code, customer_id, shop_id, program_id, enrollment_date,
          current_stamps, total_visits, last_visit_date, reward_status, is_active
        ) VALUES (?, ?, ?, ?, ?, 0, 0, ?, 'In Progress', 1)`,
        [memCode, cust.id, shop.id, prog.id, today, today]
      );
      mem = { id: ins.insertId, current_stamps: 0, reward_status: 'In Progress' };
    }

    if (mem.current_stamps >= prog.required_stamps || mem.reward_status === 'Reward Ready') {
      await conn.rollback();
      return res.status(400).json({
        ok: false,
        error: 'Your stamp card is already complete! Please claim your reward first.',
      });
    }

    const [[dup]] = await conn.query(
      `SELECT id FROM stamp_requests WHERE membership_id = ? AND status = 'Pending' LIMIT 1`,
      [mem.id]
    );
    if (dup) {
      await conn.rollback();
      return res.status(400).json({
        ok: false,
        error: 'You already have a pending stamp request awaiting shopkeeper approval.',
      });
    }

    // Enforce per-program cooldown after last approved stamp or reward redemption
    const cooldownHours =
      prog.stamp_cooldown_hours !== null && prog.stamp_cooldown_hours !== undefined
        ? Number(prog.stamp_cooldown_hours)
        : 12;
    if (cooldownHours > 0) {
      const [[lastStampReq]] = await conn.query(
        `SELECT MAX(processed_at) AS ts FROM stamp_requests WHERE membership_id = ? AND status = 'Approved'`,
        [mem.id]
      );
      const [[lastTxn]] = await conn.query(
        `SELECT MAX(issued_at) AS ts FROM stamp_transactions WHERE membership_id = ?`,
        [mem.id]
      );
      const [[lastRedReq]] = await conn.query(
        `SELECT MAX(processed_at) AS ts FROM reward_requests WHERE membership_id = ? AND status = 'Redeemed'`,
        [mem.id]
      );
      const [[lastRed]] = await conn.query(
        `SELECT MAX(redeemed_at) AS ts FROM reward_redemptions WHERE membership_id = ?`,
        [mem.id]
      );
      const latestMs = Math.max(
        parseMysqlLocalDateTimeMs(lastStampReq?.ts),
        parseMysqlLocalDateTimeMs(lastTxn?.ts),
        parseMysqlLocalDateTimeMs(lastRedReq?.ts),
        parseMysqlLocalDateTimeMs(lastRed?.ts)
      );
      if (latestMs > 0) {
        const cooldownEndsMs = latestMs + cooldownHours * 60 * 60 * 1000;
        const remainingMs = cooldownEndsMs - Date.now();
        if (remainingMs > 0) {
          await conn.rollback();
          return res.status(429).json({
            ok: false,
            error: `Cooldown active. You can request your next stamp in ${formatDurationShort(
              remainingMs
            )}.`,
            cooldownRemainingMs: remainingMs,
          });
        }
      }
    }

    const requestCode = await nextCode(conn, 'stamp_requests', 'request_code', 'SRQ', 7001);
    await conn.query(
      `INSERT INTO stamp_requests (
        request_code, membership_id, shop_id, program_id, customer_id,
        stamps_requested, bill_amount, note, status, requested_at
      ) VALUES (?, ?, ?, ?, ?, 1, 0, ?, 'Pending', ?)`,
      [requestCode, mem.id, shop.id, prog.id, cust.id, note || 'QR check-in stamp request', nowDateTimeStr()]
    );

    await conn.commit();
    broadcastEvent({
      type: 'stamp_request_created',
      shopCode,
      shopName: shop.name,
      programCode,
      programName: prog.name,
      customerCode,
      customerName: cust.full_name,
      requestCode,
    });
    res.json({ ok: true, requestCode });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/stamp-requests/:requestCode/approve', requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[sreq]] = await conn.query(
      `SELECT sr.*, p.program_code, p.name AS program_name, p.required_stamps,
              s.shop_code, s.name AS shop_name, s.owner_id, o.full_name AS owner_name,
              c.customer_code, c.full_name AS customer_name
       FROM stamp_requests sr
       JOIN loyalty_programs p ON p.id = sr.program_id
       JOIN shops s ON s.id = sr.shop_id
       JOIN shop_owners o ON o.id = s.owner_id
       JOIN customers c ON c.id = sr.customer_id
       WHERE sr.request_code = ? FOR UPDATE`,
      [req.params.requestCode]
    );
    if (!sreq || sreq.status !== 'Pending') {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'Request already processed or missing.' });
    }
    if (!canAccessShop(req, sreq.shop_code)) {
      await conn.rollback();
      return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
    }

    const [[mem]] = await conn.query(
      'SELECT * FROM customer_memberships WHERE id = ? FOR UPDATE',
      [sreq.membership_id]
    );

    const nextStamps = Math.min(sreq.required_stamps, mem.current_stamps + sreq.stamps_requested);
    const nextStatus = nextStamps >= sreq.required_stamps ? 'Reward Ready' : 'In Progress';
    const nowDt = nowDateTimeStr();
    const today = todayDateStr();

    await conn.query(
      `UPDATE stamp_requests SET status = 'Approved', processed_at = ?, processed_by_owner_id = ?
       WHERE id = ?`,
      [nowDt, sreq.owner_id, sreq.id]
    );

    await conn.query(
      `UPDATE customer_memberships
       SET current_stamps = ?, total_visits = total_visits + ?, last_visit_date = ?, reward_status = ?
       WHERE id = ?`,
      [nextStamps, sreq.stamps_requested, today, nextStatus, mem.id]
    );

    const txnCode = await nextCode(conn, 'stamp_transactions', 'transaction_code', 'TXN', 50001);
    await conn.query(
      `INSERT INTO stamp_transactions (
        transaction_code, membership_id, shop_id, program_id, customer_id,
        stamp_request_id, stamps_issued, note, issued_by, issued_date, issued_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        txnCode,
        mem.id,
        sreq.shop_id,
        sreq.program_id,
        sreq.customer_id,
        sreq.id,
        sreq.stamps_requested,
        sreq.note || 'Approved counter stamp request',
        sreq.owner_name,
        today,
        nowDt,
      ]
    );

    await conn.commit();
    broadcastEvent({
      type: 'stamp_request_approved',
      shopCode: sreq.shop_code,
      shopName: sreq.shop_name,
      programCode: sreq.program_code,
      programName: sreq.program_name,
      customerCode: sreq.customer_code,
      customerName: sreq.customer_name,
      currentStamps: nextStamps,
      requiredStamps: sreq.required_stamps,
      rewardStatus: nextStatus,
    });
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/stamp-requests/:requestCode/reject', requireAuth, async (req, res) => {
  try {
    const [[sreq]] = await pool.query(
      `SELECT sr.id, s.shop_code FROM stamp_requests sr JOIN shops s ON s.id = sr.shop_id WHERE sr.request_code = ?`,
      [req.params.requestCode]
    );
    if (!sreq) return res.status(404).json({ ok: false, error: 'Stamp request not found' });
    if (!canAccessShop(req, sreq.shop_code)) {
      return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
    }
    await pool.query(
      `UPDATE stamp_requests SET status = 'Rejected', processed_at = ?
       WHERE request_code = ? AND status = 'Pending'`,
      [nowDateTimeStr(), req.params.requestCode]
    );
    broadcastEvent({ type: 'stamp_request_rejected', requestCode: req.params.requestCode });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.delete('/api/stamp-requests/:requestCode', requireAuth, async (req, res) => {
  try {
    const [[sreq]] = await pool.query(
      `SELECT sr.id, s.shop_code FROM stamp_requests sr JOIN shops s ON s.id = sr.shop_id WHERE sr.request_code = ?`,
      [req.params.requestCode]
    );
    if (!sreq) return res.status(404).json({ ok: false, error: 'Stamp request not found' });
    if (!canAccessShop(req, sreq.shop_code)) {
      return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
    }
    await pool.query('DELETE FROM stamp_requests WHERE request_code = ?', [
      req.params.requestCode,
    ]);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post('/api/stamps/manual', requireAuth, async (req, res) => {
  const { shopId: shopCode, programId: programCode, customerId: customerCode, note } = req.body;
  if (!canAccessShop(req, shopCode)) {
    return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [[row]] = await conn.query(
      `SELECT m.*, p.name AS program_name, p.required_stamps, o.full_name AS owner_name,
              s.name AS shop_name, c.full_name AS customer_name
       FROM customer_memberships m
       JOIN shops s ON s.id = m.shop_id
       JOIN shop_owners o ON o.id = s.owner_id
       JOIN loyalty_programs p ON p.id = m.program_id
       JOIN customers c ON c.id = m.customer_id
       WHERE s.shop_code = ? AND p.program_code = ? AND c.customer_code = ? FOR UPDATE`,
      [shopCode, programCode, customerCode]
    );
    if (!row) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Customer is not enrolled in this program.' });
    }
    if (row.current_stamps >= row.required_stamps) {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'Customer card is already Reward Ready.' });
    }

    const nextStamps = Math.min(row.required_stamps, row.current_stamps + 1);
    const nextStatus = nextStamps >= row.required_stamps ? 'Reward Ready' : 'In Progress';
    const today = todayDateStr();
    const nowDt = nowDateTimeStr();

    await conn.query(
      `UPDATE customer_memberships
       SET current_stamps = ?, total_visits = total_visits + 1, last_visit_date = ?, reward_status = ?
       WHERE id = ?`,
      [nextStamps, today, nextStatus, row.id]
    );

    const txnCode = await nextCode(conn, 'stamp_transactions', 'transaction_code', 'TXN', 50001);
    await conn.query(
      `INSERT INTO stamp_transactions (
        transaction_code, membership_id, shop_id, program_id, customer_id,
        stamps_issued, note, issued_by, issued_date, issued_at
      ) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
      [
        txnCode,
        row.id,
        row.shop_id,
        row.program_id,
        row.customer_id,
        note?.trim() || 'Manual counter verification stamp',
        row.owner_name,
        today,
        nowDt,
      ]
    );

    await conn.commit();
    broadcastEvent({
      type: 'stamp_request_approved',
      shopCode,
      shopName: row.shop_name,
      programCode,
      programName: row.program_name,
      customerCode,
      customerName: row.customer_name,
      currentStamps: nextStamps,
      requiredStamps: row.required_stamps,
      rewardStatus: nextStatus,
    });
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

// ============================================================================
// REWARD REQUESTS & REDEMPTIONS
// ============================================================================

app.post('/api/reward-requests', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { shopId: shopCode, programId: programCode, customerId: customerCode } = req.body;
    const [[row]] = await conn.query(
      `SELECT m.*, p.name AS program_name, p.reward_title, s.name AS shop_name, c.full_name AS customer_name
       FROM customer_memberships m
       JOIN shops s ON s.id = m.shop_id
       JOIN loyalty_programs p ON p.id = m.program_id
       JOIN customers c ON c.id = m.customer_id
       WHERE s.shop_code = ? AND p.program_code = ? AND c.customer_code = ?`,
      [shopCode, programCode, customerCode]
    );
    if (!row || row.reward_status !== 'Reward Ready') {
      return res.status(400).json({ ok: false, error: 'Reward is not ready to redeem yet.' });
    }
    const [[dup]] = await conn.query(
      `SELECT id FROM reward_requests WHERE membership_id = ? AND status = 'Pending'`,
      [row.id]
    );
    if (dup) {
      return res.status(400).json({ ok: false, error: 'Reward claim already pending.' });
    }
    const reqCode = await nextCode(conn, 'reward_requests', 'request_code', 'RRQ', 8001);
    await conn.query(
      `INSERT INTO reward_requests (
        request_code, membership_id, shop_id, program_id, customer_id,
        reward_title, status, requested_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?)`,
      [reqCode, row.id, row.shop_id, row.program_id, row.customer_id, row.reward_title, nowDateTimeStr()]
    );
    broadcastEvent({
      type: 'reward_request_created',
      shopCode,
      shopName: row.shop_name,
      programCode,
      programName: row.program_name,
      customerCode,
      customerName: row.customer_name,
      rewardTitle: row.reward_title,
      requestCode: reqCode,
    });
    res.json({ ok: true, requestCode: reqCode });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/reward-requests/:requestCode/approve', requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[rreq]] = await conn.query(
      `SELECT rr.*, p.program_code, p.name AS program_name, p.reward_title, p.reward_type, p.required_stamps,
              s.shop_code, s.name AS shop_name, s.owner_id, o.full_name AS owner_name,
              c.customer_code, c.full_name AS customer_name
       FROM reward_requests rr
       JOIN loyalty_programs p ON p.id = rr.program_id
       JOIN shops s ON s.id = rr.shop_id
       JOIN shop_owners o ON o.id = s.owner_id
       JOIN customers c ON c.id = rr.customer_id
       WHERE rr.request_code = ? FOR UPDATE`,
      [req.params.requestCode]
    );
    if (!rreq || rreq.status !== 'Pending') {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'Reward request already processed.' });
    }
    if (!canAccessShop(req, rreq.shop_code)) {
      await conn.rollback();
      return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
    }

    const [[mem]] = await conn.query(
      'SELECT * FROM customer_memberships WHERE id = ? FOR UPDATE',
      [rreq.membership_id]
    );
    if (!mem || mem.reward_status !== 'Reward Ready') {
      await conn.rollback();
      return res.status(400).json({ ok: false, error: 'Reward unavailable for redemption.' });
    }

    const nowDt = nowDateTimeStr();
    const today = todayDateStr();

    await conn.query(
      `UPDATE reward_requests SET status = 'Redeemed', processed_at = ?, processed_by_owner_id = ?
       WHERE id = ?`,
      [nowDt, rreq.owner_id, rreq.id]
    );

    await conn.query(
      `UPDATE customer_memberships
       SET current_stamps = 0, reward_status = 'In Progress', last_visit_date = ?
       WHERE id = ?`,
      [today, mem.id]
    );

    const redCode = await nextCode(conn, 'reward_redemptions', 'redemption_code', 'RED', 60001);
    await conn.query(
      `INSERT INTO reward_redemptions (
        redemption_code, membership_id, shop_id, program_id, customer_id,
        reward_request_id, reward_name, reward_type, stamps_used, verified_by,
        redeemed_date, redeemed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        redCode,
        mem.id,
        rreq.shop_id,
        rreq.program_id,
        rreq.customer_id,
        rreq.id,
        rreq.reward_title,
        rreq.reward_type,
        rreq.required_stamps,
        rreq.owner_name,
        today,
        nowDt,
      ]
    );

    await conn.commit();
    broadcastEvent({
      type: 'reward_request_approved',
      shopCode: rreq.shop_code,
      shopName: rreq.shop_name,
      programCode: rreq.program_code,
      programName: rreq.program_name,
      customerCode: rreq.customer_code,
      customerName: rreq.customer_name,
      rewardTitle: rreq.reward_title,
    });
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/reward-requests/:requestCode/reject', requireAuth, async (req, res) => {
  try {
    const [[rreq]] = await pool.query(
      `SELECT rr.id, s.shop_code FROM reward_requests rr JOIN shops s ON s.id = rr.shop_id WHERE rr.request_code = ?`,
      [req.params.requestCode]
    );
    if (!rreq) return res.status(404).json({ ok: false, error: 'Reward request not found' });
    if (!canAccessShop(req, rreq.shop_code)) {
      return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
    }
    await pool.query(
      `UPDATE reward_requests SET status = 'Rejected', processed_at = ?
       WHERE request_code = ? AND status = 'Pending'`,
      [nowDateTimeStr(), req.params.requestCode]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.delete('/api/reward-requests/:requestCode', requireAuth, async (req, res) => {
  try {
    const [[rreq]] = await pool.query(
      `SELECT rr.id, s.shop_code FROM reward_requests rr JOIN shops s ON s.id = rr.shop_id WHERE rr.request_code = ?`,
      [req.params.requestCode]
    );
    if (!rreq) return res.status(404).json({ ok: false, error: 'Reward request not found' });
    if (!canAccessShop(req, rreq.shop_code)) {
      return res.status(403).json({ ok: false, error: 'Unauthorized shop access.' });
    }
    await pool.query('DELETE FROM reward_requests WHERE request_code = ?', [
      req.params.requestCode,
    ]);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// ============================================================================
// ADMIN PROFILE, PASSWORD & PLATFORM SETTINGS
// ============================================================================

app.put('/api/admin/profile', requireAdmin, async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    await pool.query('UPDATE admins SET name = ?, email = ?, phone = ? WHERE id = 1', [
      name,
      email,
      phone,
    ]);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.put('/api/admin/password', requireAdmin, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });
    }
    const [[admin]] = await pool.query('SELECT id, password_hash FROM admins WHERE id = 1');
    if (!admin || !verifyPassword(currentPassword, admin.password_hash)) {
      return res.status(400).json({ ok: false, error: 'Current password is incorrect.' });
    }
    await pool.query('UPDATE admins SET password_hash = ? WHERE id = 1', [
      hashPassword(newPassword),
    ]);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.put('/api/platform-settings', requireAdmin, async (req, res) => {
  try {
    const s = req.body;
    await pool.query(
      `INSERT INTO platform_settings (id, platform_name, logo_style, support_email, support_phone, support_address)
       VALUES (1, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         platform_name = VALUES(platform_name),
         logo_style = VALUES(logo_style),
         support_email = VALUES(support_email),
         support_phone = VALUES(support_phone),
         support_address = VALUES(support_address)`,
      [s.platformName, s.logoStyle, s.supportEmail, s.supportPhone, s.supportAddress]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// Serve production Vite build when present (enables single-host deployment on Render/Railway)
const distDir = path.resolve(__dirname, '../dist');
const distIndex = path.join(distDir, 'index.html');
if (fs.existsSync(distIndex)) {
  app.use(express.static(distDir));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(distIndex);
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      service: 'Once More API',
      message: 'Frontend build (dist/index.html) not found. Ensure Render Build Command is: npm install && npm run build',
    });
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Once More API server running on http://0.0.0.0:${PORT}`);
});
