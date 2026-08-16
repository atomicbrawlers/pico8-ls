import { FunctionDeclaration } from './statements';
import { Comment_ } from './expressions';

/**
 * Structured documentation comment parsed from Lua-style annotations.
 */
export interface ParsedDocComment {
  description: string;           // Free-form description text
  params: ParamDoc[];            // @param entries
  returns: ReturnDoc[];          // @return entries
  fields: FieldDoc[];            // @field entries
  type?: string;                 // @type annotation
  class?: string;                // @class name
  alias?: string;                // @alias name
  enum?: string;                 // @enum name
  see?: SeeDoc[];                // @see references
  deprecated?: boolean;          // @deprecated flag
}

export interface ParamDoc {
  name: string;
  type?: string;
  description: string;
}

export interface ReturnDoc {
  type?: string;
  description: string;
}

export interface FieldDoc {
  name: string;
  type?: string;
  description: string;
}

export interface SeeDoc {
  reference: string;
}

/**
 * Checks if a string is likely a type annotation rather than part of a description.
 * Types can be: known Lua types, PascalCase custom types, union types (with |),
 * optional types (with ?), array types (with []), etc.
 */
function isLikelyType(str: string): boolean {
  const luaTypes = new Set([
    'number', 'string', 'boolean', 'table', 'function', 'thread', 'userdata',
    'nil', 'any', 'integer', 'float', 'array', 'map', 'object',
  ]);

  // Check for known Lua types (case insensitive)
  if (luaTypes.has(str.toLowerCase())) {
    return true;
  }

  // Check for custom types (PascalCase, or containing type operators)
  // But exclude common English words that start with capital letters
  const commonWords = new Set([
    'The', 'A', 'An', 'This', 'That', 'These', 'Those', 'It', 'Its',
    'And', 'Or', 'But', 'If', 'Then', 'Else', 'For', 'While', 'Do',
    'In', 'On', 'At', 'To', 'From', 'By', 'With', 'Without',
    'Is', 'Are', 'Was', 'Were', 'Be', 'Been', 'Being',
    'Has', 'Have', 'Had', 'Does', 'Did', 'Will', 'Would', 'Could',
    'Should', 'May', 'Might', 'Must', 'Can', 'Shall',
  ]);

  if (/^[A-Z]/.test(str) && !commonWords.has(str)) {
    return true;
  }

  // Check for union types, optional types, array types, etc.
  if (str.includes('|') || str.includes('?') || str.includes('[]') || str.includes('{}')) {
    return true;
  }

  // Check for generic types like Array<number>, Map<string, number>
  if (/^[A-Z][a-zA-Z]*<.*>$/.test(str)) {
    return true;
  }

  return false;
}

/**
 * Parses a doc comment string into structured documentation.
 * Supports LuaLS/EmmyLua style annotations:
 * - @param name type? description
 * - @return type? description
 * - @field name type? description
 * - @type type
 * - @class name
 * - @alias name type
 * - @enum name
 * - @see reference
 * - @deprecated
 */
