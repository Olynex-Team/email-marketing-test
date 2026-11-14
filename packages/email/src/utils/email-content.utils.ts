import * as cheerio from "cheerio";

/**
 * Converts HTML email markup into a readable plain-text representation
 * suitable for multipart/alternative MIME emails.
 */
export function htmlToPlainText(html: string): string {
  if (!html) return "";

  const $ = cheerio.load(html);
  $("script, style, head, title, noscript, iframe, img[width='1'][height='1']").remove();

  // Preserve anchor URLs clearly in plain text for accessibility and spam filters.
  $("a").each((_, el) => {
    const href = ($(el).attr("href") || "").trim();
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (!href || href.startsWith("#")) {
      $(el).replaceWith(text);
      return;
    }
    const cleanHref = href.replace(/^mailto:/i, "");
    if (!text) {
      $(el).replaceWith(cleanHref);
    } else if (text === href || text === cleanHref) {
      $(el).replaceWith(text);
    } else {
      $(el).replaceWith(`${text} (${href})`);
    }
  });

  $("br").replaceWith("\n");
  $("li").each((_, el) => {
    $(el).prepend("\n- ");
  });
  $("h1, h2, h3, h4, h5, h6, p, div, tr, hr").each((_, el) => {
    $(el).append("\n");
  });

  const rawText = $.root().text();
  return rawText
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Formats an RFC 5322 From / Reply-To mailbox display name + email safely.
 */
export function formatSenderAddress(displayName: string | undefined | null, email: string): string {
  const cleanEmail = email.replace(/[\r\n<>]/g, "").trim();
  const cleanName = (displayName || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .trim();

  if (!cleanName) {
    return cleanEmail;
  }

  return `"${cleanName}" <${cleanEmail}>`;
}

/**
 * Injects an invisible inbox preheader snippet directly after the opening <body> tag
 * without altering visible layout or breaking HTML structure.
 */
export function injectPreheaderHtml(html: string, previewText?: string | null): string {
  const text = (previewText || "").trim();
  if (!text) return html;
  if (html.includes('data-olynex-preheader="true"')) return html;

  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const filler = "&nbsp;&zwnj;".repeat(40);
  const snippet =
    `<div data-olynex-preheader="true" style="display:none;font-size:1px;color:#ffffff;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">${escaped}${filler}</div>`;

  if (/<body\b[^>]*>/i.test(html)) {
    return html.replace(/<body\b[^>]*>/i, (match) => `${match}\n${snippet}`);
  }

  return `${snippet}\n${html}`;
}

/**
 * Injects a compliance footer inside </body> when present (never after </html>).
 */
export function injectComplianceFooterHtml(html: string, footerHtml: string): string {
  if (!footerHtml) return html;

  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${footerHtml}\n</body>`);
  }

  if (/<\/html>/i.test(html)) {
    return html.replace(/<\/html>/i, `${footerHtml}\n</html>`);
  }

  return `${html}\n${footerHtml}`;
}
