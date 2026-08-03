/* eslint-disable @typescript-eslint/no-unsafe-call */
import * as assert from 'assert';
import { parsedDocCommentToMarkdown, buildBuiltinMarkdown, buildUserFunctionMarkdown } from '../hover-description';
import { ParsedDocComment } from '../doc-comment';

describe('parsedDocCommentToMarkdown', () => {
  it('should convert empty doc comment to empty string', () => {
    const doc: ParsedDocComment = {
      description: '',
      params: [],
      returns: [],
      fields: [],
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.strictEqual(result, '');
  });

  it('should convert description only', () => {
    const doc: ParsedDocComment = {
      description: 'This is a test function',
      params: [],
      returns: [],
      fields: [],
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.strictEqual(result, 'This is a test function');
  });

  it('should convert params', () => {
    const doc: ParsedDocComment = {
      description: '',
      params: [
        { name: 'x', type: 'number', description: 'The x coordinate' },
        { name: 'y', type: 'number', description: 'The y coordinate' },
      ],
      returns: [],
      fields: [],
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.ok(result.includes('### Parameters'));
    assert.ok(result.includes('`x`: *number* — The x coordinate'));
    assert.ok(result.includes('`y`: *number* — The y coordinate'));
  });

  it('should convert params without type', () => {
    const doc: ParsedDocComment = {
      description: '',
      params: [
        { name: 'x', description: 'The x coordinate' },
      ],
      returns: [],
      fields: [],
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.ok(result.includes('`x` — The x coordinate'));
    assert.ok(!result.includes('*number*'));
  });

  it('should convert returns', () => {
    const doc: ParsedDocComment = {
      description: '',
      params: [],
      returns: [
        { type: 'number', description: 'The result' },
        { type: 'string', description: 'Error message' },
      ],
      fields: [],
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.ok(result.includes('### Returns'));
    assert.ok(result.includes('`number` The result'));
    assert.ok(result.includes('`string` Error message'));
  });

  it('should convert returns without type', () => {
    const doc: ParsedDocComment = {
      description: '',
      params: [],
      returns: [
        { description: 'The result' },
      ],
      fields: [],
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.ok(result.includes('The result'));
    assert.ok(!result.includes('`number`'));
  });

  it('should convert fields', () => {
    const doc: ParsedDocComment = {
      description: '',
      params: [],
      returns: [],
      fields: [
        { name: 'x', type: 'number', description: 'X coordinate' },
        { name: 'y', type: 'number', description: 'Y coordinate' },
      ],
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.ok(result.includes('### Fields'));
    assert.ok(result.includes('`x`: *number* — X coordinate'));
    assert.ok(result.includes('`y`: *number* — Y coordinate'));
  });

  it('should convert type annotation', () => {
    const doc: ParsedDocComment = {
      description: '',
      params: [],
      returns: [],
      fields: [],
      type: 'number',
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.ok(result.includes('**Type:** `number`'));
  });

  it('should convert class annotation', () => {
    const doc: ParsedDocComment = {
      description: '',
      params: [],
      returns: [],
      fields: [],
      class: 'MyClass',
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.ok(result.includes('**Class:** `MyClass`'));
  });

  it('should convert alias annotation', () => {
    const doc: ParsedDocComment = {
      description: '',
      params: [],
      returns: [],
      fields: [],
      alias: 'MyType',
      type: 'number|string',
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.ok(result.includes('**Alias:** `MyType` = `number|string`'));
  });

  it('should convert enum annotation', () => {
    const doc: ParsedDocComment = {
      description: '',
      params: [],
      returns: [],
      fields: [],
      enum: 'MyEnum',
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.ok(result.includes('**Enum:** `MyEnum`'));
  });

  it('should convert see references', () => {
    const doc: ParsedDocComment = {
      description: '',
      params: [],
      returns: [],
      fields: [],
      see: [
        { reference: 'otherFunction' },
        { reference: 'http://example.com' },
      ],
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.ok(result.includes('### See Also'));
    assert.ok(result.includes('[otherFunction](otherFunction)'));
    assert.ok(result.includes('[http://example.com](http://example.com)'));
  });

  it('should convert deprecated flag', () => {
    const doc: ParsedDocComment = {
      description: '',
      params: [],
      returns: [],
      fields: [],
      deprecated: true,
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.ok(result.includes('⚠️ Deprecated'));
  });

  it('should combine all parts', () => {
    const doc: ParsedDocComment = {
      description: 'Test function',
      params: [{ name: 'x', type: 'number', description: 'X coord' }],
      returns: [{ type: 'number', description: 'Result' }],
      fields: [],
      type: 'number',
      deprecated: true,
    };
    const result = parsedDocCommentToMarkdown(doc);
    assert.ok(result.includes('Test function'));
    assert.ok(result.includes('### Parameters'));
    assert.ok(result.includes('### Returns'));
    assert.ok(result.includes('**Type:** `number`'));
    assert.ok(result.includes('⚠️ Deprecated'));
  });
});

describe('buildBuiltinMarkdown', () => {
  it('should build markdown for builtin with signature', () => {
    const info = {
      sig: 'circ( x, y, [r,] [col] )',
      desc: 'Draws a circle',
      params: ['x: The x coordinate', 'y: The y coordinate'],
      deprecated: false,
    };

    const result = buildBuiltinMarkdown('circ', info);
    assert.ok(result.includes('## circ'));
    assert.ok(result.includes('```lua'));
    assert.ok(result.includes('circ( x, y, [r,] [col] )'));
    assert.ok(result.includes('Draws a circle'));
    assert.ok(result.includes('### Parameters'));
    assert.ok(result.includes('x: The x coordinate'));
  });

  it('should include parsed doc comment if provided', () => {
    const info = {
      sig: 'circ( x, y )',
      desc: 'Draws a circle',
      params: [],
      deprecated: false,
    };

    const parsedDoc: ParsedDocComment = {
      description: 'Custom description',
      params: [{ name: 'x', type: 'number', description: 'X coord' }],
      returns: [],
      fields: [],
    };

    const result = buildBuiltinMarkdown('circ', info, parsedDoc);
    assert.ok(result.includes('Custom description'));
    assert.ok(result.includes('### Parameters'));
    assert.ok(result.includes('`x`: *number* — X coord'));
  });

  it('should show deprecated notice', () => {
    const info = {
      sig: 'oldFunc()',
      desc: 'Old function',
      params: [],
      deprecated: true,
    };

    const result = buildBuiltinMarkdown('oldFunc', info);
    assert.ok(result.includes('⚠️ Deprecated'));
  });
});

describe('buildUserFunctionMarkdown', () => {
  it('should build markdown for user function', () => {
    const parsedDoc: ParsedDocComment = {
      description: 'User function',
      params: [{ name: 'x', type: 'number', description: 'X coord' }],
      returns: [{ type: 'number', description: 'Result' }],
      fields: [],
    };

    const result = buildUserFunctionMarkdown('myFunc', parsedDoc);
    assert.ok(result.includes('## myFunc'));
    assert.ok(result.includes('User function'));
    assert.ok(result.includes('### Parameters'));
    assert.ok(result.includes('### Returns'));
  });

  it('should handle method syntax', () => {
    const parsedDoc: ParsedDocComment = {
      description: 'Method',
      params: [{ name: 'self', description: 'Self' }],
      returns: [],
      fields: [],
    };

    const result = buildUserFunctionMarkdown('move', parsedDoc, true, 'player');
    assert.ok(result.includes('## player:move'));
    assert.ok(result.includes('Method'));
  });

  it('should handle function without params or returns', () => {
    const parsedDoc: ParsedDocComment = {
      description: 'Simple function',
      params: [],
      returns: [],
      fields: [],
    };

    const result = buildUserFunctionMarkdown('simple', parsedDoc);
    assert.ok(result.includes('## simple'));
    assert.ok(result.includes('Simple function'));
    assert.ok(!result.includes('### Parameters'));
    assert.ok(!result.includes('### Returns'));
  });
});