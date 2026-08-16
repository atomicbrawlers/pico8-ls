import { MarkupContent, MarkupKind } from 'vscode-languageserver-types';
import { HoverLabel, HoverTokenTypes } from './hover-label';
import { ParsedDocComment, FieldDoc } from './doc-comment';

/**
 * Represents a markdown content with embedded semantic token information
 * for enhanced syntax highlighting in hover.
 */
export interface MarkdownWithTokens {
  /** The markdown content */
  markdown: string;
  /** Semantic token ranges within the markdown */
  tokens: SemanticTokenRange[];
}

export interface SemanticTokenRange {
  /** Start offset in the markdown string */
  start: number;
  /** Length of the token */
  length: number;
  /** Token type (matches SemanticTokensLegend) */
  tokenType: string;
  /** Token modifiers */
  tokenModifiers?: string[];
}

/**
 * Converts a HoverLabel to markdown with semantic tokens for syntax highlighting.
 * Uses markdown code blocks with language identifier for VS Code's built-in highlighting.
 */
export function hoverLabelToMarkdownWithTokens(label: HoverLabel): MarkdownWithTokens {
  let markdown = '';
  const tokens: SemanticTokenRange[] = [];
  let offset = 0;

  // Start code block
  const codeBlockStart = '```lua\n';
  markdown += codeBlockStart;
  offset += codeBlockStart.length;

  // Build signature with tokens
  if (label.isMethod && label.methodOwner) {
    // Method owner
    const owner = label.methodOwner;
    markdown += owner;
    tokens.push({
      start: offset,
      length: owner.length,
      tokenType: HoverTokenTypes.variable,
    });
    offset += owner.length;

    // Colon
    markdown += ':';
    tokens.push({
      start: offset,
      length: 1,
      tokenType: HoverTokenTypes.punctuation,
    });
    offset += 1;

    // Method name
    const methodName = label.name;
    markdown += methodName;
    tokens.push({
      start: offset,
      length: methodName.length,
      tokenType: HoverTokenTypes.function,
    });
    offset += methodName.length;
  } else {
    // Function name
    const funcName = label.name;
    markdown += funcName;
    tokens.push({
      start: offset,
      length: funcName.length,
      tokenType: HoverTokenTypes.function,
    });
    offset += funcName.length;
  }

  // Opening parenthesis
  markdown += '(';
  tokens.push({
    start: offset,
    length: 1,
    tokenType: HoverTokenTypes.punctuation,
  });
  offset += 1;

  // Parameters
  for (let i = 0; i < label.parameters.length; i++) {
    if (i > 0) {
      markdown += ', ';
      tokens.push({
        start: offset,
        length: 2,
        tokenType: HoverTokenTypes.punctuation,
      });
      offset += 2;
    }

    const param = label.parameters[i];
    markdown += param.name;
    tokens.push({
      start: offset,
      length: param.name.length,
      tokenType: HoverTokenTypes.parameter,
    });
    offset += param.name.length;

    if (param.type) {
      markdown += ': ';
      tokens.push({
        start: offset,
        length: 2,
        tokenType: HoverTokenTypes.punctuation,
      });
      offset += 2;

      markdown += param.type;
      tokens.push({
        start: offset,
        length: param.type.length,
        tokenType: HoverTokenTypes.type,
      });
      offset += param.type.length;
    }
  }

  // Closing parenthesis
  markdown += ')';
  tokens.push({
    start: offset,
    length: 1,
    tokenType: HoverTokenTypes.punctuation,
  });
  offset += 1;

  // Return type
  if (label.returnType) {
    markdown += ': ';
    tokens.push({
      start: offset,
      length: 2,
      tokenType: HoverTokenTypes.punctuation,
    });
    offset += 2;

    markdown += label.returnType;
    tokens.push({
      start: offset,
      length: label.returnType.length,
      tokenType: HoverTokenTypes.type,
    });
    offset += label.returnType.length;
  }

  // End code block
  const codeBlockEnd = '\n```';
  markdown += codeBlockEnd;
  // Note: we don't add tokens for the closing code block markers

  return { markdown, tokens };
}

/**
 * Creates a MarkupContent object for VS Code hover with markdown content.
 * The markdown includes code blocks that will be syntax highlighted by VS Code.
 */
export function createHoverMarkupContent(markdown: string): MarkupContent {
  return {
    kind: MarkupKind.Markdown,
    value: markdown,
  };
}

/**
 * Combines signature markdown with description markdown for a complete hover.
 */
export function combineHoverContent(signatureMarkdown: string, descriptionMarkdown: string): string {
  if (!descriptionMarkdown.trim()) {
    return signatureMarkdown;
  }
  return `${signatureMarkdown}\n\n${descriptionMarkdown}`;
}

