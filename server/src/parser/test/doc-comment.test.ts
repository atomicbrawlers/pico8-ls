/* eslint-disable @typescript-eslint/no-unsafe-call */
import * as assert from 'assert';
import { parseDocComment, ParsedDocComment, getFunctionDocComment, getFunctionDocCommentString } from '../doc-comment';
import { FunctionDeclaration, Block } from '../statements';
import { Identifier, Comment_ } from '../expressions';
import { Bounds, CodeLocation } from '../types';
import ResolvedFile from '../file-resolver';

// Helper to create a mock function declaration with comments
function createMockFunction(comments: string[]): FunctionDeclaration {
  const file = new ResolvedFile('test', 'test');
  const ident: Identifier = {
    type: 'Identifier',
    name: 'testFunc',
    loc: {
      start: { line: 1, column: 1, index: 0, filename: file },
      end: { line: 1, column: 9, index: 8, filename: file },
    },
  };

  const block: Block = {
    type: 'Block',
    body: [],
    loc: {
      start: { line: 1, column: 1, index: 0, filename: file },
      end: { line: 1, column: 1, index: 0, filename: file },
    },
  };

  return {
    type: 'FunctionDeclaration',
    identifier: ident,
    parameters: [],
    block: block,
    isLocal: false,
    comments: comments.map(c => ({
      type: 'Comment',
      value: c,
      raw: c,
      loc: {
        start: { line: 1, column: 1, index: 0, filename: file },
        end: { line: 1, column: 1, index: 0, filename: file },
      },
    })) as Comment_[],
    loc: {
      start: { line: 1, column: 1, index: 0, filename: file },
      end: { line: 1, column: 1, index: 0, filename: file },
    },
  };
}

