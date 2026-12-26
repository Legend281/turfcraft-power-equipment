import { formatMoney } from "@/lib/utils";
import { getSiteUrl } from "@/lib/seo/metadata";

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapLayout(title: string, bodyHtml: string): string {
  const siteUrl = getSiteUrl();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#F7F8F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#171C19;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#FFFFFF;border:1px solid #DDE4DD;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background:#171C19;padding:24px 32px;border-bottom:3px solid #A5C76A;">
              <span style="color:#FFFFFF;font-size:18px;font-weight:700;letter-spacing:0.4px;">TURFCRAFT POWER EQUIPMENT</span>
              <span style="display:block;color:#A5C76A;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:1px;margin-top:4px;">Mow More. Spend Less!</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#F7F8F5;padding:20px 32px;border-top:1px solid #DDE4DD;font-size:12px;color:#58605B;">
              <p style="margin:0;">TurfCraft Power Equipment · Commercial Mowers, OEM Parts &amp; Engines</p>
              <p style="margin:6px 0 0;"><a href="${siteUrl}" style="color:#173F2B;text-decoration:none;font-weight:600;">${siteUrl}</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export interface OrderEmailLineItem {
  title: string;
  sku: string;
  quantity: number;
  lineTotalCents: number;
}

function renderOrderLinesHtml(items: OrderEmailLineItem[]): string {
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin:16px 0;border:1px solid #DDE4DD;">
    <thead>
      <tr style="background:#F7F8F5;">
        <th align="left" style="padding:10px 12px;font-size:11px;text-transform:uppercase;color:#58605B;border-bottom:1px solid #DDE4DD;">Item</th>
        <th align="center" style="padding:10px 8px;font-size:11px;text-transform:uppercase;color:#58605B;border-bottom:1px solid #DDE4DD;">Qty</th>
        <th align="right" style="padding:10px 12px;font-size:11px;text-transform:uppercase;color:#58605B;border-bottom:1px solid #DDE4DD;">Total</th>
      </tr>
    </thead>
    <tbody>
      ${items
        .map(
          (i) => `<tr>
            <td style="padding:10px 12px;font-size:13px;border-bottom:1px solid #DDE4DD;">
              <strong>${escapeHtml(i.title)}</strong><br/>
              <span style="font-size:11px;color:#58605B;font-family:monospace;">SKU: ${escapeHtml(i.sku)}</span>
            </td>
            <td align="center" style="padding:10px 8px;font-size:13px;border-bottom:1px solid #DDE4DD;">${i.quantity}</td>
            <td align="right" style="padding:10px 12px;font-size:13px;font-family:monospace;border-bottom:1px solid #DDE4DD;">${formatMoney(i.lineTotalCents)}</td>
          </tr>`
        )
        .join("")}
    </tbody>
  </table>`;
}

export function buildWelcomeEmail(input: {
  customerName: string;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const subject = "Welcome to TurfCraft Power Equipment";
  const html = wrapLayout(
    subject,
    `<h1 style="margin:0 0 12px;font-size:22px;color:#171C19;">Welcome, ${escapeHtml(input.customerName || "Valued Customer")}!</h1>
    <p style="font-size:14px;line-height:1.6;color:#58605B;">Your TurfCraft Power Equipment account is ready. You can save shipping addresses, track OEM parts &amp; mower orders, and manage your equipment wishlist anytime.</p>
    <p style="margin:24px 0 0;"><a href="${siteUrl}/account" style="display:inline-block;background:#173F2B;color:#FFFFFF;padding:12px 20px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600;">Open My Account</a></p>`
  );
  const text = `Welcome to TurfCraft Power Equipment, ${input.customerName}!\n\nManage your account and orders at: ${siteUrl}/account`;
  return { subject, html, text };
}

export function buildPasswordResetEmail(input: {
  resetUrl: string;
}): RenderedEmail {
  const subject = "Reset Your TurfCraft Power Equipment Password";
  const html = wrapLayout(
    subject,
    `<h1 style="margin:0 0 12px;font-size:22px;color:#171C19;">Password Reset Request</h1>
    <p style="font-size:14px;line-height:1.6;color:#58605B;">Click the button below to choose a new password for your TurfCraft Power Equipment account. If you didn't request this, you can safely ignore this message.</p>
    <p style="margin:24px 0 0;"><a href="${escapeHtml(input.resetUrl)}" style="display:inline-block;background:#173F2B;color:#FFFFFF;padding:12px 20px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600;">Reset Password</a></p>`
  );
  const text = `Reset your TurfCraft Power Equipment password using this link:\n${input.resetUrl}`;
  return { subject, html, text };
}

export function buildOrderReceivedEmail(input: {
  orderNumber: string;
  customerName: string;
  items: OrderEmailLineItem[];
  totalCents: number;
  paymentStatus: string;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const subject = `Order ${input.orderNumber} Received — TurfCraft Power Equipment`;
  const html = wrapLayout(
    subject,
    `<h1 style="margin:0 0 8px;font-size:22px;color:#171C19;">Order ${escapeHtml(input.orderNumber)} Received</h1>
    <p style="font-size:14px;line-height:1.6;color:#58605B;">Hi ${escapeHtml(input.customerName)}, we have logged your order. Current payment status: <strong>${escapeHtml(input.paymentStatus.toUpperCase())}</strong>. Once payment verification clears, our warehouse will begin packing your order.</p>
    ${renderOrderLinesHtml(input.items)}
    <p style="font-size:15px;font-weight:700;text-align:right;margin:8px 0 20px;">Order Total: ${formatMoney(input.totalCents)}</p>
    <p><a href="${siteUrl}/order-tracking" style="display:inline-block;background:#173F2B;color:#FFFFFF;padding:12px 20px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600;">Track Your Order</a></p>`
  );
  const text = `Order ${input.orderNumber} received.\nTotal: ${formatMoney(input.totalCents)}\nPayment Status: ${input.paymentStatus}\nTrack your order at: ${siteUrl}/order-tracking`;
  return { subject, html, text };
}

export function buildPaymentConfirmedEmail(input: {
  orderNumber: string;
  customerName: string;
  provider: string;
  transactionId: string;
  items: OrderEmailLineItem[];
  totalCents: number;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const subject = `Payment Confirmed for Order ${input.orderNumber}`;
  const html = wrapLayout(
    subject,
    `<div style="display:inline-block;background:#CFFBDE;color:#0E3724;padding:4px 10px;border-radius:4px;font-size:11px;font-weight:700;text-transform:uppercase;margin-bottom:12px;">Payment Verified</div>
    <h1 style="margin:0 0 8px;font-size:22px;color:#171C19;">Thank You for Your Order, ${escapeHtml(input.customerName)}!</h1>
    <p style="font-size:14px;line-height:1.6;color:#58605B;">Your payment of <strong>${formatMoney(input.totalCents)}</strong> has been verified via <strong>${escapeHtml(input.provider)}</strong> (Ref: <code style="font-family:monospace;">${escapeHtml(input.transactionId)}</code>). Stock has been allocated and your order is now in warehouse processing.</p>
    ${renderOrderLinesHtml(input.items)}
    <p style="margin-top:20px;"><a href="${siteUrl}/order-tracking" style="display:inline-block;background:#173F2B;color:#FFFFFF;padding:12px 20px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600;">View Live Order Status</a></p>`
  );
  const text = `Payment confirmed for Order ${input.orderNumber}.\nAmount Paid: ${formatMoney(input.totalCents)}\nReference: ${input.transactionId}\nTrack status: ${siteUrl}/order-tracking`;
  return { subject, html, text };
}

export function buildShippingNotificationEmail(input: {
  orderNumber: string;
  customerName: string;
  carrier: string;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  bolNumber?: string | null;
}): RenderedEmail {
  const subject = `Order ${input.orderNumber} Has Shipped!`;
  const refLine = input.bolNumber
    ? `LTL Freight BOL #: ${input.bolNumber}`
    : `Tracking #: ${input.trackingNumber ?? "Pending scan"}`;
  const html = wrapLayout(
    subject,
    `<h1 style="margin:0 0 10px;font-size:22px;color:#171C19;">Your Order Is On The Way</h1>
    <p style="font-size:14px;line-height:1.6;color:#58605B;">Hi ${escapeHtml(input.customerName)}, Order <strong>${escapeHtml(input.orderNumber)}</strong> has left our warehouse via <strong>${escapeHtml(input.carrier || "Carrier")}</strong>.</p>
    <div style="background:#F7F8F5;border:1px solid #DDE4DD;border-radius:6px;padding:14px 16px;margin:16px 0;font-family:monospace;font-size:13px;">${escapeHtml(refLine)}</div>
    ${
      input.trackingUrl
        ? `<p><a href="${escapeHtml(input.trackingUrl)}" style="display:inline-block;background:#173F2B;color:#FFFFFF;padding:12px 20px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600;">Track Shipment</a></p>`
        : ""
    }`
  );
  const text = `Order ${input.orderNumber} shipped via ${input.carrier}.\n${refLine}${input.trackingUrl ? `\nTrack: ${input.trackingUrl}` : ""}`;
  return { subject, html, text };
}

export function buildOrderDeliveredEmail(input: {
  orderNumber: string;
  customerName: string;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const subject = `Order ${input.orderNumber} Delivered — TurfCraft Power Equipment`;
  const html = wrapLayout(
    subject,
    `<h1 style="margin:0 0 10px;font-size:22px;color:#171C19;">Order Delivered</h1>
    <p style="font-size:14px;line-height:1.6;color:#58605B;">Hi ${escapeHtml(input.customerName)}, Order <strong>${escapeHtml(input.orderNumber)}</strong> has been marked delivered. Need help with installation, fitment, or parts support? Reply directly to our parts desk anytime.</p>
    <p style="margin-top:20px;"><a href="${siteUrl}/contact" style="display:inline-block;background:#173F2B;color:#FFFFFF;padding:12px 20px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600;">Contact Parts Support</a></p>`
  );
  const text = `Order ${input.orderNumber} has been delivered. Need help? Contact us at ${siteUrl}/contact`;
  return { subject, html, text };
}

export function buildOrderCancelledEmail(input: {
  orderNumber: string;
  customerName: string;
  reason?: string | null;
}): RenderedEmail {
  const subject = `Order ${input.orderNumber} Cancelled`;
  const html = wrapLayout(
    subject,
    `<h1 style="margin:0 0 10px;font-size:22px;color:#171C19;">Order Cancelled</h1>
    <p style="font-size:14px;line-height:1.6;color:#58605B;">Hi ${escapeHtml(input.customerName)}, Order <strong>${escapeHtml(input.orderNumber)}</strong> has been cancelled.${input.reason ? ` Note: ${escapeHtml(input.reason)}` : ""}</p>
    <p style="font-size:14px;line-height:1.6;color:#58605B;">If you have any questions regarding billing or replacement parts, please contact our dealership counter.</p>`
  );
  const text = `Order ${input.orderNumber} has been cancelled.${input.reason ? ` Note: ${input.reason}` : ""}`;
  return { subject, html, text };
}

export function buildAdminNewPaidOrderEmail(input: {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalCents: number;
  provider: string;
  itemCount: number;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const subject = `[New Paid Order] ${input.orderNumber} · ${formatMoney(input.totalCents)}`;
  const html = wrapLayout(
    subject,
    `<h1 style="margin:0 0 10px;font-size:20px;color:#171C19;">New Paid Order Ready for Fulfillment</h1>
    <p style="font-size:14px;color:#58605B;">Order <strong>${escapeHtml(input.orderNumber)}</strong> has been verified paid via <strong>${escapeHtml(input.provider)}</strong>.</p>
    <ul style="font-size:14px;line-height:1.8;color:#171C19;padding-left:18px;">
      <li><strong>Customer:</strong> ${escapeHtml(input.customerName)} (${escapeHtml(input.customerEmail)})</li>
      <li><strong>Total Paid:</strong> ${formatMoney(input.totalCents)} (${input.itemCount} units)</li>
    </ul>
    <p style="margin-top:20px;"><a href="${siteUrl}/admin/orders?q=${encodeURIComponent(input.orderNumber)}" style="display:inline-block;background:#173F2B;color:#FFFFFF;padding:12px 20px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600;">Open Order in Admin</a></p>`
  );
  const text = `New Paid Order ${input.orderNumber}\nCustomer: ${input.customerName} (${input.customerEmail})\nTotal: ${formatMoney(input.totalCents)}\nAdmin: ${siteUrl}/admin/orders`;
  return { subject, html, text };
}

export function buildSupportReplyEmail(input: {
  customerName: string;
  subject: string;
  replyBody: string;
  agentName: string;
  pageUrl?: string | null;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const safeSubject = input.subject?.trim() || "Your TurfCraft Support Question";
  const emailSubject = `Re: ${safeSubject} — TurfCraft Power Equipment`;
  const formattedReply = escapeHtml(input.replyBody).replace(/\n/g, "<br/>");
  const returnUrl = `${siteUrl}/?support=open`;

  const html = wrapLayout(
    emailSubject,
    `<p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#173F2B;">TurfCraft Support Reply</p>
    <h1 style="margin:0 0 14px;font-size:21px;color:#171C19;">Hi ${escapeHtml(input.customerName || "there")}, we replied to your message</h1>
    <p style="margin:0 0 14px;font-size:13px;color:#58605B;">Topic: <strong style="color:#171C19;">${escapeHtml(safeSubject)}</strong></p>
    <div style="background:#F7F8F5;border-left:4px solid #173F2B;border-radius:6px;padding:16px 18px;margin:16px 0;font-size:14px;line-height:1.65;color:#171C19;">
      ${formattedReply}
    </div>
    <p style="margin:12px 0 0;font-size:12.5px;color:#58605B;">— ${escapeHtml(input.agentName || "TurfCraft Support Desk")}</p>
    <p style="margin:24px 0 0;">
      <a href="${returnUrl}" style="display:inline-block;background:#173F2B;color:#FFFFFF;padding:12px 20px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600;">Continue Conversation on TurfCraft</a>
    </p>`
  );

  const text = `Hi ${input.customerName || "there"},\n\nTurfCraft Support replied to "${safeSubject}":\n\n${input.replyBody}\n\n— ${input.agentName || "TurfCraft Support Desk"}\n\nContinue the conversation at: ${returnUrl}`;
  return { subject: emailSubject, html, text };
}
