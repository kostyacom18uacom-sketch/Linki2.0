// DOMParser-based HTML validator. Returns true if the markup is well-formed
// enough to render safely in the iframe (no unclosed tags, no parse errors).
// No external libraries — browser DOMParser only.

export interface ValidationResult {
  valid: boolean;
  errorMessage?: string;
}

export function validateHtml(html: string): ValidationResult {
  if (!html || html.trim() === "" || html.trim().startsWith("<!--")) {
    return { valid: true };
  }

  // DOMParser reports parse errors by injecting <parsererror> elements (XML mode).
  // For HTML we use a different heuristic: check for unbalanced tags.
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const parseError = doc.querySelector("parsererror");
    if (parseError) {
      return { valid: false, errorMessage: parseError.textContent ?? "Parse error" };
    }

    // Check for unmatched/unclosed structural tags.
    const openTags: string[] = [];
    const voidElements = new Set([
      "area","base","br","col","embed","hr","img","input","link","meta",
      "param","source","track","wbr",
    ]);
    const tagPattern = /<\/?([a-zA-Z][a-zA-Z0-9-]*)[^>]*\/?>/g;
    let match: RegExpExecArray | null;
    while ((match = tagPattern.exec(html)) !== null) {
      const full = match[0];
      const name = match[1].toLowerCase();
      if (voidElements.has(name)) continue;
      if (full.startsWith("</")) {
        const last = openTags.pop();
        if (last && last !== name) {
          return {
            valid: false,
            errorMessage: `Незакритий тег <${last}> перед </${name}>`,
          };
        }
      } else if (!full.endsWith("/>")) {
        openTags.push(name);
      }
    }

    if (openTags.length > 0) {
      return {
        valid: false,
        errorMessage: `Незакриті теги: ${openTags.map((t) => `<${t}>`).join(", ")}`,
      };
    }

    return { valid: true };
  } catch {
    return { valid: false, errorMessage: "Помилка парсингу розмітки" };
  }
}