/**
 * Builds complete hover content for a builtin function.
 */
export function buildBuiltinHoverContent(
  name: string,
  info: { sig?: string; desc?: string; params?: string[]; deprecated?: boolean },
  parsedDoc?: ParsedDocComment
): MarkupContent {
  // Build signature
  let signatureMd = '';
  if (info.sig) {
    signatureMd = `\`\`\`lua\n${info.sig}\n\`\`\``;
  }

  // Build description
  let descriptionMd = '';
  if (parsedDoc) {
    // Use parsed doc comment if available
    descriptionMd = parsedDocCommentToMarkdown(parsedDoc);
  } else if (info.desc) {
    descriptionMd = info.desc;
    if (info.params && info.params.length > 0) {
      descriptionMd += '\n\n### Parameters\n';
      for (const param of info.params) {
        descriptionMd += `\n- ${param}`;
      }
    }
  }

  if (info.deprecated) {
    descriptionMd += '\n\n> **⚠️ Deprecated** — This function is deprecated and may be removed in future versions.';
  }

  const combined = combineHoverContent(signatureMd, descriptionMd);
  return createHoverMarkupContent(combined);
}

/**
 * Builds complete hover content for a user-defined function or table constructor.
 */
export function buildUserFunctionHoverContent(
  name: string,
  parsedDoc: ParsedDocComment,
  isMethod = false,
  methodOwner?: string
): MarkupContent {
  // Check if this is a table constructor (has fields but no params/returns)
  const isTableConstructor = parsedDoc.fields.length > 0 && parsedDoc.params.length === 0 && parsedDoc.returns.length === 0;

  // Build signature
  const displayName = isMethod && methodOwner ? `${methodOwner}:${name}` : name;
  let signatureMd = `\`\`\`lua\n`;

  if (isTableConstructor) {
    // Table constructor signature
    signatureMd += `${displayName} = {`;
    signatureMd += '\n';
    for (const field of parsedDoc.fields) {
      signatureMd += `  ${field.name}`;
      if (field.type) {
        signatureMd += `: ${field.type}`;
      }
      signatureMd += ',\n';
    }
    signatureMd += '}';
  } else {
    // Function signature
    signatureMd += `${displayName}(`;

    for (let i = 0; i < parsedDoc.params.length; i++) {
      if (i > 0) {
        signatureMd += ', ';
      }
      const param = parsedDoc.params[i];
      signatureMd += param.name;
      if (param.type) {
        signatureMd += `: ${param.type}`;
      }
    }

    signatureMd += ')';

    // Add return types from parsedDoc.returns if available, or from parsedDoc.type
    if (parsedDoc.returns.length > 0) {
      const returnTypes = parsedDoc.returns
        .filter(ret => ret.type)
        .map(ret => ret.type!);
      if (returnTypes.length > 0) {
        // Heuristic: if any type appears more than once, it's a tuple (multiple return values)
        // Otherwise it's a union (alternative return types)
        const typeCounts = new Map<string, number>();
        for (const t of returnTypes) {
          typeCounts.set(t, (typeCounts.get(t) || 0) + 1);
        }
        const hasDuplicates = Array.from(typeCounts.values()).some(count => count > 1);
        const separator = hasDuplicates ? ', ' : ' | ';
        signatureMd += `: ${returnTypes.join(separator)}`;
      }
    } else if (parsedDoc.type) {
      signatureMd += `: ${parsedDoc.type}`;
    }
  }

  signatureMd += '\n```';

  // Build description
  const descriptionMd = parsedDocCommentToMarkdown(parsedDoc);

  const combined = combineHoverContent(signatureMd, descriptionMd);
  return createHoverMarkupContent(combined);
}

/**
 * Converts ParsedDocComment to markdown (re-exported from hover-description for convenience).
 */
