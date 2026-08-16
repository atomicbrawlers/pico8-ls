/* eslint-disable @typescript-eslint/no-unsafe-call */
import * as assert from 'assert';
import { 
  hoverLabelToMarkdownWithTokens, 
  createHoverMarkupContent, 
  combineHoverContent,
  buildBuiltinHoverContent,
  buildUserFunctionHoverContent,
  HoverSemanticTokenLegend 
} from '../hover-markdown';
import { HoverLabel } from '../hover-label';
import { ParsedDocComment } from '../doc-comment';
import { MarkupKind } from 'vscode-languageserver-types';

describe('hoverLabelToMarkdownWithTokens', () => {
  it('should convert simple function label to markdown with tokens', () => {
    const label: HoverLabel = {
      name: 'myFunc',
      parameters: [
        { name: 'x', type: 'number', optional: false },
        { name: 'y', type: 'string', optional: true },
      ],
      returnType: 'boolean',
      isMethod: false,
      tokens: [],
    };

    const result = hoverLabelToMarkdownWithTokens(label);
    
    assert.ok(result.markdown.includes('```lua'));
    assert.ok(result.markdown.includes('myFunc(x: number, y: string): boolean'));
    assert.ok(result.markdown.endsWith('```'));
    assert.ok(result.tokens.length > 0);
  });

  it('should convert method label to markdown with tokens', () => {
    const label: HoverLabel = {
      name: 'move',
      parameters: [
        { name: 'self', optional: false },
        { name: 'speed', type: 'number', optional: false },
      ],
      isMethod: true,
      methodOwner: 'player',
      tokens: [],
    };

    const result = hoverLabelToMarkdownWithTokens(label);
    
    assert.ok(result.markdown.includes('player:move(self, speed: number)'));
    assert.ok(result.tokens.length > 0);
    
    // Check that tokens include variable, punctuation, function, parameter, type
    const tokenTypes = result.tokens.map(t => t.tokenType);
    assert.ok(tokenTypes.includes('variable')); // player
    assert.ok(tokenTypes.includes('punctuation')); // : and ( )
    assert.ok(tokenTypes.includes('function')); // move
    assert.ok(tokenTypes.includes('parameter')); // self, speed
    assert.ok(tokenTypes.includes('type')); // number
  });

  it('should handle function without return type', () => {
    const label: HoverLabel = {
      name: 'voidFunc',
      parameters: [{ name: 'x', optional: false }],
      isMethod: false,
      tokens: [],
    };

    const result = hoverLabelToMarkdownWithTokens(label);
    
    assert.ok(result.markdown.includes('voidFunc(x)'));
    assert.ok(!result.markdown.includes(':'));
  });

  it('should handle function without parameters', () => {
    const label: HoverLabel = {
      name: 'noParams',
      parameters: [],
      returnType: 'number',
      isMethod: false,
      tokens: [],
    };

    const result = hoverLabelToMarkdownWithTokens(label);
    
    assert.ok(result.markdown.includes('noParams(): number'));
  });
});

describe('createHoverMarkupContent', () => {
  it('should create MarkupContent with markdown kind', () => {
    const markdown = '# Test\n\nSome content';
    const result = createHoverMarkupContent(markdown);
    
    assert.strictEqual(result.kind, MarkupKind.Markdown);
    assert.strictEqual(result.value, markdown);
  });
});

describe('combineHoverContent', () => {
  it('should combine signature and description', () => {
    const signature = '## func\n```lua\nfunc()\n```';
    const description = 'This is a description';
    
    const result = combineHoverContent(signature, description);
    
    assert.ok(result.includes(signature));
    assert.ok(result.includes(description));
    assert.ok(result.includes('\n\n'));
  });

  it('should return only signature if description is empty', () => {
    const signature = '## func\n```lua\nfunc()\n```';
    const description = '';
    
    const result = combineHoverContent(signature, description);
    
    assert.strictEqual(result, signature);
  });

  it('should return only signature if description is whitespace', () => {
    const signature = '## func\n```lua\nfunc()\n```';
    const description = '   \n  ';
    
    const result = combineHoverContent(signature, description);
    
    assert.strictEqual(result, signature);
  });
});

describe('buildBuiltinHoverContent', () => {
  it('should build hover content for builtin function', () => {
    const info = {
      sig: 'circ( x, y, [r,] [col] )',
      desc: 'Draws a circle',
      params: ['x: The x coordinate', 'y: The y coordinate'],
      deprecated: false,
    };

    const result = buildBuiltinHoverContent('circ', info);
    
    assert.strictEqual(result.kind, MarkupKind.Markdown);
    assert.ok(result.value.includes('```lua'));
    assert.ok(result.value.includes('circ( x, y, [r,] [col] )'));
    assert.ok(result.value.includes('Draws a circle'));
    assert.ok(result.value.includes('### Parameters'));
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

    const result = buildBuiltinHoverContent('circ', info, parsedDoc);
    
    assert.ok(result.value.includes('Custom description'));
    assert.ok(result.value.includes('### Parameters'));
    assert.ok(result.value.includes('`x`: *number*'));
  });

  it('should show deprecated notice', () => {
    const info = {
      sig: 'oldFunc()',
      desc: 'Old function',
      params: [],
      deprecated: true,
    };

    const result = buildBuiltinHoverContent('oldFunc', info);
    
    assert.ok(result.value.includes('⚠️ Deprecated'));
  });
});

