import {
  DocumentSemanticTokensProvider,
  Position,
  ProviderResult,
  SemanticTokensBuilder,
  TextDocument,
  Range,
  SemanticTokensLegend,
  SemanticTokens,
} from 'vscode';

/**
 * Semantic token types for Lua/PICO-8
 * These should match the server's hover token types for consistency
 */
const tokenTypes: string[] = [
  'keyword',       // function, local, if, then, else, end, etc.
  'function',      // function names
  'parameter',     // function parameters
  'variable',      // variable names
  'type',          // type annotations
  'string',        // string literals
  'number',        // numeric literals
  'comment',       // comments
  'annotation',    // doc comment annotations (@param, @return, etc.)
  'operator',      // operators (+, -, *, /, etc.)
  'punctuation',   // punctuation ((), {}, [], ,, ;, etc.)
  'property',      // object properties/table fields
  'constant',      // constants (true, false, nil)
  'namespace',     // module/table names
];

const tokenModifiers: string[] = [
  'declaration',   // variable/function declaration
  'readonly',      // readonly variables
  'deprecated',    // deprecated symbols
  'async',         // async functions
];

export const legend = new SemanticTokensLegend(tokenTypes, tokenModifiers);

/**
 * Tokenizes a doc comment line, highlighting annotations like @param, @return, etc.
 */
function tokenizeDocComment(
  line: string,
  startIndex: number,
  length: number,
  lineNumber: number,
  tokensBuilder: SemanticTokensBuilder
): void {
  let i = startIndex;

  // Skip the initial -- or ---
  if (line[i] === '-' && i + 1 < length && line[i + 1] === '-') {
    i += 2;
    if (i < length && line[i] === '-') {
      i++; // Skip third dash for ---
    }
  }

  // Skip whitespace after comment prefix
  while (i < length && /\s/.test(line[i])) {
    i++;
  }

  // Check for annotation (@param, @return, @field, @type, @class, @alias, @enum, @see, @deprecated)
  const annotationMatch = /^@(\w+)/.exec(line.slice(i));
  if (annotationMatch) {
    const annotationName = annotationMatch[1];
    const annotationLength = annotationMatch[0].length; // includes @

    // Tokenize the @annotation as 'annotation' type
    tokensBuilder.push(
      new Range(new Position(lineNumber, i), new Position(lineNumber, i + annotationLength)),
      'annotation',
      [],
    );

    i += annotationLength;

    // Skip whitespace after annotation
    while (i < length && /\s/.test(line[i])) {
      i++;
    }

    // The rest of the line is regular comment text
    if (i < length) {
      tokensBuilder.push(
        new Range(new Position(lineNumber, i), new Position(lineNumber, length)),
        'comment',
        [],
      );
    }
  } else {
    // Not an annotation, treat as regular comment
    tokensBuilder.push(
      new Range(new Position(lineNumber, startIndex), new Position(lineNumber, length)),
      'comment',
      [],
    );
  }
}

/**
 * Simple Lua tokenizer for semantic tokens
 * This is a basic implementation - a full implementation would use the parser AST
 */