function parsedDocCommentToMarkdown(doc: ParsedDocComment): string {
  const parts: string[] = [];

  if (doc.description) {
    parts.push(doc.description);
  }

  if (doc.params.length > 0) {
    parts.push('\n### Parameters\n');
    for (const param of doc.params) {
      let paramLine = `- \`${param.name}\``;
      if (param.type) {
        paramLine += `: *${param.type}*`;
      }
      if (param.description) {
        paramLine += ` — ${param.description}`;
      }
      parts.push(paramLine);
    }
  }

  if (doc.returns.length > 0) {
    parts.push('\n### Returns\n');
    for (const ret of doc.returns) {
      let retLine = '- ';
      if (ret.type) {
        retLine += `\`${ret.type}\` `;
      }
      if (ret.description) {
        retLine += ret.description;
      }
      parts.push(retLine);
    }
  }

  if (doc.fields.length > 0) {
    parts.push('\n### Fields\n');
    for (const field of doc.fields) {
      let fieldLine = `- \`${field.name}\``;
      if (field.type) {
        fieldLine += `: *${field.type}*`;
      }
      if (field.description) {
        fieldLine += ` — ${field.description}`;
      }
      parts.push(fieldLine);
    }
  }

  if (doc.type) {
    parts.push(`\n**Type:** \`${doc.type}\``);
  }

  if (doc.class) {
    parts.push(`\n**Class:** \`${doc.class}\``);
  }

  if (doc.alias) {
    parts.push(`\n**Alias:** \`${doc.alias}\` = \`${doc.type}\``);
  }

  if (doc.enum) {
    parts.push(`\n**Enum:** \`${doc.enum}\``);
  }

  if (doc.see && doc.see.length > 0) {
    parts.push('\n### See Also\n');
    for (const see of doc.see) {
      parts.push(`- [${see.reference}](${see.reference})`);
    }
  }

  if (doc.deprecated) {
    parts.push('\n> **⚠️ Deprecated** — This function is deprecated and may be removed in future versions.');
  }

  return parts.join('\n');
}

/**
 * Semantic token legend for hover content.
 * These token types should match the client's semantic token provider.
 */
export const HoverSemanticTokenLegend = {
  tokenTypes: [
    'keyword',
    'function',
    'parameter',
    'variable',
    'type',
    'string',
    'number',
    'comment',
    'annotation',
    'operator',
    'punctuation',
    'property',
  ],
  tokenModifiers: [
    'declaration',
    'readonly',
    'deprecated',
    'async',
  ],
};

/**
 * Builds hover content for a table/class.
 */
export function buildTableHoverContent(
  tableName: string,
  doc: ParsedDocComment
): MarkupContent {
  const parts: string[] = [];

  // Table signature
  parts.push('```lua\n' + tableName + '\n```');

  // Description
  if (doc.description) {
    parts.push(`\n${doc.description}`);
  }

  // Class
  if (doc.class) {
    parts.push(`\n**Class:** \`${doc.class}\``);
  }

  // Type
  if (doc.type) {
    parts.push(`\n**Type:** \`${doc.type}\``);
  }

  // Fields
  if (doc.fields.length > 0) {
    parts.push('\n### Fields');
    for (const field of doc.fields) {
      let fieldLine = `- \`${field.name}\``;
      if (field.type) {
        fieldLine += `: *${field.type}*`;
      }
      if (field.description) {
        fieldLine += ` — ${field.description}`;
      }
      parts.push(fieldLine);
    }
  }

  return createHoverMarkupContent(parts.join('\n'));
}

/**
 * Builds hover content for a table field.
 */
export function buildFieldHoverContent(
  fieldName: string,
  field: FieldDoc,
  tableName: string
): MarkupContent {
  const parts: string[] = [];

  // Field signature
  parts.push(`\`\`\`lua\n${tableName}.${fieldName}`);
  if (field.type) {
    parts.push(`: ${field.type}`);
  }
  parts.push('\n```');

  // Description
  if (field.description) {
    parts.push(`\n${field.description}`);
  }

  // Type
  if (field.type) {
    parts.push(`\n**Type:** \`${field.type}\``);
  }

  // Owner table
  parts.push(`\n**Owner:** \`${tableName}\``);

  return createHoverMarkupContent(parts.join('\n'));
}

/**
 * Builds hover content for a function parameter.
 */
export function buildParameterHoverContent(
  paramName: string,
  paramType: string,
  functionName: string,
  description?: string,
  paramTypeDoc?: ParsedDocComment  // For showing fields if it's a class/alias
): MarkupContent {
  const parts: string[] = [];
  
  // Signature
  parts.push(`\`\`\`lua\n${paramName}: ${paramType}\n\`\`\``);
  
  // Context
  parts.push(`\n**Parameter of:** \`${functionName}\``);
  
  // Description from @param
  if (description) {
    parts.push(`\n${description}`);
  }
  
  // If the parameter type is a documented class/alias, show its fields
  if (paramTypeDoc && paramTypeDoc.fields.length > 0) {
    parts.push('\n### Fields (from type)');
    for (const field of paramTypeDoc.fields) {
      let fieldLine = `- \`${field.name}\``;
      if (field.type) fieldLine += `: *${field.type}*`;
      if (field.description) fieldLine += ` — ${field.description}`;
      parts.push(fieldLine);
    }
  }
  
  return createHoverMarkupContent(parts.join('\n'));
}