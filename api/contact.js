import nodemailer from "nodemailer";

const OWNER_EMAIL = "sheikh.developer77@gmail.com";
const ADMIN_EMAILS = ["sheikh.developer77@gmail.com", "lfsm.sheikhhuzaif122@gmail.com"];
const BRAND = "Sheikh Huzaifa Portfolio | Web Developer";
const MAX_MESSAGE_LENGTH = 1200;

function respond(res, status, payload) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  return res.status(status).json(payload);
}

function clean(value, maxLength) {
  return String(value ?? "").trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, maxLength);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function logSmtpError(event, error, smtpUser, smtpPass) {
  let message = String(error?.message || "Unknown SMTP error");
  for (const secret of [smtpUser, smtpPass]) {
    if (secret) message = message.replaceAll(secret, "[redacted]");
  }
  console.error("Contact email delivery failed", {
    event,
    code: error?.code || "UNKNOWN",
    message
  });
}

function emailShell(preheader, content) {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f2f4f3;font-family:Arial,Helvetica,sans-serif;color:#171a18">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f2f4f3;padding:32px 12px"><tr><td align="center">
      <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #e1e7e3;border-radius:14px;overflow:hidden">
        <tr><td style="padding:25px 30px;background:#101412;border-bottom:4px solid #5cc184"><div style="font-size:13px;letter-spacing:1.2px;font-weight:700;color:#fff">SHEIKH HUZAIFA <span style="color:#5cc184">·</span> WEB DEVELOPER</div><div style="margin-top:7px;font-size:12px;color:#aeb8b1">Portfolio contact</div></td></tr>
        <tr><td style="padding:30px">${content}</td></tr>
        <tr><td style="padding:18px 30px;background:#f7f9f8;border-top:1px solid #e6ebe8;font-size:12px;line-height:1.7;color:#6b746e">Sheikh Huzaifa · Web Developer<br/><a href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=${encodeURIComponent(OWNER_EMAIL)}" style="color:#287346;text-decoration:none">${OWNER_EMAIL}</a></td></tr>
      </table>
      <div style="padding:16px 8px;font-size:11px;color:#7b837e">Thank you for getting in touch.</div>
    </td></tr></table>
  </body></html>`;
}

function ownerEmailHtml(data) {
  const rows = [
    ["Name", data.name], ["Email", data.email], ["Phone / WhatsApp", data.phone || "Not provided"], ["Selected package", data.package]
  ].map(([label, value]) => `<tr><td style="padding:10px 12px;border-bottom:1px solid #e8ece9;color:#68716b;font-size:13px;width:150px">${label}</td><td style="padding:10px 12px;border-bottom:1px solid #e8ece9;color:#202622;font-size:14px;word-break:break-word">${escapeHtml(value)}</td></tr>`).join("");
  const message = escapeHtml(data.message).replace(/\n/g, "<br>");
  const content = `<div style="font-size:11px;letter-spacing:1.3px;color:#27804a;font-weight:700">NEW WEBSITE INQUIRY</div>
    <h1 style="margin:10px 0 8px;font-size:25px;line-height:1.25;color:#171a18">A new contact form was submitted</h1>
    <p style="margin:0 0 22px;font-size:14px;line-height:1.65;color:#5e6861">Here are the complete details provided on your portfolio.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e8ece9;border-collapse:collapse">${rows}</table>
    <h2 style="margin:25px 0 9px;font-size:15px;color:#202622">Project details</h2>
    <div style="padding:16px;background:#f5f8f6;border-left:3px solid #5cc184;border-radius:4px;font-size:14px;line-height:1.75;color:#303832">${message}</div>
    <p style="margin:22px 0 0"><a href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=${encodeURIComponent(data.email)}&amp;su=${encodeURIComponent("Re: Sheikh Huzaifa Portfolio inquiry")}" style="display:inline-block;padding:12px 18px;background:#5cc184;border-radius:6px;color:#102016;text-decoration:none;font-weight:700;font-size:13px">Reply to ${escapeHtml(data.name)}</a></p>`;
  return emailShell("New contact inquiry with the full form details.", content);
}

function thankYouEmailHtml(name) {
  const content = `<div style="font-size:11px;letter-spacing:1.3px;color:#27804a;font-weight:700">MESSAGE RECEIVED</div>
    <h1 style="margin:10px 0 14px;font-size:28px;line-height:1.2;color:#171a18">Thanks for reaching out, ${escapeHtml(name)}.</h1>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.8;color:#4f5a53">Your project message has been received. I’ll review the details and get back to you as soon as possible.</p>
    <div style="margin:22px 0;padding:16px 18px;background:#f1f8f3;border:1px solid #d8eddf;border-radius:8px;font-size:14px;line-height:1.7;color:#34453a"><strong style="color:#287346">What happens next?</strong><br/>I’ll look over your requirements and reply using the email address you provided.</div>
    <p style="margin:0;font-size:14px;line-height:1.7;color:#566159">Regards,<br/><strong style="color:#202622">Sheikh Huzaifa</strong><br/>Web Developer</p>`;
  return emailShell("Thank you for contacting Sheikh Huzaifa. Your message has been received.", content);
}

