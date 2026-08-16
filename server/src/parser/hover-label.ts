import { FunctionDeclaration, FunctionParameter } from './statements';
import { Identifier, MemberExpression, VarargLiteral } from './expressions';
import { BuiltinFunctionInfo, Builtins } from './builtins';
import { Bounds } from './types';

/**
 * Represents a function signature with semantic token information for hover display.
 */
export interface HoverLabel {
  /** The function name */
  name: string;
  /** Parameter information */
  parameters: ParameterInfo[];
  /** Return type information */
  returnType?: string;
  /** Whether this is a method (obj:method()) */
  isMethod: boolean;
  /** The object/table this method belongs to (if method) */
  methodOwner?: string;
  /** Semantic token ranges for syntax highlighting */
  tokens: SemanticTokenRange[];
}

export interface ParameterInfo {
  name: string;
  type?: string;
  optional: boolean;
  description?: string;
}

export interface SemanticTokenRange {
  start: number;
  length: number;
  tokenType: string;
  tokenModifiers?: string[];
}

/**
 * Token types for semantic highlighting in hover
 */
export const HoverTokenTypes = {
  keyword: 'keyword',
  function: 'function',
  parameter: 'parameter',
  type: 'type',
  punctuation: 'punctuation',
  operator: 'operator',
  string: 'string',
  number: 'number',
  comment: 'comment',
  variable: 'variable',
  property: 'property',
  annotation: 'annotation',
} as const;

/**
 * Builds a hover label (function signature) with semantic token information
 * for a builtin function.
 */
export function buildBuiltinHoverLabel(name: string, info: BuiltinFunctionInfo): HoverLabel {
  const signature = info.sig || `${name}()`;
  const tokens: SemanticTokenRange[] = [];
  let offset = 0;

  // Parse the signature to extract tokens
  // Format: "name( param1, param2, ... )"
  const nameMatch = signature.match(/^(\w+)/);
  if (nameMatch) {
    tokens.push({
      start: offset,
      length: nameMatch[1].length,
      tokenType: HoverTokenTypes.function,
    });
    offset += nameMatch[1].length;
  }

  // Process the rest of the signature
  const rest = signature.slice(offset);
  tokens.push(...tokenizeSignature(rest, offset));

  // Extract parameters from builtin info
  const parameters: ParameterInfo[] = [];
  if (info.params) {
    for (const paramDesc of info.params) {
      // Parse param description like "x: The x coordinate..."
      const paramMatch = paramDesc.match(/^(\w+):\s*(.*)$/);
      if (paramMatch) {
        parameters.push({
          name: paramMatch[1],
          description: paramMatch[2],
          optional: paramDesc.includes('Optional') || paramDesc.includes('omitted'),
        });
      }
    }
  }

  return {
    name,
    parameters,
    tokens,
    isMethod: false,
  };
}

/**
 * Builds a hover label for a user-defined function from its AST node.
 */
export function buildUserFunctionHoverLabel(node: FunctionDeclaration): HoverLabel {
  const tokens: SemanticTokenRange[] = [];
  let offset = 0;
  let name = 'function';
  let isMethod = false;
  let methodOwner: string | undefined;

  // Determine function name
  if (node.identifier) {
    if (node.identifier.type === 'Identifier') {
      name = node.identifier.name;
      tokens.push({
        start: offset,
        length: name.length,
        tokenType: HoverTokenTypes.function,
      });
      offset += name.length;
    } else if (node.identifier.type === 'MemberExpression') {
      // Method syntax: obj:method() or obj.method()
      const parentName = getMemberExpressionParentName(node.identifier);
      const methodName = getMemberExpressionName(node.identifier);
      const isColon = node.identifier.indexer === ':';
      if (parentName && methodName) {
        methodOwner = parentName;
        name = methodName;
        isMethod = true;

        // Add owner
        tokens.push({
          start: offset,
          length: parentName.length,
          tokenType: HoverTokenTypes.variable,
        });
        offset += parentName.length;

        // Add colon or dot
        const separator = isColon ? ':' : '.';
        tokens.push({
          start: offset,
          length: separator.length,
          tokenType: HoverTokenTypes.punctuation,
        });
        offset += separator.length;

        // Add method name
        tokens.push({
          start: offset,
          length: methodName.length,
          tokenType: HoverTokenTypes.function,
        });
        offset += methodName.length;
      }
    }
  }

  // Add opening parenthesis
  tokens.push({
    start: offset,
    length: 1,
    tokenType: HoverTokenTypes.punctuation,
  });
  offset += 1;

  // Process parameters
  const parameters: ParameterInfo[] = [];
  if (node.parameters && node.parameters.length > 0) {
    for (let i = 0; i < node.parameters.length; i++) {
      const param = node.parameters[i];
      if (param.type === 'Identifier') {
        const paramName = param.name;
        parameters.push({
          name: paramName,
          optional: false, // Lua doesn't have explicit optional params
        });

        if (i > 0) {
          // Add comma
          tokens.push({
            start: offset,
            length: 1,
            tokenType: HoverTokenTypes.punctuation,
          });
          offset += 1;
          // Add space
          tokens.push({
            start: offset,
            length: 1,
            tokenType: HoverTokenTypes.punctuation,
          });
          offset += 1;
        }

        tokens.push({
          start: offset,
          length: paramName.length,
          tokenType: HoverTokenTypes.parameter,
        });
        offset += paramName.length;
      } else if (param.type === 'VarargLiteral') {
        // Handle varargs (...)
        tokens.push({
          start: offset,
          length: 3,
          tokenType: HoverTokenTypes.operator,
        });
        offset += 3;
        parameters.push({
          name: '...',
          optional: true,
        });
      }
    }
  }

  // Add closing parenthesis
  tokens.push({
    start: offset,
    length: 1,
    tokenType: HoverTokenTypes.punctuation,
  });
  offset += 1;

  return {
    name,
    parameters,
    tokens,
    isMethod,
    methodOwner,
  };
}

