import { TemplateEngineService } from './template-engine.service';

describe('TemplateEngineService', () => {
  let service: TemplateEngineService;

  beforeEach(() => {
    service = new TemplateEngineService();
  });

  describe('Personalization Variables', () => {
    it('should interpolate allowed variables', () => {
      const template = "Hello {{firstName}} {{lastName}}, email is {{email}}! Unsubscribe here: {{unsubscribe_url}}";
      const compiled = service.compile(template);
      const rendered = service.render(compiled, {
        firstName: "Alice",
        lastName: "Smith",
        email: "alice@example.com",
        unsubscribe_url: "http://example.com/unsub",
      });

      expect(rendered).toBe("Hello Alice Smith, email is alice@example.com! Unsubscribe here: http://example.com/unsub");
    });

    it('should fall back to empty string for missing variables gracefully', () => {
      const template = "Hello {{firstName}} {{lastName}}, email: {{email}}";
      const compiled = service.compile(template);
      const rendered = service.render(compiled, {
        firstName: "Alice"
        // missing lastName and email
      });

      expect(rendered).toBe("Hello Alice , email: ");
    });

    it('should escape HTML correctly', () => {
      const template = "Name: {{firstName}}";
      const compiled = service.compile(template);
      const rendered = service.render(compiled, {
        firstName: "<script>alert(1)</script>"
      });

      expect(rendered).toBe("Name: &lt;script&gt;alert(1)&lt;/script&gt;");
    });

    it('should evaluate default filters with literal or HTML-encoded quotes cleanly', () => {
      const literal = "Hi {{firstName | default: 'there'}}, welcome!";
      const encoded =
        "<p>Hi {{firstName | default: &#039;there&#039;}}, {{company | default: &quot;Team&quot;}} &amp; We&#039;re live.</p>";

      const renderedEmpty = service.render(service.compile(literal), {
        firstName: "",
      });
      expect(renderedEmpty).toBe("Hi there, welcome!");

      const renderedEncodedFallback = service.render(service.compile(encoded), {
        firstName: "",
        company: "",
      });
      expect(renderedEncodedFallback).toBe(
        "<p>Hi there, Team &amp; We&#039;re live.</p>",
      );

      const renderedEncodedValue = service.render(service.compile(encoded), {
        firstName: "Nayeem",
        company: "Olynex",
      });
      expect(renderedEncodedValue).toBe(
        "<p>Hi Nayeem, Olynex &amp; We&#039;re live.</p>",
      );
    });
  });

  describe('Security Restrictions', () => {
    it('should block the include tag', () => {
      const template = "{% include '/etc/passwd' %}";
      expect(() => {
        service.compile(template);
      }).toThrow(/Security Violation/);
    });

    it('should block the render tag', () => {
      const template = "{% render 'other_template.liquid' %}";
      expect(() => {
        service.compile(template);
      }).toThrow(/Security Violation/);
    });

    it('should block the layout tag', () => {
      const template = "{% layout 'base' %}";
      expect(() => {
        service.compile(template);
      }).toThrow(/Security Violation/);
    });

    it('should prevent access to environment variables', () => {
      const template = "Secret: {{ process.env.SECRET }}";
      const compiled = service.compile(template);
      const rendered = service.render(compiled, { process: process }); // even if somehow passed

      expect(rendered).toBe("Secret: ");
    });
  });
});
