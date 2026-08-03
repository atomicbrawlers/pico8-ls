/* eslint-disable @typescript-eslint/no-unsafe-call */
import * as assert from 'assert';
import { buildBuiltinHoverLabel, buildUserFunctionHoverLabel, HoverTokenTypes } from '../hover-label';
import { FunctionDeclaration, Block, FunctionParameter } from '../statements';
import { Identifier, MemberExpression, VarargLiteral } from '../expressions';
import { BuiltinFunctionInfo } from '../builtins';
import ResolvedFile from '../file-resolver';

// Helper to create a mock function declaration
function createMockFunctionDeclaration(overrides: Partial<FunctionDeclaration> = {}): FunctionDeclaration {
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
    comments: [],
    loc: {
      start: { line: 1, column: 1, index: 0, filename: file },
      end: { line: 1, column: 1, index: 0, filename: file },
    },
    ...overrides,
  };
}

// Helper to create a mock member expression for method syntax
function createMemberExpression(baseName: string, methodName: string, isColon: boolean = true): MemberExpression {
  const file = new ResolvedFile('test', 'test');
  const base: Identifier = {
    type: 'Identifier',
    name: baseName,
    loc: { start: { line: 1, column: 1, index: 0, filename: file }, end: { line: 1, column: 1, index: 0, filename: file } },
  };
  const identifier: Identifier = {
    type: 'Identifier',
    name: methodName,
    loc: { start: { line: 1, column: 1, index: 0, filename: file }, end: { line: 1, column: 1, index: 0, filename: file } },
  };
  return {
    type: 'MemberExpression',
    base,
    indexer: isColon ? ':' : '.',
    identifier,
    loc: { start: { line: 1, column: 1, index: 0, filename: file }, end: { line: 1, column: 1, index: 0, filename: file } },
  };
}

describe('buildBuiltinHoverLabel', () => {
  it('should build label for builtin function with signature', () => {
    const info: BuiltinFunctionInfo = {
      sig: 'circ( x, y, [r,] [col] )',
      desc: 'Draws a circle shape, without fill.',
      params: [
        'x: The x coordinate of the center of the circle.',
        'y: The y coordinate of the center of the circle.',
        'r: The radius of the circle, in pixels. If omitted, the radius will be 4.',
        'col: The color of the circle and fill. If omitted, the color from the draw state is used.',
      ],
    };

    const label = buildBuiltinHoverLabel('circ', info);
    
    assert.strictEqual(label.name, 'circ');
    assert.strictEqual(label.isMethod, false);
    assert.ok(label.tokens.length > 0);
    // Check that function name is tokenized as function
    const funcToken = label.tokens.find(t => t.tokenType === HoverTokenTypes.function);
    assert.ok(funcToken);
    assert.strictEqual(funcToken.length, 'circ'.length);
  });

  it('should handle builtin without signature', () => {
    const info: BuiltinFunctionInfo = {
      desc: 'A function without signature',
    };

    const label = buildBuiltinHoverLabel('noSig', info);
    
    assert.strictEqual(label.name, 'noSig');
    assert.strictEqual(label.parameters.length, 0);
  });
});