describe('buildUserFunctionHoverContent', () => {
  it('should build hover content for user function', () => {
    const parsedDoc: ParsedDocComment = {
      description: 'User function',
      params: [{ name: 'x', type: 'number', description: 'X coord' }],
      returns: [{ type: 'number', description: 'Result' }],
      fields: [],
    };

    const result = buildUserFunctionHoverContent('myFunc', parsedDoc);
    
    assert.strictEqual(result.kind, MarkupKind.Markdown);
    assert.ok(result.value.includes('```lua'));
    assert.ok(result.value.includes('myFunc(x: number): number'));
    assert.ok(result.value.includes('User function'));
    assert.ok(result.value.includes('### Parameters'));
    assert.ok(result.value.includes('### Returns'));
  });

  it('should handle method syntax', () => {
    const parsedDoc: ParsedDocComment = {
      description: 'Method',
      params: [{ name: 'self', description: 'Self' }],
      returns: [],
      fields: [],
    };

    const result = buildUserFunctionHoverContent('move', parsedDoc, true, 'player');
    
    assert.ok(result.value.includes('```lua'));
    assert.ok(result.value.includes('player:move(self)'));
  });

  it('should handle function without params or returns', () => {
    const parsedDoc: ParsedDocComment = {
      description: 'Simple function',
      params: [],
      returns: [],
      fields: [],
    };

    const result = buildUserFunctionHoverContent('simple', parsedDoc);
    
    assert.ok(result.value.includes('```lua'));
    assert.ok(result.value.includes('Simple function'));
    assert.ok(!result.value.includes('### Parameters'));
    assert.ok(!result.value.includes('### Returns'));
  });

  it('should handle function with multiple return types', () => {
    const parsedDoc: ParsedDocComment = {
      description: 'Function with multiple returns',
      params: [],
      returns: [
        { type: 'number', description: 'First value' },
        { type: 'number', description: 'Second value' },
        { type: 'string', description: 'Status message' },
      ],
      fields: [],
    };

    const result = buildUserFunctionHoverContent('multiReturn', parsedDoc);
    
    assert.strictEqual(result.kind, MarkupKind.Markdown);
    assert.ok(result.value.includes('```lua'));
    assert.ok(result.value.includes('multiReturn(): number, number, string'));
    assert.ok(result.value.includes('Function with multiple returns'));
    assert.ok(result.value.includes('### Returns'));
    assert.ok(result.value.includes('`number` First value'));
    assert.ok(result.value.includes('`number` Second value'));
    assert.ok(result.value.includes('`string` Status message'));
  });
});

describe('HoverSemanticTokenLegend', () => {
  it('should have expected token types', () => {
    assert.ok(HoverSemanticTokenLegend.tokenTypes.includes('keyword'));
    assert.ok(HoverSemanticTokenLegend.tokenTypes.includes('function'));
    assert.ok(HoverSemanticTokenLegend.tokenTypes.includes('parameter'));
    assert.ok(HoverSemanticTokenLegend.tokenTypes.includes('variable'));
    assert.ok(HoverSemanticTokenLegend.tokenTypes.includes('type'));
    assert.ok(HoverSemanticTokenLegend.tokenTypes.includes('string'));
    assert.ok(HoverSemanticTokenLegend.tokenTypes.includes('number'));
    assert.ok(HoverSemanticTokenLegend.tokenTypes.includes('comment'));
    assert.ok(HoverSemanticTokenLegend.tokenTypes.includes('annotation'));
    assert.ok(HoverSemanticTokenLegend.tokenTypes.includes('operator'));
    assert.ok(HoverSemanticTokenLegend.tokenTypes.includes('punctuation'));
    assert.ok(HoverSemanticTokenLegend.tokenTypes.includes('property'));
  });

  it('should have expected token modifiers', () => {
    assert.ok(HoverSemanticTokenLegend.tokenModifiers.includes('declaration'));
    assert.ok(HoverSemanticTokenLegend.tokenModifiers.includes('readonly'));
    assert.ok(HoverSemanticTokenLegend.tokenModifiers.includes('deprecated'));
    assert.ok(HoverSemanticTokenLegend.tokenModifiers.includes('async'));
  });
});