describe('parseDocComment', () => {
  it('should parse empty comment', () => {
    const result = parseDocComment('');
    assert.strictEqual(result.description, '');
    assert.deepStrictEqual(result.params, []);
    assert.deepStrictEqual(result.returns, []);
    assert.deepStrictEqual(result.fields, []);
  });

  it('should parse simple description', () => {
    const result = parseDocComment('--- This is a description\n--- Another line');
    assert.strictEqual(result.description, 'This is a description\nAnother line');
  });

  it('should parse simple description with two hyphens', () => {
    const result = parseDocComment('-- This is a description\n-- Another line');
    assert.strictEqual(result.description, 'This is a description\nAnother line');
  });

  it('should parse @param annotations', () => {
    const result = parseDocComment('---@param x number The x coordinate\n---@param y number The y coordinate');
    assert.strictEqual(result.params.length, 2);
    assert.deepStrictEqual(result.params[0], { name: 'x', type: 'number', description: 'The x coordinate' });
    assert.deepStrictEqual(result.params[1], { name: 'y', type: 'number', description: 'The y coordinate' });
  });

  it('should parse @param annotations with two hyphens', () => {
    const result = parseDocComment('--@param x number The x coordinate\n--@param y number The y coordinate');
    assert.strictEqual(result.params.length, 2);
    assert.deepStrictEqual(result.params[0], { name: 'x', type: 'number', description: 'The x coordinate' });
    assert.deepStrictEqual(result.params[1], { name: 'y', type: 'number', description: 'The y coordinate' });
  });

  it('should parse @param without type', () => {
    const result = parseDocComment('---@param x The x coordinate');
    assert.strictEqual(result.params.length, 1);
    assert.deepStrictEqual(result.params[0], { name: 'x', type: undefined, description: 'The x coordinate' });
  });

  it('should parse @param without type with two hyphens', () => {
    const result = parseDocComment('--@param x The x coordinate');
    assert.strictEqual(result.params.length, 1);
    assert.deepStrictEqual(result.params[0], { name: 'x', type: undefined, description: 'The x coordinate' });
  });

  it('should parse @return annotations', () => {
    const result = parseDocComment('---@return number The result\n---@return string Error message');
    assert.strictEqual(result.returns.length, 2);
    assert.deepStrictEqual(result.returns[0], { type: 'number', description: 'The result' });
    assert.deepStrictEqual(result.returns[1], { type: 'string', description: 'Error message' });
  });

  it('should parse @return annotations with two hyphens', () => {
    const result = parseDocComment('--@return number The result\n--@return string Error message');
    assert.strictEqual(result.returns.length, 2);
    assert.deepStrictEqual(result.returns[0], { type: 'number', description: 'The result' });
    assert.deepStrictEqual(result.returns[1], { type: 'string', description: 'Error message' });
  });

  it('should parse @return without type', () => {
    const result = parseDocComment('---@return The result');
    assert.strictEqual(result.returns.length, 1);
    assert.deepStrictEqual(result.returns[0], { type: undefined, description: 'The result' });
  });

  it('should parse @return without type with two hyphens', () => {
    const result = parseDocComment('--@return The result');
    assert.strictEqual(result.returns.length, 1);
    assert.deepStrictEqual(result.returns[0], { type: undefined, description: 'The result' });
  });

  it('should parse @field annotations', () => {
    const result = parseDocComment('---@field x number X coordinate\n---@field y number Y coordinate');
    assert.strictEqual(result.fields.length, 2);
    assert.deepStrictEqual(result.fields[0], { name: 'x', type: 'number', description: 'X coordinate' });
    assert.deepStrictEqual(result.fields[1], { name: 'y', type: 'number', description: 'Y coordinate' });
  });

  it('should parse @field annotations with two hyphens', () => {
    const result = parseDocComment('--@field x number X coordinate\n--@field y number Y coordinate');
    assert.strictEqual(result.fields.length, 2);
    assert.deepStrictEqual(result.fields[0], { name: 'x', type: 'number', description: 'X coordinate' });
    assert.deepStrictEqual(result.fields[1], { name: 'y', type: 'number', description: 'Y coordinate' });
  });

  it('should parse @type annotation', () => {
    const result = parseDocComment('---@type number');
    assert.strictEqual(result.type, 'number');
  });

  it('should parse @type annotation with two hyphens', () => {
    const result = parseDocComment('--@type number');
    assert.strictEqual(result.type, 'number');
  });

  it('should parse @class annotation', () => {
    const result = parseDocComment('---@class MyClass');
    assert.strictEqual(result.class, 'MyClass');
  });

  it('should parse @class annotation with two hyphens', () => {
    const result = parseDocComment('--@class MyClass');
    assert.strictEqual(result.class, 'MyClass');
  });

  it('should parse @class with parent', () => {
    const result = parseDocComment('---@class MyClass : BaseClass');
    assert.strictEqual(result.class, 'MyClass');
    assert.strictEqual(result.type, 'BaseClass');
  });

  it('should parse @class with parent with two hyphens', () => {
    const result = parseDocComment('--@class MyClass : BaseClass');
    assert.strictEqual(result.class, 'MyClass');
    assert.strictEqual(result.type, 'BaseClass');
  });

  it('should parse @alias annotation', () => {
    const result = parseDocComment('---@alias MyType number|string');
    assert.strictEqual(result.alias, 'MyType');
    assert.strictEqual(result.type, 'number|string');
  });

  it('should parse @alias annotation with two hyphens', () => {
    const result = parseDocComment('--@alias MyType number|string');
    assert.strictEqual(result.alias, 'MyType');
    assert.strictEqual(result.type, 'number|string');
  });

  it('should parse @enum annotation', () => {
    const result = parseDocComment('---@enum MyEnum');
    assert.strictEqual(result.enum, 'MyEnum');
  });

  it('should parse @enum annotation with two hyphens', () => {
    const result = parseDocComment('--@enum MyEnum');
    assert.strictEqual(result.enum, 'MyEnum');
  });

  it('should parse @see annotation', () => {
    const result = parseDocComment('---@see otherFunction\n---@see http://example.com');
    assert.strictEqual(result.see!.length, 2);
    assert.deepStrictEqual(result.see![0], { reference: 'otherFunction' });
    assert.deepStrictEqual(result.see![1], { reference: 'http://example.com' });
  });

  it('should parse @see annotation with two hyphens', () => {
    const result = parseDocComment('--@see otherFunction\n--@see http://example.com');
    assert.strictEqual(result.see!.length, 2);
    assert.deepStrictEqual(result.see![0], { reference: 'otherFunction' });
    assert.deepStrictEqual(result.see![1], { reference: 'http://example.com' });
  });

  it('should parse @deprecated annotation', () => {
    const result = parseDocComment('---@deprecated');
    assert.strictEqual(result.deprecated, true);
  });

  it('should parse @deprecated annotation with two hyphens', () => {
    const result = parseDocComment('--@deprecated');
    assert.strictEqual(result.deprecated, true);
  });

  it('should parse mixed annotations and description', () => {
    const input = `--- This is a description
---@param x number The x coordinate
---@return number The result
---@deprecated`;
    const result = parseDocComment(input);
    assert.strictEqual(result.description, 'This is a description');
    assert.strictEqual(result.params.length, 1);
    assert.strictEqual(result.returns.length, 1);
    assert.strictEqual(result.deprecated, true);
  });

  it('should parse mixed annotations and description with two hyphens', () => {
    const input = `-- This is a description
--@param x number The x coordinate
--@return number The result
--@deprecated`;
    const result = parseDocComment(input);
    assert.strictEqual(result.description, 'This is a description');
    assert.strictEqual(result.params.length, 1);
    assert.strictEqual(result.returns.length, 1);
    assert.strictEqual(result.deprecated, true);
  });

  it('should handle description after annotations', () => {
    const input = `---@param x number The x coordinate
--- This description comes after`;
    const result = parseDocComment(input);
    assert.strictEqual(result.description, 'This description comes after');
    assert.strictEqual(result.params.length, 1);
  });

  it('should handle description after annotations with two hyphens', () => {
    const input = `--@param x number The x coordinate
-- This description comes after`;
    const result = parseDocComment(input);
    assert.strictEqual(result.description, 'This description comes after');
    assert.strictEqual(result.params.length, 1);
  });

  it('should handle multiple description lines', () => {
    const input = `--- First line
--- Second line
---@param x number
--- Third line`;
    const result = parseDocComment(input);
    assert.strictEqual(result.description, 'First line\nSecond line');
    assert.strictEqual(result.params.length, 1);
  });

  it('should handle multiple description lines with two hyphens', () => {
    const input = `-- First line
-- Second line
--@param x number
-- Third line`;
    const result = parseDocComment(input);
    assert.strictEqual(result.description, 'First line\nSecond line');
    assert.strictEqual(result.params.length, 1);
  });
});

