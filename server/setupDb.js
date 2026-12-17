import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { buildRelationalSeedData } from './seedData.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, '../database/schema.sql');

function normalizeDigits(m = '') {
  const d = m.replace(/\D/g, '');
  return d.length > 10 ? d.slice(-10) : d;
}

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export async function setupAndSeedDatabase() {
  const dbName = (process.env.DB_NAME || 'oncemore_db').trim();
  const rawSql = fs.readFileSync(schemaPath, 'utf8');
  const ssl =
    process.env.DB_SSL === 'true'
      ? {
          minVersion: 'TLSv1.2',
          rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
        }
      : undefined;

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    multipleStatements: true,
    dateStrings: true,
    ssl,
  });

  try {
    console.log(`Applying database/schema.sql to MySQL (${dbName})...`);
    const targetSql = rawSql.replace(/`oncemore_db`/g, `\`${dbName}\``);
    try {
      await conn.query(targetSql);
      await conn.query(`USE \`${dbName}\``);
    } catch (schemaErr) {
      // Cloud DBs like Aiven (defaultdb) may forbid CREATE DATABASE; connect directly to existing dbName
      const tableOnlySql = targetSql
        .replace(/CREATE DATABASE[\s\S]*?;\s*/i, '')
        .replace(/USE\s+`[^`]+`;\s*/i, '');
      await conn.query(`USE \`${dbName}\``);
      await conn.query(tableOnlySql);
    }

    const [[{ count: existingShops }]] = await conn.query(
      'SELECT COUNT(*) AS count FROM shops'
    );

    if (existingShops > 0) {
      console.log(`Database "${dbName}" already contains ${existingShops} shops. Skipping seed.`);
      return;
    }

    const seed = buildRelationalSeedData();
    await conn.beginTransaction();

    // 1. Admin & Platform Settings
    await conn.query(
      `INSERT INTO admins (name, email, phone, role, password_hash)
       VALUES (?, ?, ?, ?, ?)`,
      ['Aarav Deshmukh', 'admin@gmail.com', '+91 98200 00101', 'Super Admin', hashPassword('admin123')]
    );

    await conn.query(
      `INSERT INTO platform_settings (id, platform_name, logo_style, support_email, support_phone, support_address)
       VALUES (1, ?, ?, ?, ?, ?)`,
      [
        'Once More',
        'coral',
        'support@oncemore.in',
        '+91 22 4890 2200',
        'Level 8, One BKC, Bandra East, Mumbai 400051',
      ]
    );

    // 2. Shop Owners, Shops, Social Links, Preferences, QR Codes
    const shopIdByCode = {};
    const ownerIdByShopCode = {};

    for (let i = 0; i < seed.shops.length; i++) {
      const s = seed.shops[i];
      const ownerCode = `OWN-${1001 + i}`;
      const [ownerRes] = await conn.query(
        `INSERT INTO shop_owners (owner_code, full_name, mobile, email, password_hash, status)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [ownerCode, s.ownerName, s.ownerMobile, s.ownerEmail, hashPassword('shop123'), s.status]
      );
      const ownerId = ownerRes.insertId;
      ownerIdByShopCode[s.id] = ownerId;

      const [shopRes] = await conn.query(
        `INSERT INTO shops (
          shop_code, owner_id, name, category, description, address, city,
          opening_hours, subscription_plan, status, logo_color, logo_url,
          cover_image_url, registration_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          s.id,
          ownerId,
          s.name,
          s.category,
          s.description || '',
          s.address,
          s.city || 'Mumbai',
          s.openingHours || '08:30 AM – 10:30 PM',
          s.subscriptionPlan || 'Growth',
          s.status,
          s.logoColor || '#F75D3E',
          s.logoUrl || null,
          s.coverImageUrl || null,
          s.registrationDate,
        ]
      );
      const dbShopId = shopRes.insertId;
      shopIdByCode[s.id] = dbShopId;

      await conn.query(
        `INSERT INTO shop_social_links (shop_id, website_url, google_review_url, instagram_url, facebook_url)
         VALUES (?, ?, ?, ?, ?)`,
        [
          dbShopId,
          s.websiteUrl || null,
          s.googleReviewUrl || null,
          s.instagramUrl || null,
          s.facebookUrl || null,
        ]
      );

      await conn.query(
        `INSERT INTO shop_preferences (shop_id) VALUES (?)`,
        [dbShopId]
      );

      const qrToken = crypto.randomBytes(16).toString('hex');
      await conn.query(
        `INSERT INTO shop_qr_codes (shop_id, qr_token, join_path) VALUES (?, ?, ?)`,
        [dbShopId, qrToken, `/join/${qrToken}`]
      );
    }

    // 3. Loyalty Programs & Wallet Card Designs
    const programIdByCode = {};
    for (const p of seed.programs) {
      const dbShopId = shopIdByCode[p.shopId];
      const [progRes] = await conn.query(
        `INSERT INTO loyalty_programs (
          program_code, shop_id, name, description, required_stamps,
          reward_title, reward_description, reward_type, reward_value,
          min_purchase_amount, earning_rules, program_image_url, status, created_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id,
          dbShopId,
          p.name,
          p.description,
          p.requiredStamps,
          p.rewardTitle || p.rewardName,
          p.rewardDescription || null,
          p.rewardType,
          p.rewardValue || null,
          p.minPurchaseAmount || 0,
          p.earningRules || null,
          p.programImageUrl || null,
          p.status,
          p.createdAt,
        ]
      );
      const dbProgId = progRes.insertId;
      programIdByCode[p.id] = dbProgId;

      const d = p.cardDesign || {};
      await conn.query(
        `INSERT INTO wallet_card_designs (
          program_id, card_title, theme_key, bg_color, gradient_end, use_gradient,
          primary_text_color, secondary_text_color, border_style, corner_radius,
          font_style, stamp_icon, stamp_active_color, stamp_inactive_color, bg_image_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          dbProgId,
          d.cardTitle || `${p.name} Pass`,
          d.themeKey || 'sunset-gradient',
          d.bgColor || '#F75D3E',
          d.gradientEnd || '#FB923C',
          d.useGradient ? 1 : 0,
          d.primaryTextColor || '#FFFFFF',
          d.secondaryTextColor || '#FFF7ED',
          d.borderStyle || 'none',
          d.cornerRadius || 'rounded-2xl',
          d.fontStyle || 'modern',
          d.stampIcon || 'stamp',
          d.stampActiveColor || '#111317',
          d.stampInactiveColor || 'rgba(255,255,255,0.24)',
          d.bgImageUrl || null,
        ]
      );
    }

    // 4. Customers
    const customerIdByCode = {};
    for (const c of seed.customers) {
      const [custRes] = await conn.query(
        `INSERT INTO customers (customer_code, full_name, mobile, mobile_digits, email, status, registration_date)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          c.id,
          c.name,
          c.mobile,
          normalizeDigits(c.mobile),
          c.email || null,
          c.status,
          c.registrationDate,
        ]
      );
      customerIdByCode[c.id] = custRes.insertId;
    }

    // 5. Memberships
    const membershipIdByCode = {};
    for (const m of seed.memberships) {
      const [memRes] = await conn.query(
        `INSERT INTO customer_memberships (
          membership_code, customer_id, shop_id, program_id, enrollment_date,
          current_stamps, total_visits, last_visit_date, reward_status, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          m.id,
          customerIdByCode[m.customerId],
          shopIdByCode[m.shopId],
          programIdByCode[m.programId],
          m.enrollmentDate,
          m.currentStamps,
          m.totalVisits,
          m.lastVisitDate,
          m.rewardStatus,
          m.isActive ? 1 : 0,
        ]
      );
      membershipIdByCode[m.id] = memRes.insertId;
    }

    // 6. Stamp Requests
    for (const sr of seed.stampRequests) {
      await conn.query(
        `INSERT INTO stamp_requests (
          request_code, membership_id, shop_id, program_id, customer_id,
          stamps_requested, bill_amount, note, status, requested_at, processed_at, processed_by_owner_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sr.id,
          membershipIdByCode[sr.membershipId],
          shopIdByCode[sr.shopId],
          programIdByCode[sr.programId],
          customerIdByCode[sr.customerId],
          sr.stampsRequested,
          sr.billAmount || 0,
          sr.note || null,
          sr.status,
          sr.requestedAt.replace('T', ' '),
          sr.processedAt ? sr.processedAt.replace('T', ' ') : null,
          sr.status === 'Pending' ? null : ownerIdByShopCode[sr.shopId],
        ]
      );
    }

    // 7. Stamp Transactions
    for (const st of seed.stampTransactions) {
      await conn.query(
        `INSERT INTO stamp_transactions (
          transaction_code, membership_id, shop_id, program_id, customer_id,
          stamps_issued, note, issued_by, issued_date, issued_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          st.id,
          membershipIdByCode[st.membershipId],
          shopIdByCode[st.shopId],
          programIdByCode[st.programId],
          customerIdByCode[st.customerId],
          st.stampsIssued,
          st.note || null,
          st.issuedBy,
          st.date,
          st.timestamp.replace('T', ' '),
        ]
      );
    }

    // 8. Reward Requests
    for (const rr of seed.rewardRequests) {
      await conn.query(
        `INSERT INTO reward_requests (
          request_code, membership_id, shop_id, program_id, customer_id,
          reward_title, status, requested_at, processed_at, processed_by_owner_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          rr.id,
          membershipIdByCode[rr.membershipId],
          shopIdByCode[rr.shopId],
          programIdByCode[rr.programId],
          customerIdByCode[rr.customerId],
          rr.rewardTitle,
          rr.status,
          rr.requestedAt.replace('T', ' '),
          rr.processedAt ? rr.processedAt.replace('T', ' ') : null,
          rr.status === 'Pending' ? null : ownerIdByShopCode[rr.shopId],
        ]
      );
    }

    // 9. Reward Redemptions
    for (const red of seed.rewardRedemptions) {
      await conn.query(
        `INSERT INTO reward_redemptions (
          redemption_code, membership_id, shop_id, program_id, customer_id,
          reward_name, reward_type, stamps_used, verified_by, redeemed_date, redeemed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          red.id,
          membershipIdByCode[red.membershipId],
          shopIdByCode[red.shopId],
          programIdByCode[red.programId],
          customerIdByCode[red.customerId],
          red.rewardName,
          red.rewardType,
          red.stampsUsed,
          red.verifiedBy,
          red.date,
          red.timestamp.replace('T', ' '),
        ]
      );
    }

    await conn.commit();
    console.log(`Seeded "${dbName}" successfully across all 15 normalized tables!`);
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    await conn.end();
  }
}

if (process.argv[1] && process.argv[1].endsWith('setupDb.js')) {
  setupAndSeedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Database setup failed:', err.message);
      process.exit(1);
    });
}
