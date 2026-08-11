import { sanitizeHtml } from '@repo/validation';

describe('sanitizeHtml', () => {
  it('should strip <script> tags and executable JavaScript', () => {
    const maliciousHtml =
      '<div>Hello</div><script>alert("xss")</script><p>World</p>';
    const sanitized = sanitizeHtml(maliciousHtml);
    expect(sanitized).not.toContain('<script>');
    expect(sanitized).not.toContain('alert("xss")');
    expect(sanitized).toContain('<div>Hello</div>');
    expect(sanitized).toContain('<p>World</p>');
  });

  it('should strip event handlers like onerror and onclick', () => {
    const maliciousHtml =
      '<img src="invalid.jpg" onerror="alert(1)" onclick="stealCookies()" />';
    const sanitized = sanitizeHtml(maliciousHtml);
    expect(sanitized).not.toContain('onerror');
    expect(sanitized).not.toContain('onclick');
    expect(sanitized).toContain('<img');
  });

  it('should strip pseudo-protocol javascript: URLs from href and src', () => {
    const maliciousHtml = '<a href="javascript:alert(1)">Click Me</a>';
    const sanitized = sanitizeHtml(maliciousHtml);
    expect(sanitized).not.toContain('javascript:');
  });

  it('should preserve valid semantic HTML, styles, and safe links', () => {
    const safeHtml = `
      <div class="hero-container" style="background-color: #f3f4f6; padding: 20px;">
        <h1 style="color: #111827;">Welcome to Our Product</h1>
        <p>Learn more about our services <a href="https://example.com" target="_blank" rel="noreferrer">here</a>.</p>
        <img src="https://example.com/logo.png" alt="Logo" width="200" height="100" />
      </div>
    `;
    const sanitized = sanitizeHtml(safeHtml);
    expect(sanitized).toContain('Welcome to Our Product');
    expect(sanitized).toContain('href="https://example.com"');
    expect(sanitized).toContain('src="https://example.com/logo.png"');
    expect(sanitized).toContain('style="color: #111827;"');
  });

  it('should handle empty or non-string inputs safely', () => {
    expect(sanitizeHtml('')).toBe('');
    expect(sanitizeHtml(null as any)).toBe('');
    expect(sanitizeHtml(undefined as any)).toBe('');
  });
});
