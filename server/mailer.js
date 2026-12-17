import nodemailer from 'nodemailer';

let cachedTestTransporter = null;

function parseSender(rawFrom, fallbackEmail = 'no-reply@oncemore.in') {
  const raw = (rawFrom || '').trim();
  const match = raw.match(/^(?:"?([^"]*)"?\s*)?<([^>]+)>$/);
  if (match) {
    return {
      name: (match[1] || 'Once More').trim() || 'Once More',
      email: match[2].trim(),
    };
  }
  if (raw.includes('@')) {
    return { name: 'Once More', email: raw };
  }
  return { name: 'Once More', email: fallbackEmail };
}

function buildOtpTemplate({ ownerName, shopName, otp }) {
  const subject = `Your Once More Login OTP: ${otp}`;
  const text = `Hello ${ownerName},\n\nYour One-Time Password (OTP) to sign in to ${shopName} on Once More is: ${otp}\n\nThis code expires in 5 minutes.\n\nIf you did not request this code, please ignore this email.`;
  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 16px; background: #ffffff;">
      <div style="display: inline-block; padding: 6px 12px; border-radius: 999px; background: #FFF1EE; color: #F75D3E; font-weight: 700; font-size: 12px;">Once More • Shopkeeper Login</div>
      <h2 style="margin: 16px 0 8px; color: #111317; font-size: 20px;">Verify Your Sign-In</h2>
      <p style="margin: 0 0 18px; color: #4b5563; font-size: 14px; line-height: 1.5;">
        Hello <strong>${ownerName}</strong>, use the OTP below to access your <strong>${shopName}</strong> dashboard:
      </p>
      <div style="text-align: center; padding: 18px; border-radius: 12px; background: #111317; color: #ffffff; font-size: 32px; font-weight: 800; letter-spacing: 8px; margin-bottom: 18px;">
        ${otp}
      </div>
      <p style="margin: 0; color: #6b7280; font-size: 12px;">
        This OTP is valid for <strong>5 minutes</strong>. Never share it with anyone.
      </p>
    </div>
  `;
  return { subject, text, html };
}

async function sendViaGmailWebhook({ webhookUrl, webhookSecret, to, subject, text, html }) {
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    redirect: 'follow',
    body: JSON.stringify({
      secret: webhookSecret || '',
      to,
      subject,
      text,
      html,
      senderName: 'Once More',
    }),
  });
  const rawText = await res.text();
  let data = {};
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error(
      `Gmail webhook returned invalid response (${res.status}). Ensure Apps Script is deployed as Web App with "Who has access: Anyone".`
    );
  }
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Gmail webhook error (${res.status})`);
  }
  return { messageId: 'gmail-webhook', previewUrl: null, isTestInbox: false };
}

async function sendViaBrevoApi({ apiKey, sender, to, ownerName, subject, text, html }) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to, name: ownerName }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Brevo API error (${res.status})`);
  }
  return { messageId: data.messageId || 'brevo-http', previewUrl: null, isTestInbox: false };
}

async function sendViaResendApi({ apiKey, fromHeader, to, subject, text, html }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from: fromHeader,
      to: [to],
      subject,
      html,
      text,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Resend API error (${res.status})`);
  }
  return { messageId: data.id || 'resend-http', previewUrl: null, isTestInbox: false };
}

async function getTransporter() {
  const host = (process.env.SMTP_HOST || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const port = Number((process.env.SMTP_PORT || '587').trim());

  if (host && user && pass) {
    return {
      isTestInbox: false,
      transporter: nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        family: 4,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        auth: {
          user,
          pass,
        },
      }),
    };
  }

  if (!cachedTestTransporter) {
    const testAccount = await nodemailer.createTestAccount();
    cachedTestTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      family: 4,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }

  return {
    isTestInbox: true,
    transporter: cachedTestTransporter,
  };
}

export async function sendShopkeeperOtpEmail({ to, ownerName, shopName, otp }) {
  const { subject, text, html } = buildOtpTemplate({ ownerName, shopName, otp });
  const rawFrom = (process.env.SMTP_FROM || '').trim();
  const sender = parseSender(rawFrom);
  const fromHeader = rawFrom || `"Once More" <${sender.email}>`;

  // 1. Prefer HTTPS Email APIs / Webhooks (works on Render Free where outbound SMTP ports 25/465/587 are blocked)
  const gmailWebhookUrl = (process.env.GMAIL_WEBHOOK_URL || '').trim();
  if (gmailWebhookUrl) {
    const gmailWebhookSecret = (process.env.GMAIL_WEBHOOK_SECRET || '').trim();
    return sendViaGmailWebhook({
      webhookUrl: gmailWebhookUrl,
      webhookSecret: gmailWebhookSecret,
      to,
      subject,
      text,
      html,
    });
  }

  const brevoApiKey = (process.env.BREVO_API_KEY || '').trim();
  if (brevoApiKey) {
    return sendViaBrevoApi({ apiKey: brevoApiKey, sender, to, ownerName, subject, text, html });
  }

  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendApiKey) {
    return sendViaResendApi({ apiKey: resendApiKey, fromHeader, to, subject, text, html });
  }

  // 2. Fallback to Nodemailer SMTP (local dev or non-restricted hosts)
  const { transporter, isTestInbox } = await getTransporter();
  try {
    const info = await transporter.sendMail({
      from: fromHeader,
      to,
      subject,
      text,
      html,
    });

    const previewUrl = isTestInbox ? nodemailer.getTestMessageUrl(info) : null;
    if (previewUrl) {
      console.log(`[OTP Email Preview for ${to}]: ${previewUrl}`);
    }
    return {
      messageId: info.messageId,
      previewUrl,
      isTestInbox,
    };
  } catch (err) {
    if (/timeout/i.test(err.message)) {
      throw new Error(
        `${err.message}. Note: Render Free tier blocks outbound SMTP ports (587/465). Set BREVO_API_KEY or RESEND_API_KEY in Render Environment Variables to send emails over HTTPS (port 443).`
      );
    }
    throw err;
  }
}
