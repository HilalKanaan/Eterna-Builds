import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import {
  COUNTRY_LABELS,
  PROJECT_TYPE_LABELS,
  SERVICE_LABELS,
  escapeHtml,
  normalizePhone,
  parseContact,
  type ContactPayload,
} from "@/lib/contact";

// ─── Email template ───────────────────────────────────────────────────────────

function buildEmailHtml(data: ContactPayload): string {
  const country = COUNTRY_LABELS[data.country];
  const projectType = PROJECT_TYPE_LABELS[data.projectType];
  const servicesHtml = data.services
    .map((s) => `<li style="margin-bottom:6px;font-size:13px;color:#2c2c2c;">${SERVICE_LABELS[s]}</li>`)
    .join("");

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background:#f0efeb;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0efeb;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0"
          style="background:#ffffff;border-radius:4px;overflow:hidden;max-width:600px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="background:#143531;padding:36px 40px;">
              <p style="margin:0;font-size:22px;font-weight:700;color:#f7f9f9;letter-spacing:0.08em;text-transform:uppercase;">
                Eterna Builds
              </p>
              <p style="margin:6px 0 0;font-size:11px;color:#85BB9C;letter-spacing:0.25em;text-transform:uppercase;">
                Spaces that Understand you
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 40px 32px;">
              <p style="margin:0 0 20px;font-size:16px;color:#2c2c2c;line-height:1.6;">
                Dear ${escapeHtml(data.name)},
              </p>
              <p style="margin:0 0 24px;font-size:15px;color:#4a4a4a;line-height:1.75;">
                Thank you for contacting Eterna Builds. We have received your project enquiry
                and a member of our team will reach out to you within 1–2 business days to
                discuss your requirements in detail.
              </p>

              <!-- Summary box -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="background:#f7f9f9;border-left:3px solid #143531;border-radius:2px;margin:0 0 28px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 16px;font-size:10px;color:#85BB9C;letter-spacing:0.3em;text-transform:uppercase;font-weight:600;">
                      Enquiry Summary
                    </p>
                    <table cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td style="padding:5px 0;font-size:13px;color:#6b6b6b;width:130px;vertical-align:top;">Country</td>
                        <td style="padding:5px 0;font-size:13px;color:#2c2c2c;font-weight:600;">${country}</td>
                      </tr>
                      <tr>
                        <td style="padding:5px 0;font-size:13px;color:#6b6b6b;vertical-align:top;">Project Type</td>
                        <td style="padding:5px 0;font-size:13px;color:#2c2c2c;font-weight:600;">${projectType}</td>
                      </tr>
                      <tr>
                        <td style="padding:5px 0;font-size:13px;color:#6b6b6b;vertical-align:top;">Services</td>
                        <td style="padding:5px 0;">
                          <ul style="margin:0;padding:0 0 0 16px;">${servicesHtml}</ul>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 20px;font-size:15px;color:#4a4a4a;line-height:1.75;">
                We look forward to understanding your vision and delivering a space that
                exceeds your expectations — on time, on budget, and built to last.
              </p>
              <p style="margin:0;font-size:15px;color:#4a4a4a;line-height:1.75;">
                Warm regards,<br />
                <strong style="color:#143531;">The Eterna Builds Team</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f0efeb;padding:22px 40px;border-top:1px solid #e4e3df;">
              <p style="margin:0 0 6px;font-size:12px;color:#8a8a8a;">
                Lebanon: +961 3 665 002 &nbsp;·&nbsp; Saudi Arabia: +966 507 515 273
              </p>
              <p style="margin:0;font-size:12px;color:#8a8a8a;">
                <a href="mailto:info@eterna-builds.com"
                  style="color:#143531;text-decoration:none;">info@eterna-builds.com</a>
                &nbsp;·&nbsp;
                <a href="https://www.instagram.com/eterna.builds/"
                  style="color:#143531;text-decoration:none;">@eterna.builds</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ─── Owner notification email ─────────────────────────────────────────────────

function buildOwnerEmailHtml(data: ContactPayload): string {
  const country = COUNTRY_LABELS[data.country];
  const projectType = PROJECT_TYPE_LABELS[data.projectType];
  const servicesHtml = data.services
    .map((s) => `<li style="margin-bottom:6px;font-size:14px;color:#2c2c2c;">${SERVICE_LABELS[s]}</li>`)
    .join("");

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background:#f0efeb;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0efeb;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0"
          style="background:#ffffff;border-radius:4px;overflow:hidden;max-width:600px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="background:#143531;padding:28px 40px;">
              <p style="margin:0;font-size:18px;font-weight:700;color:#f7f9f9;letter-spacing:0.08em;text-transform:uppercase;">
                New Enquiry Received
              </p>
              <p style="margin:6px 0 0;font-size:11px;color:#85BB9C;letter-spacing:0.2em;text-transform:uppercase;">
                Eterna Builds Website
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 40px 28px;">
              <p style="margin:0 0 20px;font-size:15px;color:#4a4a4a;line-height:1.7;">
                A new project enquiry has been submitted through the website.
              </p>

              <!-- Contact details -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="background:#f7f9f9;border-left:3px solid #85BB9C;border-radius:2px;margin:0 0 24px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 14px;font-size:10px;color:#85BB9C;letter-spacing:0.3em;text-transform:uppercase;font-weight:600;">
                      Contact Details
                    </p>
                    <table cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td style="padding:5px 0;font-size:13px;color:#6b6b6b;width:100px;vertical-align:top;">Name</td>
                        <td style="padding:5px 0;font-size:14px;color:#2c2c2c;font-weight:600;">${escapeHtml(data.name)}</td>
                      </tr>
                      <tr>
                        <td style="padding:5px 0;font-size:13px;color:#6b6b6b;vertical-align:top;">Email</td>
                        <td style="padding:5px 0;font-size:14px;color:#2c2c2c;">
                          <a href="mailto:${escapeHtml(data.email)}" style="color:#143531;text-decoration:none;">${escapeHtml(data.email)}</a>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:5px 0;font-size:13px;color:#6b6b6b;vertical-align:top;">Phone</td>
                        <td style="padding:5px 0;font-size:14px;color:#2c2c2c;">
                          <a href="tel:+${normalizePhone(data.phone, data.country)}" style="color:#143531;text-decoration:none;">${escapeHtml(data.phone)}</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Project details -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="background:#f7f9f9;border-left:3px solid #143531;border-radius:2px;margin:0 0 24px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 14px;font-size:10px;color:#85BB9C;letter-spacing:0.3em;text-transform:uppercase;font-weight:600;">
                      Project Details
                    </p>
                    <table cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td style="padding:5px 0;font-size:13px;color:#6b6b6b;width:100px;vertical-align:top;">Country</td>
                        <td style="padding:5px 0;font-size:14px;color:#2c2c2c;font-weight:600;">${country}</td>
                      </tr>
                      <tr>
                        <td style="padding:5px 0;font-size:13px;color:#6b6b6b;vertical-align:top;">Project Type</td>
                        <td style="padding:5px 0;font-size:14px;color:#2c2c2c;font-weight:600;">${projectType}</td>
                      </tr>
                      <tr>
                        <td style="padding:5px 0;font-size:13px;color:#6b6b6b;vertical-align:top;">Services</td>
                        <td style="padding:5px 0;">
                          <ul style="margin:0;padding:0 0 0 16px;">${servicesHtml}</ul>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ─── Owner WhatsApp notification ──────────────────────────────────────────────
// WhatsApp only ever goes to the company's own number. Messaging the number a
// visitor typed would let anyone send messages from the business account.

function buildOwnerWhatsAppMessage(data: ContactPayload): string {
  const services = data.services.map((s) => SERVICE_LABELS[s]).join(", ");
  return (
    `New website enquiry\n\n` +
    `Name: ${data.name}\n` +
    `Phone: +${normalizePhone(data.phone, data.country)}\n` +
    `Email: ${data.email}\n` +
    `Country: ${COUNTRY_LABELS[data.country]}\n` +
    `Project: ${PROJECT_TYPE_LABELS[data.projectType]}\n` +
    `Services: ${services}`
  );
}

// ─── Abuse protection ─────────────────────────────────────────────────────────

// Best-effort limit per IP. Serverless instances do not share memory, so this
// slows a flood down rather than stopping it outright; Turnstile is the real gate.
const RATE_LIMIT = { max: 8, windowMs: 10 * 60 * 1000 };
const hits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (times.every((t) => now - t >= RATE_LIMIT.windowMs)) hits.delete(key);
    }
  }
  return recent.length > RATE_LIMIT.max;
}

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

