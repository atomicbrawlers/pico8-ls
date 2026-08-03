import { FunctionDeclaration } from './statements';

/**
 * Extracts doc comments associated with a function declaration.
 * Doc comments for functions are usually the comments immediately preceding the function.
 */
export function getFunctionDocComment(node: FunctionDeclaration): string | undefined {
  if (!node.comments || node.comments.length === 0) {
    return undefined;
  }

  // Look for comments immediately preceding the function declaration
  // In the current AST, `comments` property on an ASTNode holds leading comments.
  // We can join them or format them.

  const docComments = node.comments
    .filter(comment => comment.value.trim().length > 0)
    .map(comment => comment.value.trim())
    .join('\n');

  return docComments.length > 0 ? docComments : undefined;
}
