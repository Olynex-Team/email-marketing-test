/**
 * Sanitize custom HTML content to protect against XSS attacks, malicious scripts,
 * event handlers, pseudo-protocol URLs, and dangerous embed/iframe tags, while
 * preserving valid layout, text formatting, images, links, and styling.
 */
export function sanitizeHtml(untrustedHtml: string): string {
  if (!untrustedHtml || typeof untrustedHtml !== "string") {
    return "";
  }

  let sanitized = untrustedHtml;

  // 1. Strip script tags and content inside them
  sanitized = sanitized.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    "",
  );

  // 2. Strip dangerous embedding and frame tags
  sanitized = sanitized.replace(
    /<\/?(iframe|frame|frameset|object|embed|applet|meta|link|base|form|input|button)\b[^>]*>/gi,
    "",
  );

  // 3. Strip inline event handlers (onerror, onclick, onload, etc.)
  sanitized = sanitized.replace(
    /\s+on[a-z]+\s*=\s*(?:'[^']*'|"[^"]*"|[^\s>]+)/gi,
    "",
  );

  // 4. Strip dangerous pseudo-protocols (javascript:, vbscript:, data:text/html)
  sanitized = sanitized.replace(
    /(href|src)\s*=\s*(?:'javascript:[^']*'|"javascript:[^"]*"|javascript:[^\s>]+)/gi,
    '$1="#"',
  );
  sanitized = sanitized.replace(
    /(href|src)\s*=\s*(?:'vbscript:[^']*'|"vbscript:[^"]*"|vbscript:[^\s>]+)/gi,
    '$1="#"',
  );
  sanitized = sanitized.replace(
    /(href|src)\s*=\s*(?:'data:text\/html[^']*'|"data:text\/html[^"]*"|data:text\/html[^\s>]+)/gi,
    '$1="#"',
  );

  return sanitized.trim();
}