// Browsers always send Origin on a cross-site POST; it must be this site.
function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

async function verifyTurnstile(token: unknown, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true; // not configured yet
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// ─── Route handler ────────────────────────────────────────────────────────────

const FROM = "Eterna Builds <info@eterna-builds.com>";
const CONTACT_DIRECTLY =
  "Please try again, or contact us directly on +961 3 665 002 or info@eterna-builds.com.";

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return error("Forbidden.", 403);

  const ip = clientIp(req);
  if (isRateLimited(ip)) {
    return error("Too many enquiries from this connection. Please try again later.", 429);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return error("Invalid request body.", 400);
  }

  // Honeypot: a field hidden from people. Bots that fill it get a quiet "success".
  if (body && typeof body === "object" && typeof body.website === "string" && body.website) {
    return NextResponse.json({ success: true }, { status: 200 });
  }

  const parsed = parseContact(body);
  if ("error" in parsed) return error(parsed.error, 422);
  const data = parsed.data;

  if (!(await verifyTurnstile(body.turnstileToken, ip))) {
    return error("Could not verify that you are human. Please try again.", 403);
  }

  const apiKey = process.env.RESEND_API_KEY;
  const ownerEmail = process.env.CONTACT_OWNER_EMAIL;
  if (!apiKey || !ownerEmail) {
    console.error("Contact form is not configured: set RESEND_API_KEY and CONTACT_OWNER_EMAIL.");
    return error(`We could not send your enquiry. ${CONTACT_DIRECTLY}`, 503);
  }
  const resend = new Resend(apiKey);

  // 1. The lead reaching the company is what matters: if it fails, the visitor
  //    must know, and the lead is logged so it can be recovered from the logs.
  let ownerOk = false;
  try {
    const result = await resend.emails.send({
      from: FROM,
      replyTo: data.email,
      to: ownerEmail,
      subject: `New Enquiry from ${data.name} — ${COUNTRY_LABELS[data.country]}`,
      html: buildOwnerEmailHtml(data),
    });
    ownerOk = !result.error;
    if (result.error) console.error("Owner email failed:", result.error);
  } catch (err) {
    console.error("Owner email failed:", err);
  }
  if (!ownerOk) {
    console.error("Undelivered lead:", JSON.stringify(data));
    return error(`We could not send your enquiry. ${CONTACT_DIRECTLY}`, 502);
  }

  // 2. Courtesy messages. Their failure does not lose the lead.
  const extras: Promise<unknown>[] = [
    resend.emails
      .send({
        from: FROM,
        to: data.email,
        subject: "We've received your enquiry — Eterna Builds",
        html: buildEmailHtml(data),
      })
      .then((r) => {
        if (r.error) console.warn("Confirmation email failed:", r.error);
      }),
  ];

  const { ULTRAMSG_INSTANCE_ID, ULTRAMSG_TOKEN, CONTACT_OWNER_WHATSAPP } = process.env;
  if (ULTRAMSG_INSTANCE_ID && ULTRAMSG_TOKEN && CONTACT_OWNER_WHATSAPP) {
    extras.push(
      fetch(`https://api.ultramsg.com/${ULTRAMSG_INSTANCE_ID}/messages/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: ULTRAMSG_TOKEN,
          to: CONTACT_OWNER_WHATSAPP,
          body: buildOwnerWhatsAppMessage(data),
        }),
      }).then((r) => {
        if (!r.ok) console.warn("Owner WhatsApp failed:", r.status);
      })
    );
  }

  const results = await Promise.allSettled(extras);
  for (const r of results) {
    if (r.status === "rejected") console.warn("Courtesy message failed:", r.reason);
  }

  return NextResponse.json({ success: true }, { status: 200 });
}