/**
 * Tokenizes a function signature string into semantic tokens.
 */
function tokenizeSignature(signature: string, baseOffset: number): SemanticTokenRange[] {
  const tokens: SemanticTokenRange[] = [];
  let offset = baseOffset;

  // Simple tokenizer for signature strings like "( x, y, [r,] [col] )"
  let i = 0;
  while (i < signature.length) {
    const char = signature[i];

    if (char === '(' || char === ')' || char === ',' || char === '[' || char === ']') {
      tokens.push({
        start: offset,
        length: 1,
        tokenType: HoverTokenTypes.punctuation,
      });
      offset++;
      i++;
    } else if (char === ' ') {
      tokens.push({
        start: offset,
        length: 1,
        tokenType: HoverTokenTypes.punctuation,
      });
      offset++;
      i++;
    } else if (/[a-zA-Z_]/.test(char)) {
      // Identifier (parameter name or type)
      let j = i;
      while (j < signature.length && /[a-zA-Z0-9_]/.test(signature[j])) {
        j++;
      }
      const ident = signature.slice(i, j);
      
      // Check if it looks like a type (capitalized or known types)
      const isType = /^[A-Z]/.test(ident) || ['number', 'string', 'boolean', 'table', 'function', 'thread', 'userdata'].includes(ident.toLowerCase());
      
      tokens.push({
        start: offset,
        length: ident.length,
        tokenType: isType ? HoverTokenTypes.type : HoverTokenTypes.parameter,
      });
      offset += ident.length;
      i = j;
    } else {
      // Other characters (operators, etc.)
      tokens.push({
        start: offset,
        length: 1,
        tokenType: HoverTokenTypes.operator,
      });
      offset++;
      i++;
    }
  }

  return tokens;
}

/**
 * Converts a HoverLabel to a markdown code block with syntax highlighting.
 */
export function hoverLabelToMarkdown(label: HoverLabel): string {
  let signature = '';
  
  if (label.isMethod && label.methodOwner) {
    signature += `${label.methodOwner}:${label.name}(`;
  } else {
    signature += `${label.name}(`;
  }

  for (let i = 0; i < label.parameters.length; i++) {
    if (i > 0) {
      signature += ', ';
    }
    const param = label.parameters[i];
    signature += param.name;
    if (param.type) {
      signature += `: ${param.type}`;
    }
  }

  signature += ')';

  if (label.returnType) {
    signature += `: ${label.returnType}`;
  }

  return `\`\`\`lua\n${signature}\n\`\`\``;
}

/**
 * Helper to get the parent name from a member expression (e.g., "obj" in "obj:method")
 */
function getMemberExpressionParentName(node: MemberExpression): string | undefined {
  if (node.base.type === 'Identifier') {
    return node.base.name;
  }
  return undefined;
}

/**
 * Helper to get the method/property name from a member expression
 */
function getMemberExpressionName(node: MemberExpression): string | undefined {
  if (node.identifier.type === 'Identifier') {
    return node.identifier.name;
  }
  return undefined;
}