export default async function handler(req, res) {
  res.setHeader("Allow", "POST");
  if (req.method !== "POST") return respond(res, 405, { success: false, message: "Use POST to send this form." });

  let input = req.body || {};
  if (typeof input === "string") {
    try { input = JSON.parse(input); } catch { return respond(res, 400, { success: false, message: "Invalid form data." }); }
  }
  // Treat a filled honeypot as invalid; never display a false success response.
  if (clean(input.contact_middle_name_8f1d, 200)) return respond(res, 400, { success: false, message: "Please reload the contact form and try again." });

  const data = {
    name: clean(input.name, 120),
    email: clean(input.email, 254).toLowerCase(),
    phone: clean(input.phone, 40),
    package: clean(input.package, 80),
    message: clean(input.message, MAX_MESSAGE_LENGTH)
  };
  if (data.name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || !data.package || data.message.length < 10) {
    return respond(res, 400, { success: false, message: "Please provide a valid name, email, package, and project message." });
  }

  const smtpUser = String(process.env.SMTP_USER || "").trim();
  // Google displays App Passwords in groups; ignore spaces if pasted that way.
  const smtpPass = String(process.env.SMTP_PASS || "").replace(/\s+/g, "");
  if (!smtpUser || !smtpPass) {
    return respond(res, 503, { success: false, message: "Email delivery is not configured yet. Please use the direct email or WhatsApp options below." });
  }

  const port = Number(process.env.SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    auth: { user: smtpUser, pass: smtpPass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
  const from = { name: BRAND, address: smtpUser };
  const owner = ADMIN_EMAILS;
  const subjectOwner = "Sheikh Huzaifa Portfolio | Web Developer — New Contact Inquiry";
  const subjectClient = "Sheikh Huzaifa Portfolio | Web Developer — Thank You";
  const plainOwner = ["New portfolio contact inquiry", "", `Name: ${data.name}`, `Email: ${data.email}`, `Phone / WhatsApp: ${data.phone || "Not provided"}`, `Package: ${data.package}`, "", "Project details:", data.message].join("\n");
  const plainClient = `Hi ${data.name},\n\nThank you for contacting Sheikh Huzaifa Portfolio. Your message has been received, and I’ll review your project details and reply as soon as possible.\n\nRegards,\nSheikh Huzaifa\nWeb Developer\n${OWNER_EMAIL}`;

  try {
    const results = await Promise.allSettled([
      ...owner.map((recipient) => transporter.sendMail({ from, to: recipient, replyTo: data.email, subject: subjectOwner, text: plainOwner, html: ownerEmailHtml(data) })),
      transporter.sendMail({ from, to: data.email, replyTo: OWNER_EMAIL, subject: subjectClient, text: plainClient, html: thankYouEmailHtml(data.name) })
    ]);
    await transporter.close();
    const adminResults = results.slice(0, owner.length);
    const clientResult = results[owner.length];
    const ownerSent = adminResults.every((result, index) =>
      result.status === "fulfilled" && result.value.accepted.some((address) => address.toLowerCase() === owner[index].toLowerCase())
    );
    const clientSent = clientResult.status === "fulfilled" &&
      clientResult.value.accepted.some((address) => address.toLowerCase() === data.email);
    if (!ownerSent) {
      adminResults.forEach((result, index) => {
        if (result.status === "rejected") logSmtpError(`admin-notification-${index + 1}`, result.reason, smtpUser, smtpPass);
        else if (!result.value.accepted.some((address) => address.toLowerCase() === owner[index].toLowerCase())) {
          logSmtpError(`admin-notification-${index + 1}`, new Error("SMTP did not accept the admin recipient."), smtpUser, smtpPass);
        }
      });
      return respond(res, 502, { success: false, message: "The contact email could not be delivered. Please try again or use the direct email or WhatsApp options below." });
    }
    if (!clientSent) {
      if (clientResult.status === "rejected") logSmtpError("visitor-confirmation", clientResult.reason, smtpUser, smtpPass);
      else logSmtpError("visitor-confirmation", new Error("SMTP did not accept the visitor recipient."), smtpUser, smtpPass);
    }
    return respond(res, 200, { success: true, ownerEmailSent: true, clientThankYouSent: clientSent, whatsappNotified: false });
  } catch (error) {
    logSmtpError("transport", error, smtpUser, smtpPass);
    transporter.close();
    return respond(res, 502, { success: false, message: "Email delivery failed. Please use the direct email or WhatsApp options below." });
  }
}
