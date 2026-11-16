import { Liquid } from "liquidjs";

const LIQUID_TOKEN_PATTERN = /(\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\})/g;

/**
 * Restores HTML-encoded quote entities inside Liquid delimiters (`{{ ... }}` / `{% ... %}`)
 * so stored HTML compiled from builder templates evaluates Liquid filters reliably.
 */
function normalizeLiquidEntities(templateStr: string): string {
  if (
    !templateStr ||
    (!templateStr.includes("{{") && !templateStr.includes("{%"))
  ) {
    return templateStr;
  }

  return templateStr.replace(LIQUID_TOKEN_PATTERN, (token) =>
    token
      .replace(/&#0*39;|&#x0*27;|&apos;/gi, "'")
      .replace(/&quot;|&#0*34;|&#x0*22;/gi, '"'),
  );
}

export class TemplateEngineService {
  private readonly engine: Liquid;

  constructor() {
    this.engine = new Liquid({
      // XSS Protection: HTML escape all variables by default
      outputEscape: "escape",
      
      // If a variable is missing, it evaluates to an empty string ("")
      strictVariables: false,
      
      // If a filter is undefined, throw an error
      strictFilters: true,

      // Security: Disable filesystem resolution
      root: [],
    });

    const throwSecurityError = () => {
      throw new Error("Security Violation: This tag is explicitly disabled.");
    };

    // Security: explicitly disable filesystem-based tags
    this.engine.registerTag("include", {
      parse: throwSecurityError,
      render: throwSecurityError,
    });
    this.engine.registerTag("render", {
      parse: throwSecurityError,
      render: throwSecurityError,
    });
    this.engine.registerTag("layout", {
      parse: throwSecurityError,
      render: throwSecurityError,
    });
  }

  /**
   * Compiles the HTML template into an intermediate representation.
   * This is CPU intensive and should be done ONCE per campaign chunk.
   */
  compile(templateStr: string): any[] {
    return this.engine.parse(normalizeLiquidEntities(templateStr));
  }

  /**
   * Renders a compiled template synchronously with recipient data.
   * This is highly optimized and can be called in a loop per recipient.
   */
  render(compiled: any[], context: Record<string, any>): string {
    return this.engine.renderSync(compiled, context);
  }
}
