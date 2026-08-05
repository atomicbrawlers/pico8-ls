import { isIdentifierPart } from './lexer';

/**
 * Extracts the identifier at the given position.
 * e.g., if text is "player.health = 10" and position is at "health",
 * returns "health"
 */
export function identifierAtPosition(position: number, text: string): string {
  let i;
  for (i = position; i >= 0; i--) {
    if (!isIdentifierPart(text.charCodeAt(i))) {
      i++;
      break;
    }
  }
  const begin = i;

  for (i = position; i < text.length; i++) {
    if (!isIdentifierPart(text.charCodeAt(i))) {
      break;
    }
  }
  const end = i;

  return text.substring(begin, end);
}

export interface MemberExpressionResult {
  expression: string;
  start: number;
  end: number;
}

/**
 * Extracts the full member expression at the given position.
 * e.g., if text is "player.health = 10" and position is at "health" or "player",
 * returns { expression: "player.health", start: 11, end: 23 }
 */
export function memberExpressionAtPosition(position: number, text: string): MemberExpressionResult {
  // First get the identifier at the position
  const identifier = identifierAtPosition(position, text);
  if (!identifier) {
    return { expression: '', start: position, end: position };
  }

  // Find the start and end of the identifier at the cursor position
  let identStart = position;
  for (let i = position; i >= 0; i--) {
    if (!isIdentifierPart(text.charCodeAt(i))) {
      identStart = i + 1;
      break;
    }
    if (i === 0) {
      identStart = 0;
    }
  }

  let identEnd = position;
  for (let i = position; i < text.length; i++) {
    if (!isIdentifierPart(text.charCodeAt(i))) {
      identEnd = i;
      break;
    }
    if (i === text.length - 1) {
      identEnd = text.length;
      break;
    }
  }

  // Now walk backwards from the identifier start to find dots/colons
  let start = identStart;
  for (let i = identStart - 1; i >= 0; i--) {
    const char = text[i];
    if (char === '.' || char === ':') {
      // Check if the character before the dot/colon is an identifier part
      // (to avoid matching things like "..." or "::")
      if (i > 0 && isIdentifierPart(text.charCodeAt(i - 1))) {
        start = i - 1;
        // Continue walking back to find the beginning of the base identifier
        for (let j = i - 1; j >= 0; j--) {
          if (!isIdentifierPart(text.charCodeAt(j))) {
            start = j + 1;
            break;
          }
          if (j === 0) {
            start = 0;
          }
        }
      }
    } else if (!isIdentifierPart(text.charCodeAt(i))) {
      // Stop if we hit a non-identifier character that's not a dot/colon
      break;
    }
  }

  // Also walk forwards from the identifier end to find dots/colons
  // (in case cursor is on the base identifier like "player" in "player.health")
  let end = identEnd;
  for (let i = identEnd; i < text.length; i++) {
    const char = text[i];
    if (char === '.' || char === ':') {
      // Check if the character after the dot/colon is an identifier part
      if (i + 1 < text.length && isIdentifierPart(text.charCodeAt(i + 1))) {
        // Continue walking forward to find the end of the full expression
        for (let j = i + 1; j < text.length; j++) {
          if (!isIdentifierPart(text.charCodeAt(j))) {
            end = j;
            break;
          }
          if (j === text.length - 1) {
            end = text.length;
          }
        }
      }
    } else if (!isIdentifierPart(text.charCodeAt(i))) {
      // Stop if we hit a non-identifier character that's not a dot/colon
      break;
    }
  }

  return {
    expression: text.substring(start, end),
    start,
    end
  };
}