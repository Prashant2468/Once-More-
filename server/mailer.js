import nodemailer from 'nodemailer';

let cachedTestTransporter = null;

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
  const { transporter, isTestInbox } = await getTransporter();
  const from = process.env.SMTP_FROM || '"Once More" <no-reply@oncemore.in>';

  const info = await transporter.sendMail({
    from,
    to,
    subject: `Your Once More Login OTP: ${otp}`,
    text: `Hello ${ownerName},\n\nYour One-Time Password (OTP) to sign in to ${shopName} on Once More is: ${otp}\n\nThis code expires in 5 minutes.\n\nIf you did not request this code, please ignore this email.`,
    html: `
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
    `,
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
}