describe('buildUserFunctionHoverLabel', () => {
  it('should build label for simple function', () => {
    const func = createMockFunctionDeclaration({
      identifier: {
        type: 'Identifier',
        name: 'myFunc',
        loc: { start: { line: 1, column: 1, index: 0, filename: new ResolvedFile('test', 'test') }, end: { line: 1, column: 7, index: 6, filename: new ResolvedFile('test', 'test') } },
      },
      parameters: [
        { type: 'Identifier', name: 'x', loc: { start: { line: 1, column: 1, index: 0, filename: new ResolvedFile('test', 'test') }, end: { line: 1, column: 2, index: 1, filename: new ResolvedFile('test', 'test') } } },
        { type: 'Identifier', name: 'y', loc: { start: { line: 1, column: 1, index: 0, filename: new ResolvedFile('test', 'test') }, end: { line: 1, column: 2, index: 1, filename: new ResolvedFile('test', 'test') } } },
      ] as FunctionParameter[],
    });

    const label = buildUserFunctionHoverLabel(func);
    
    assert.strictEqual(label.name, 'myFunc');
    assert.strictEqual(label.isMethod, false);
    assert.strictEqual(label.parameters.length, 2);
    assert.strictEqual(label.parameters[0].name, 'x');
    assert.strictEqual(label.parameters[1].name, 'y');
    
    // Check tokens
    const funcToken = label.tokens.find(t => t.tokenType === HoverTokenTypes.function);
    assert.ok(funcToken);
    assert.strictEqual(funcToken.length, 'myFunc'.length);
    
    const paramTokens = label.tokens.filter(t => t.tokenType === HoverTokenTypes.parameter);
    assert.strictEqual(paramTokens.length, 2);
  });

  it('should build label for method syntax (obj:method)', () => {
    const memberExpr = createMemberExpression('player', 'move', true);
    const func = createMockFunctionDeclaration({
      identifier: memberExpr,
      parameters: [
        { type: 'Identifier', name: 'self', loc: { start: { line: 1, column: 1, index: 0, filename: new ResolvedFile('test', 'test') }, end: { line: 1, column: 5, index: 4, filename: new ResolvedFile('test', 'test') } } },
        { type: 'Identifier', name: 'speed', loc: { start: { line: 1, column: 1, index: 0, filename: new ResolvedFile('test', 'test') }, end: { line: 1, column: 6, index: 5, filename: new ResolvedFile('test', 'test') } } },
      ] as FunctionParameter[],
    });

    const label = buildUserFunctionHoverLabel(func);
    
    assert.strictEqual(label.name, 'move');
    assert.strictEqual(label.isMethod, true);
    assert.strictEqual(label.methodOwner, 'player');
    assert.strictEqual(label.parameters.length, 2);
    
    // Check tokens include owner, colon, method name
    const ownerToken = label.tokens.find(t => t.tokenType === HoverTokenTypes.variable && t.length === 'player'.length);
    assert.ok(ownerToken);
    
    const colonToken = label.tokens.find(t => t.tokenType === HoverTokenTypes.punctuation && t.length === 1);
    assert.ok(colonToken);
    
    const methodToken = label.tokens.find(t => t.tokenType === HoverTokenTypes.function && t.length === 'move'.length);
    assert.ok(methodToken);
  });

  it('should build label for dot syntax (obj.method)', () => {
    const memberExpr = createMemberExpression('player', 'move', false);
    const func = createMockFunctionDeclaration({
      identifier: memberExpr,
      parameters: [] as FunctionParameter[],
    });

    const label = buildUserFunctionHoverLabel(func);
    
    assert.strictEqual(label.name, 'move');
    assert.strictEqual(label.isMethod, true);
    assert.strictEqual(label.methodOwner, 'player');
    
    // Check dot instead of colon
    const dotToken = label.tokens.find(t => t.tokenType === HoverTokenTypes.punctuation && t.length === 1);
    assert.ok(dotToken);
  });

  it('should handle varargs (...)', () => {
    const vararg: VarargLiteral = {
      type: 'VarargLiteral',
      value: '...',
      raw: '...',
      loc: { start: { line: 1, column: 1, index: 0, filename: new ResolvedFile('test', 'test') }, end: { line: 1, column: 4, index: 3, filename: new ResolvedFile('test', 'test') } },
    };
    
    const func = createMockFunctionDeclaration({
      parameters: [
        { type: 'Identifier', name: 'x', loc: { start: { line: 1, column: 1, index: 0, filename: new ResolvedFile('test', 'test') }, end: { line: 1, column: 2, index: 1, filename: new ResolvedFile('test', 'test') } } },
        vararg,
      ] as FunctionParameter[],
    });

    const label = buildUserFunctionHoverLabel(func);
    
    assert.strictEqual(label.parameters.length, 2);
    assert.strictEqual(label.parameters[1].name, '...');
    assert.strictEqual(label.parameters[1].optional, true);
    
    // Check varargs token
    const varargToken = label.tokens.find(t => t.tokenType === HoverTokenTypes.operator && t.length === 3);
    assert.ok(varargToken);
  });

  it('should handle function without identifier', () => {
    const func = createMockFunctionDeclaration({
      identifier: null,
      parameters: [] as FunctionParameter[],
    });

    const label = buildUserFunctionHoverLabel(func);
    
    assert.strictEqual(label.name, 'function');
    assert.strictEqual(label.isMethod, false);
  });
});

describe('HoverTokenTypes', () => {
  it('should have all expected token types', () => {
    assert.strictEqual(HoverTokenTypes.keyword, 'keyword');
    assert.strictEqual(HoverTokenTypes.function, 'function');
    assert.strictEqual(HoverTokenTypes.parameter, 'parameter');
    assert.strictEqual(HoverTokenTypes.type, 'type');
    assert.strictEqual(HoverTokenTypes.punctuation, 'punctuation');
    assert.strictEqual(HoverTokenTypes.operator, 'operator');
    assert.strictEqual(HoverTokenTypes.string, 'string');
    assert.strictEqual(HoverTokenTypes.number, 'number');
    assert.strictEqual(HoverTokenTypes.comment, 'comment');
    assert.strictEqual(HoverTokenTypes.variable, 'variable');
    assert.strictEqual(HoverTokenTypes.property, 'property');
  });
});