function tokenizeLuaLine(line: string, lineNumber: number, tokensBuilder: SemanticTokensBuilder): void {
  let i = 0;
  const length = line.length;

  // Keywords in Lua
  const keywords = new Set([
    'and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function',
    'goto', 'if', 'in', 'local', 'nil', 'not', 'or', 'repeat', 'return',
    'then', 'true', 'until', 'while',
  ]);

  // PICO-8 specific globals/builtins
  const pico8Builtins = new Set([
    'circ', 'circfill', 'rect', 'rectfill', 'line', 'pset', 'pget', 'color',
    'cls', 'camera', 'clip', 'cursor', 'print', 'spr', 'sspr', 'map', 'mget',
    'mset', 'fget', 'fset', 'sget', 'sset', 'btn', 'btnp', 'peek', 'poke',
    'memcpy', 'memset', 'dget', 'dset', 'cartdata', 'reload', 'cstore',
    'folder', 'cd', 'ls', 'dir', 'mkdir', 'rm', 'cp', 'mv', 'load', 'save',
    'run', 'resume', 'exit', 'reboot', 'shutdown', 'info', 'time', 't',
    'stat', 'assert', 'error', 'print', 'type', 'tostring', 'tonumber',
    'pairs', 'ipairs', 'next', 'select', 'unpack', 'table', 'string', 'math',
    'coroutine', 'debug', 'package', 'os', 'io', '_G', '_VERSION',
  ]);

  while (i < length) {
    const char = line[i];

    // Skip whitespace
    if (/\s/.test(char)) {
      i++;
      continue;
    }

    // Comments (-- or //)
    if (char === '-' && i + 1 < length && line[i + 1] === '-') {
      // Check if this is a doc comment (--- or --@)
      const isDocComment = (i + 2 < length && line[i + 2] === '-') || (i + 2 < length && line[i + 2] === '@');
      
      if (isDocComment) {
        // Tokenize the doc comment with annotation highlighting
        tokenizeDocComment(line, i, length, lineNumber, tokensBuilder);
      } else {
        tokensBuilder.push(
          new Range(new Position(lineNumber, i), new Position(lineNumber, length)),
          'comment',
          [],
        );
      }
      break;
    }
    if (char === '/' && i + 1 < length && line[i + 1] === '/') {
      tokensBuilder.push(
        new Range(new Position(lineNumber, i), new Position(lineNumber, length)),
        'comment',
        [],
      );
      break;
    }

    // Strings
    if (char === '"' || char === "'" || (char === '[' && i + 1 < length && (line[i + 1] === '[' || line[i + 1] === '='))) {
      const quote = char;
      let j = i + 1;
      let isLongString = false;
      
      if (quote === '[') {
        isLongString = true;
        let eqCount = 0;
        while (j < length && line[j] === '=') {
          eqCount++;
          j++;
        }
        if (j < length && line[j] === '[') {
          j++;
          // Find closing bracket
          while (j < length) {
            if (line[j] === ']' && j + 1 + eqCount < length) {
              let match = true;
              for (let k = 1; k <= eqCount; k++) {
                if (line[j + k] !== '=') {
                  match = false;
                  break;
                }
              }
              if (match && line[j + eqCount + 1] === ']') {
                j += eqCount + 2;
                break;
              }
            }
            j++;
          }
        }
      } else {
        // Regular string
        while (j < length) {
          if (line[j] === '\\' && j + 1 < length) {
            j += 2; // Skip escaped character
          } else if (line[j] === quote) {
            j++;
            break;
          } else {
            j++;
          }
        }
      }

      tokensBuilder.push(
        new Range(new Position(lineNumber, i), new Position(lineNumber, j)),
        'string',
        [],
      );
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(char) || (char === '.' && i + 1 < length && /[0-9]/.test(line[i + 1]))) {
      let j = i;
      if (line[j] === '0' && j + 1 < length && (line[j + 1] === 'x' || line[j + 1] === 'X')) {
        // Hex
        j += 2;
        while (j < length && /[0-9a-fA-F]/.test(line[j])) j++;
      } else {
        // Decimal
        while (j < length && /[0-9]/.test(line[j])) j++;
        if (j < length && line[j] === '.') {
          j++;
          while (j < length && /[0-9]/.test(line[j])) j++;
        }
        if (j < length && (line[j] === 'e' || line[j] === 'E')) {
          j++;
          if (j < length && (line[j] === '+' || line[j] === '-')) j++;
          while (j < length && /[0-9]/.test(line[j])) j++;
        }
      }
      tokensBuilder.push(
        new Range(new Position(lineNumber, i), new Position(lineNumber, j)),
        'number',
        [],
      );
      i = j;
      continue;
    }

    // Identifiers and keywords
    if (/[a-zA-Z_]/.test(char)) {
      let j = i;
      while (j < length && /[a-zA-Z0-9_]/.test(line[j])) j++;
      const ident = line.slice(i, j);

      let tokenType: string;
      if (keywords.has(ident)) {
        tokenType = 'keyword';
      } else if (pico8Builtins.has(ident)) {
        tokenType = 'function';
      } else if (ident === 'true' || ident === 'false' || ident === 'nil') {
        tokenType = 'constant';
      } else {
        // Check if it's a function call (followed by '(')
        let k = j;
        while (k < length && /\s/.test(line[k])) k++;
        if (k < length && line[k] === '(') {
          tokenType = 'function';
        } else {
          tokenType = 'variable';
        }
      }

      tokensBuilder.push(
        new Range(new Position(lineNumber, i), new Position(lineNumber, j)),
        tokenType,
        [],
      );
      i = j;
      continue;
    }

    // Operators and punctuation
    const twoChar = line.slice(i, i + 2);
    const operators = new Set(['==', '~=', '<=', '>=', '..', '+=', '-=', '*=', '/=', '^=', '%=', '..=']);
    const punctuation = new Set(['(', ')', '{', '}', '[', ']', ',', ';', ':', '.', '+', '-', '*', '/', '^', '%', '#', '=', '<', '>']);

    if (operators.has(twoChar)) {
      tokensBuilder.push(
        new Range(new Position(lineNumber, i), new Position(lineNumber, i + 2)),
        'operator',
        [],
      );
      i += 2;
      continue;
    }

    if (punctuation.has(char)) {
      const type = (['+', '-', '*', '/', '^', '%', '#', '=', '<', '>'].includes(char)) ? 'operator' : 'punctuation';
      tokensBuilder.push(
        new Range(new Position(lineNumber, i), new Position(lineNumber, i + 1)),
        type,
        [],
      );
      i++;
      continue;
    }

    // Unknown character, skip
    i++;
  }
}

const provider: DocumentSemanticTokensProvider = {
  provideDocumentSemanticTokens(document: TextDocument): ProviderResult<SemanticTokens> {
    const tokensBuilder = new SemanticTokensBuilder(legend);

    let inLua = false;
    for (let i = 0; i < document.lineCount; i++) {
      const line = document.lineAt(i);

      // Look for tokens defining beginning/end of Lua code
      if (line.text == '__lua__') {
        inLua = true;
        continue;
      } else if (inLua && [ '__gfx__', '__label__', '__gff__', '__map__', '__sfx__', '__music__' ].includes(line.text)) {
        inLua = false;
        continue;
      }

      // Skip providing more tokens if we're not in Lua
      if (!inLua) {
        continue;
      }

      // Tokenize the line
      tokenizeLuaLine(line.text, i, tokensBuilder);
    }

    return tokensBuilder.build();
  },
};

export default provider;