describe('getFunctionDocComment', () => {
  it('should return undefined for function without comments', () => {
    const func = createMockFunction([]);
    const result = getFunctionDocComment(func);
    assert.strictEqual(result, undefined);
  });

  it('should parse doc comments from function', () => {
    const func = createMockFunction([
      '--- This is a test function',
      '---@param x number The x coordinate',
      '---@return number The result',
    ]);
    const result = getFunctionDocComment(func);
    assert.ok(result);
    assert.strictEqual(result!.description, 'This is a test function');
    assert.strictEqual(result!.params.length, 1);
    assert.strictEqual(result!.returns.length, 1);
  });

  it('should parse doc comments from function with two hyphens', () => {
    const func = createMockFunction([
      '-- This is a test function',
      '--@param x number The x coordinate',
      '--@return number The result',
    ]);
    const result = getFunctionDocComment(func);
    assert.ok(result);
    assert.strictEqual(result!.description, 'This is a test function');
    assert.strictEqual(result!.params.length, 1);
    assert.strictEqual(result!.returns.length, 1);
  });

  it('should handle empty comment lines', () => {
    const func = createMockFunction([
      '---',
      '---@param x number',
      '---',
    ]);
    const result = getFunctionDocComment(func);
    assert.ok(result);
    assert.strictEqual(result!.params.length, 1);
  });

  it('should handle empty comment lines with two hyphens', () => {
    const func = createMockFunction([
      '--',
      '--@param x number',
      '--',
    ]);
    const result = getFunctionDocComment(func);
    assert.ok(result);
    assert.strictEqual(result!.params.length, 1);
  });
});

describe('getFunctionDocCommentString', () => {
  it('should return formatted markdown string', () => {
    const func = createMockFunction([
      '--- Test function',
      '---@param x number The x coordinate',
      '---@return number The result',
      '---@deprecated',
    ]);
    const result = getFunctionDocCommentString(func);
    assert.ok(result);
    assert.ok(result!.includes('Test function'));
    assert.ok(result!.includes('**Parameters:**'));
    assert.ok(result!.includes('`x`: *number* - The x coordinate'));
    assert.ok(result!.includes('**Returns:**'));
    assert.ok(result!.includes('`number` The result'));
    assert.ok(result!.includes('**@deprecated**'));
  });

  it('should return formatted markdown string with two hyphens', () => {
    const func = createMockFunction([
      '-- Test function',
      '--@param x number The x coordinate',
      '--@return number The result',
      '--@deprecated',
    ]);
    const result = getFunctionDocCommentString(func);
    assert.ok(result);
    assert.ok(result!.includes('Test function'));
    assert.ok(result!.includes('**Parameters:**'));
    assert.ok(result!.includes('`x`: *number* - The x coordinate'));
    assert.ok(result!.includes('**Returns:**'));
    assert.ok(result!.includes('`number` The result'));
    assert.ok(result!.includes('**@deprecated**'));
  });

  it('should return undefined for function without comments', () => {
    const func = createMockFunction([]);
    const result = getFunctionDocCommentString(func);
    assert.strictEqual(result, undefined);
  });
});