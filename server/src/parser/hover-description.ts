import { ParsedDocComment, ParamDoc, ReturnDoc, FieldDoc, SeeDoc } from './doc-comment';

/**
 * Converts a ParsedDocComment to markdown format for hover display.
 */
export function parsedDocCommentToMarkdown(doc: ParsedDocComment): string {
  const parts: string[] = [];

  // Description
  if (doc.description) {
    parts.push(doc.description);
  }

  // Parameters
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

  // Returns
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

  // Fields (for tables/classes)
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

  // Type annotation
  if (doc.type) {
    parts.push(`\n**Type:** \`${doc.type}\``);
  }

  // Class
  if (doc.class) {
    parts.push(`\n**Class:** \`${doc.class}\``);
  }

  // Alias
  if (doc.alias) {
    parts.push(`\n**Alias:** \`${doc.alias}\` = \`${doc.type}\``);
  }

  // Enum
  if (doc.enum) {
    parts.push(`\n**Enum:** \`${doc.enum}\``);
  }

  // See also references
  if (doc.see && doc.see.length > 0) {
    parts.push('\n### See Also\n');
    for (const see of doc.see) {
      parts.push(`- [${see.reference}](${see.reference})`);
    }
  }

  // Deprecated notice
  if (doc.deprecated) {
    parts.push('\n> **⚠️ Deprecated** — This function is deprecated and may be removed in future versions.');
  }

  return parts.join('\n');
}

/**
 * Builds markdown for a builtin function using its info and optional parsed doc comment.
 */
export function buildBuiltinMarkdown(name: string, info: { sig?: string; desc?: string; params?: string[]; deprecated?: boolean }, parsedDoc?: ParsedDocComment): string {
  const parts: string[] = [];

  // Function signature
  if (info.sig) {
    parts.push(`## ${name}`);
    parts.push(`\n\`\`\`lua\n${info.sig}\n\`\`\``);
  }

  // Description from builtin info
  if (info.desc) {
    parts.push(`\n${info.desc}`);
  }

  // If we have parsed doc comment, use it for structured info
  if (parsedDoc) {
    const docMarkdown = parsedDocCommentToMarkdown(parsedDoc);
    if (docMarkdown) {
      parts.push(`\n${docMarkdown}`);
    }
  } else if (info.params && info.params.length > 0) {
    // Fallback to builtin params
    parts.push('\n### Parameters\n');
    for (const param of info.params) {
      parts.push(`- ${param}`);
    }
  }

  // Deprecated notice
  if (info.deprecated) {
    parts.push('\n> **⚠️ Deprecated** — This function is deprecated and may be removed in future versions.');
  }

  return parts.join('\n');
}

/**
 * Builds markdown for a user-defined function from its parsed doc comment.
 */
export function buildUserFunctionMarkdown(name: string, parsedDoc: ParsedDocComment, isMethod = false, methodOwner?: string): string {
  const parts: string[] = [];

  // Function name
  const displayName = isMethod && methodOwner ? `${methodOwner}:${name}` : name;
  parts.push(`## ${displayName}`);

  // Description
  if (parsedDoc.description) {
    parts.push(`\n${parsedDoc.description}`);
  }

  // Parameters
  if (parsedDoc.params.length > 0) {
    parts.push('\n### Parameters\n');
    for (const param of parsedDoc.params) {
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

  // Returns
  if (parsedDoc.returns.length > 0) {
    parts.push('\n### Returns\n');
    for (const ret of parsedDoc.returns) {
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

  // Fields
  if (parsedDoc.fields.length > 0) {
    parts.push('\n### Fields\n');
    for (const field of parsedDoc.fields) {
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

  // Type
  if (parsedDoc.type) {
    parts.push(`\n**Type:** \`${parsedDoc.type}\``);
  }

  // Class
  if (parsedDoc.class) {
    parts.push(`\n**Class:** \`${parsedDoc.class}\``);
  }

  // Alias
  if (parsedDoc.alias) {
    parts.push(`\n**Alias:** \`${parsedDoc.alias}\` = \`${parsedDoc.type}\``);
  }

  // Enum
  if (parsedDoc.enum) {
    parts.push(`\n**Enum:** \`${parsedDoc.enum}\``);
  }

  // See also
  if (parsedDoc.see && parsedDoc.see.length > 0) {
    parts.push('\n### See Also\n');
    for (const see of parsedDoc.see) {
      parts.push(`- [${see.reference}](${see.reference})`);
    }
  }

  // Deprecated
  if (parsedDoc.deprecated) {
    parts.push('\n> **⚠️ Deprecated** — This function is deprecated and may be removed in future versions.');
  }

  return parts.join('\n');
}