export function parseDocComment(docComment: string): ParsedDocComment {
  const result: ParsedDocComment = {
    description: '',
    params: [],
    returns: [],
    fields: [],
    see: [],
  };

  const lines = docComment.split('\n');
  const descriptionLines: string[] = [];
  let inDescription = true;

  for (const line of lines) {
    const trimmed = line.trim();

    // Check for annotation tags (support both -- and --- prefixes)
    // @param name [type] description - type is optional
    const paramMatch = /^---?@param\s+(\S+)(?:\s+(\S+))?\s*(.*)$/.exec(trimmed);
    // @return [type] description - type is optional
    const returnMatch = /^---?@return\s+(?:(\S+)\s+)?(.*)$/.exec(trimmed);
    // @field name [type] description - type is optional
    const fieldMatch = /^---?@field\s+(\S+)(?:\s+(\S+))?\s*(.*)$/.exec(trimmed);
    const typeMatch = /^---?@type\s+(.+)$/.exec(trimmed);
    const classMatch = /^---?@class\s+(\S+)(?:\s*:\s*(.+))?$/.exec(trimmed);
    const aliasMatch = /^---?@alias\s+(\S+)\s+(.+)$/.exec(trimmed);
    const enumMatch = /^---?@enum\s+(\S+)$/.exec(trimmed);
    const seeMatch = /^---?@see\s+(.+)$/.exec(trimmed);
    const deprecatedMatch = /^---?@deprecated\s*$/.exec(trimmed);

    if (paramMatch) {
      inDescription = false;
      const name = paramMatch[1];
      const possibleType = paramMatch[2];
      const description = paramMatch[3] || '';

      // Check if the second capture group is actually a type
      // A type is: a known Lua type, or a custom type (PascalCase, or contains |, ?, [], etc.)
      let type: string | undefined;
      let desc = description;
      if (possibleType && isLikelyType(possibleType)) {
        type = possibleType;
      } else if (possibleType) {
        // The "type" is actually part of the description
        desc = possibleType + ' ' + description;
      }

      result.params.push({
        name,
        type,
        description: desc,
      });
    } else if (returnMatch) {
      inDescription = false;
      const possibleType = returnMatch[1];
      const description = returnMatch[2] || '';

      // Check if the first capture group is actually a type
      let type: string | undefined;
      let desc = description;
      if (possibleType && isLikelyType(possibleType)) {
        type = possibleType;
      } else if (possibleType) {
        // The "type" is actually part of the description
        desc = possibleType + ' ' + description;
      }

      result.returns.push({
        type,
        description: desc,
      });
    } else if (fieldMatch) {
      inDescription = false;
      const name = fieldMatch[1];
      const possibleType = fieldMatch[2];
      const description = fieldMatch[3] || '';

      // Check if the second capture group is actually a type
      let type: string | undefined;
      let desc = description;
      if (possibleType && isLikelyType(possibleType)) {
        type = possibleType;
      } else if (possibleType) {
        // The "type" is actually part of the description
        desc = possibleType + ' ' + description;
      }

      result.fields.push({
        name,
        type,
        description: desc,
      });
    } else if (typeMatch) {
      inDescription = false;
      result.type = typeMatch[1].trim();
    } else if (classMatch) {
      inDescription = false;
      result.class = classMatch[1];
      if (classMatch[2]) {
        result.type = classMatch[2].trim();
      }
    } else if (aliasMatch) {
      inDescription = false;
      result.alias = aliasMatch[1];
      result.type = aliasMatch[2].trim();
    } else if (enumMatch) {
      inDescription = false;
      result.enum = enumMatch[1];
    } else if (seeMatch) {
      inDescription = false;
      result.see!.push({ reference: seeMatch[1].trim() });
    } else if (deprecatedMatch) {
      inDescription = false;
      result.deprecated = true;
    } else if (trimmed.startsWith('--')) {
      // Regular comment line (part of description) - support both -- and ---
      // Only add to description if we haven't seen any annotations yet
      // OR if we haven't captured any description yet (allow description after annotations if no prior description)
      if (inDescription || descriptionLines.length === 0) {
        // Remove the leading -- or --- and optional space
        const descLine = trimmed.replace(/^---?\s?/, '');
        descriptionLines.push(descLine);
      }
    }
  }

  result.description = descriptionLines.join('\n').trim();
  return result;
}

/**
 * Extracts and parses doc comments associated with an AST node.
 * Doc comments are usually the comments immediately preceding the node.
 */
export function getDocComment(node: { comments?: Comment_[] }): ParsedDocComment | undefined {
  if (!node.comments || node.comments.length === 0) {
    return undefined;
  }

  // Look for comments immediately preceding the node
  // In the current AST, `comments` property on an ASTNode holds leading comments.
  // We use `raw` which preserves the full comment including the `---` prefix
  // that the parser needs for annotation detection.
  const docComments = node.comments
    .filter(comment => comment.raw.trim().length > 0)
    .map(comment => comment.raw.trim())
    .join('\n');

  if (docComments.length === 0) {
    return undefined;
  }

  return parseDocComment(docComments);
}

/**
 * Extracts and parses doc comments associated with a function declaration.
 * Doc comments for functions are usually the comments immediately preceding the function.
 * @deprecated Use getDocComment instead
 */
export function getFunctionDocComment(node: FunctionDeclaration): ParsedDocComment | undefined {
  return getDocComment(node);
}

/**
 * For backward compatibility - returns plain string description
 */
export function getFunctionDocCommentString(node: FunctionDeclaration): string | undefined {
  const parsed = getFunctionDocComment(node);
  if (!parsed) {
    return undefined;
  }

  let result = parsed.description;
  if (parsed.params.length > 0) {
    result += '\n\n**Parameters:**\n';
    for (const param of parsed.params) {
      result += `- \`${param.name}\`${param.type ? `: *${param.type}*` : ''} - ${param.description}\n`;
    }
  }
  if (parsed.returns.length > 0) {
    result += '\n**Returns:**\n';
    for (const ret of parsed.returns) {
      result += `- ${ret.type ? `\`${ret.type}\` ` : ''}${ret.description}\n`;
    }
  }
  if (parsed.deprecated) {
    result += '\n**@deprecated**';
  }
  return result;
}
