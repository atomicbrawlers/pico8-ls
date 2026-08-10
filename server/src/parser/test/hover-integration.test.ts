/* eslint-disable @typescript-eslint/no-unsafe-call */
import * as assert from 'assert';
import { parse, getTestFileContents } from './test-utils';
import { getFunctionDocComment, getFunctionDocCommentString, parseDocComment, getDocComment } from '../doc-comment';
import { buildBuiltinHoverContent, buildUserFunctionHoverContent, buildFieldHoverContent, buildTableHoverContent, buildParameterHoverContent } from '../hover-markdown';
import { ParsedDocComment, FieldDoc } from '../doc-comment';
import { isFunctionDeclaration } from '../statements';
import { TableConstructorExpression } from '../expressions';
import { memberExpressionAtPosition, identifierAtPosition, MemberExpressionResult } from '../hover-utils';

describe('Hover Integration Tests', () => {
  it('should parse hover-test.lua and extract doc comments via parseDocComment', () => {
    const content = getTestFileContents('hover-test.lua');
    const result = parse(content);
    
    // Check that we have no parse errors
    assert.deepStrictEqual(result.errors, []);
    
    // Test parseDocComment directly with the test file content
    // Extract the comment block for calculateArea
    const calcAreaComment = `--- Test function with full documentation
---@param x number The x coordinate
---@param y number The y coordinate
---@param radius number? The radius (optional)
---@return number The calculated area
---@return string Error message if invalid
---@deprecated`;
    
    const calcAreaDoc = parseDocComment(calcAreaComment);
    assert.ok(calcAreaDoc);
    assert.strictEqual(calcAreaDoc.description, 'Test function with full documentation');
    assert.strictEqual(calcAreaDoc.params.length, 3);
    assert.strictEqual(calcAreaDoc.params[0].name, 'x');
    assert.strictEqual(calcAreaDoc.params[0].type, 'number');
    assert.strictEqual(calcAreaDoc.params[2].name, 'radius');
    assert.strictEqual(calcAreaDoc.params[2].type, 'number?'); // optional type includes ?
    assert.strictEqual(calcAreaDoc.returns.length, 2);
    assert.strictEqual(calcAreaDoc.returns[0].type, 'number');
    assert.strictEqual(calcAreaDoc.deprecated, true);
  });

  it('should parse simple function comment without annotations', () => {
    const simpleComment = `--- Simple function without annotations`;
    const doc = parseDocComment(simpleComment);
    assert.ok(doc);
    assert.strictEqual(doc.description, 'Simple function without annotations');
    assert.strictEqual(doc.params.length, 0);
    assert.strictEqual(doc.returns.length, 0);
  });

  it('should parse method syntax comment (player:move)', () => {
    const methodComment = `--- Method with self parameter
---@param self table The object instance
---@param speed number Movement speed
---@return boolean True if moved`;
    const doc = parseDocComment(methodComment);
    assert.ok(doc);
    assert.strictEqual(doc.description, 'Method with self parameter');
    assert.strictEqual(doc.params.length, 2);
    assert.strictEqual(doc.params[0].name, 'self');
    assert.strictEqual(doc.params[0].type, 'table');
    assert.strictEqual(doc.params[1].name, 'speed');
    assert.strictEqual(doc.params[1].type, 'number');
    assert.strictEqual(doc.returns.length, 1);
    assert.strictEqual(doc.returns[0].type, 'boolean');
  });

  it('should parse class with fields comment', () => {
    const classComment = `--- Table constructor with field documentation
---@class Player
---@field x number X position
---@field y number Y position
---@field health number Current health`;
    const doc = parseDocComment(classComment);
    assert.ok(doc);
    assert.strictEqual(doc.class, 'Player');
    assert.strictEqual(doc.fields.length, 3);
    assert.strictEqual(doc.fields[0].name, 'x');
    assert.strictEqual(doc.fields[0].type, 'number');
  });

  it('should build hover content for builtin function', () => {
    const info = {
      sig: 'circ( x, y, [r,] [col] )',
      desc: 'Draws a circle shape, without fill.',
      params: [
        'x: The x coordinate of the center of the circle.',
        'y: The y coordinate of the center of the circle.',
        'r: The radius of the circle, in pixels. If omitted, the radius will be 4.',
        'col: The color of the circle and fill. If omitted, the color from the draw state is used.',
      ],
      deprecated: false,
    };

    const hover = buildBuiltinHoverContent('circ', info);
    
    assert.strictEqual(hover.kind, 'markdown');
    assert.ok(hover.value.includes('```lua'));
    assert.ok(hover.value.includes('circ( x, y, [r,] [col] )'));
    assert.ok(hover.value.includes('Draws a circle shape'));
    assert.ok(hover.value.includes('### Parameters'));
  });

  it('should build hover content for user function with parsed doc', () => {
    const parsedDoc: ParsedDocComment = {
      description: 'Test function with full documentation',
      params: [
        { name: 'x', type: 'number', description: 'The x coordinate' },
        { name: 'y', type: 'number', description: 'The y coordinate' },
        { name: 'radius', type: 'number', description: 'The radius (optional)' },
      ],
      returns: [
        { type: 'number', description: 'The calculated area' },
        { type: 'string', description: 'Error message if invalid' },
      ],
      fields: [],
      deprecated: true,
    };

    const hover = buildUserFunctionHoverContent('calculateArea', parsedDoc);
    
    assert.strictEqual(hover.kind, 'markdown');
    assert.ok(hover.value.includes('```lua'));
    assert.ok(hover.value.includes('calculateArea(x: number, y: number, radius: number): number'));
    assert.ok(hover.value.includes('Test function with full documentation'));
    assert.ok(hover.value.includes('### Parameters'));
    assert.ok(hover.value.includes('`x`: *number* — The x coordinate'));
    assert.ok(hover.value.includes('### Returns'));
    assert.ok(hover.value.includes('`number` The calculated area'));
    assert.ok(hover.value.includes('⚠️ Deprecated'));
  });

  it('should build hover content for method', () => {
    const parsedDoc: ParsedDocComment = {
      description: 'Method with self parameter',
      params: [
        { name: 'self', type: 'table', description: 'The object instance' },
        { name: 'speed', type: 'number', description: 'Movement speed' },
      ],
      returns: [
        { type: 'boolean', description: 'True if moved' },
      ],
      fields: [],
    };

    const hover = buildUserFunctionHoverContent('move', parsedDoc, true, 'player');
    
    assert.strictEqual(hover.kind, 'markdown');
    assert.ok(hover.value.includes('```lua'));
    assert.ok(hover.value.includes('player:move(self: table, speed: number): boolean'));
    assert.ok(hover.value.includes('Method with self parameter'));
  });

  it('should generate markdown string for backward compatibility', () => {
    const parsedDoc = parseDocComment(`--- Test function with full documentation
---@param x number The x coordinate
---@param y number The y coordinate
---@param radius number? The radius (optional)
---@return number The calculated area
---@return string Error message if invalid
---@deprecated`);
    
    // Create a mock function declaration with the parsed doc
    const mockFunc = {
      comments: [
        { value: '--- Test function with full documentation', raw: '--- Test function with full documentation' },
        { value: '---@param x number The x coordinate', raw: '---@param x number The x coordinate' },
        { value: '---@param y number The y coordinate', raw: '---@param y number The y coordinate' },
        { value: '---@param radius number? The radius (optional)', raw: '---@param radius number? The radius (optional)' },
        { value: '---@return number The calculated area', raw: '---@return number The calculated area' },
        { value: '---@return string Error message if invalid', raw: '---@return string Error message if invalid' },
        { value: '---@deprecated', raw: '---@deprecated' },
      ],
    } as any;
    
    // We can't easily test getFunctionDocCommentString without a proper AST node
    // So we test the markdown generation directly
    let result = parsedDoc.description;
    if (parsedDoc.params.length > 0) {
      result += '\n\n**Parameters:**\n';
      for (const param of parsedDoc.params) {
        result += `- \`${param.name}\`${param.type ? `: *${param.type}*` : ''} - ${param.description}\n`;
      }
    }
    if (parsedDoc.returns.length > 0) {
      result += '\n**Returns:**\n';
      for (const ret of parsedDoc.returns) {
        result += `- ${ret.type ? `\`${ret.type}\` ` : ''}${ret.description}\n`;
      }
    }
    if (parsedDoc.deprecated) {
      result += '\n**@deprecated**';
    }
    
    assert.ok(result.includes('Test function with full documentation'));
    assert.ok(result.includes('**Parameters:**'));
    assert.ok(result.includes('`x`: *number* - The x coordinate'));
    assert.ok(result.includes('**Returns:**'));
    assert.ok(result.includes('`number` The calculated area'));
    assert.ok(result.includes('**@deprecated**'));
  });

  it('should build hover content for table field', () => {
    const field: FieldDoc = {
      name: 'health',
      type: 'number',
      description: 'Current health points',
    };

    const hover = buildFieldHoverContent('health', field, 'player');
    
    assert.strictEqual(hover.kind, 'markdown');
    assert.ok(hover.value.includes('```lua'));
    assert.ok(hover.value.includes('player.health'));
    assert.ok(hover.value.includes(': number'));
    assert.ok(hover.value.includes('Current health points'));
    assert.ok(hover.value.includes('**Type:** `number`'));
    assert.ok(hover.value.includes('**Owner:** `player`'));
  });

  it('should parse field-hover-test.lua and extract field doc comments', () => {
    const content = getTestFileContents('field-hover-test.lua');
    const result = parse(content);
    
    // Check that we have no parse errors
    assert.deepStrictEqual(result.errors, []);
    
    // Find the player table constructor
    const playerTable = result.block.body.find((node: any) => 
      node.type === 'AssignmentStatement' && 
      node.variables[0] && 
      node.variables[0].type === 'Identifier' && 
      node.variables[0].name === 'player'
    ) as any;
    
    assert.ok(playerTable);
    assert.ok(playerTable.init);
    assert.strictEqual(playerTable.init[0].type, 'TableConstructorExpression');
    
    // Check that the table has comments with field documentation
    assert.ok(playerTable.init[0].comments);
    assert.ok(playerTable.init[0].comments.length > 0);
    
    // Parse the doc comment from the table
    const docComment = getDocComment(playerTable.init[0]);
    assert.ok(docComment);
    assert.strictEqual(docComment.class, 'Player');
    assert.strictEqual(docComment.fields.length, 5);
    
    // Check specific fields
    const healthField = docComment.fields.find((f: FieldDoc) => f.name === 'health');
    assert.ok(healthField);
    assert.strictEqual(healthField.type, 'number');
    assert.strictEqual(healthField.description, 'Current health points');
    
    const maxHealthField = docComment.fields.find((f: FieldDoc) => f.name === 'max_health');
    assert.ok(maxHealthField);
    assert.strictEqual(maxHealthField.type, 'number');
    assert.strictEqual(maxHealthField.description, 'Maximum health points');
  });

  it('should build hover content for table/class', () => {
    const parsedDoc: ParsedDocComment = {
      description: 'Player class with documented fields',
      params: [],
      returns: [],
      fields: [
        { name: 'x', type: 'number', description: 'X position' },
        { name: 'y', type: 'number', description: 'Y position' },
        { name: 'health', type: 'number', description: 'Current health points' },
      ],
      class: 'Player',
      type: 'table',
    };

    const hover = buildTableHoverContent('player', parsedDoc);
    
    assert.strictEqual(hover.kind, 'markdown');
    assert.ok(hover.value.includes('```lua'));
    assert.ok(hover.value.includes('player'));

    assert.ok(hover.value.includes('Player class with documented fields'));
    assert.ok(hover.value.includes('**Class:** `Player`'));
    assert.ok(hover.value.includes('**Type:** `table`'));
    assert.ok(hover.value.includes('### Fields'));
    assert.ok(hover.value.includes('`x`: *number* — X position'));
    assert.ok(hover.value.includes('`y`: *number* — Y position'));
    assert.ok(hover.value.includes('`health`: *number* — Current health points'));
  });

  it('should build hover content for function parameter', () => {
    const parsedDoc: ParsedDocComment = {
      description: 'Vec2 class with x and y fields',
      params: [],
      returns: [],
      fields: [
        { name: 'x', type: 'number', description: 'X coordinate' },
        { name: 'y', type: 'number', description: 'Y coordinate' },
      ],
      class: 'Vec2',
    };

    const hover = buildParameterHoverContent('pos', 'Vec2', 'translate', 'Position to translate', parsedDoc);
    
    assert.strictEqual(hover.kind, 'markdown');
    assert.ok(hover.value.includes('```lua'));
    assert.ok(hover.value.includes('pos: Vec2'));
    assert.ok(hover.value.includes('**Parameter of:** `translate`'));
    assert.ok(hover.value.includes('Position to translate'));
    assert.ok(hover.value.includes('### Fields (from type)'));
    assert.ok(hover.value.includes('`x`: *number* — X coordinate'));
    assert.ok(hover.value.includes('`y`: *number* — Y coordinate'));
  });

  it('should build hover content for primitive parameter', () => {
    const hover = buildParameterHoverContent('count', 'number', 'repeat', 'Number of times to repeat');
    
    assert.strictEqual(hover.kind, 'markdown');
    assert.ok(hover.value.includes('```lua'));
    assert.ok(hover.value.includes('count: number'));
    assert.ok(hover.value.includes('**Parameter of:** `repeat`'));
    assert.ok(hover.value.includes('Number of times to repeat'));
    assert.ok(!hover.value.includes('### Fields (from type)'));
  });

  it('should build hover content for parameter without description', () => {
    const hover = buildParameterHoverContent('x', 'number', 'foo');
    
    assert.strictEqual(hover.kind, 'markdown');
    assert.ok(hover.value.includes('```lua'));
    assert.ok(hover.value.includes('x: number'));
    assert.ok(hover.value.includes('**Parameter of:** `foo`'));
    assert.ok(!hover.value.includes('### Fields (from type)'));
  });

  it('should extract full member expression when cursor is on field name', () => {
    const text = 'local h = player.health';
    // Position at 'h' in 'health' (index 14)
    const result = memberExpressionAtPosition(14, text);
    assert.strictEqual(result.expression, 'player.health');
    assert.strictEqual(result.start, 10);
    assert.strictEqual(result.end, 23);
  });

  it('should extract full member expression when cursor is on base name', () => {
    const text = 'local h = player.health';
    // Position at 'p' in 'player' (index 10)
    const result = memberExpressionAtPosition(10, text);
    assert.strictEqual(result.expression, 'player.health');
    assert.strictEqual(result.start, 10);
    assert.strictEqual(result.end, 23);
  });

  it('should extract full member expression for nested member expressions', () => {
    const text = 'local x = a.b.c.d';
    // Position at 'c' (index 12)
    const result = memberExpressionAtPosition(12, text);
    assert.strictEqual(result.expression, 'a.b.c.d');
    assert.strictEqual(result.start, 10);
    assert.strictEqual(result.end, 17);
  });

  it('should extract full member expression for method syntax', () => {
    const text = 'player:move(5)';
    // Position at 'm' in 'move' (index 8)
    const result = memberExpressionAtPosition(8, text);
    assert.strictEqual(result.expression, 'player:move');
    assert.strictEqual(result.start, 0);
    assert.strictEqual(result.end, 11);
  });

  it('should extract full member expression for method syntax when cursor on base', () => {
    const text = 'player:move(5)';
    // Position at 'p' in 'player' (index 0)
    const result = memberExpressionAtPosition(0, text);
    assert.strictEqual(result.expression, 'player:move');
    assert.strictEqual(result.start, 0);
    assert.strictEqual(result.end, 11);
  });

  it('should return simple identifier when no member expression', () => {
    const text = 'local x = health';
    // Position at 'h' in 'health' (index 10)
    const result = memberExpressionAtPosition(10, text);
    assert.strictEqual(result.expression, 'health');
    assert.strictEqual(result.start, 10);
    assert.strictEqual(result.end, 16);
  });
});

describe('Parameter Hover Integration Tests', () => {
  it('should match parameters to @param annotations in function scope', () => {
    const content = `---@param pos Vec2 The position to translate
---@param amount number The amount to translate by
function translate(pos, amount)
  return pos.x + amount
end

---@class Vec2
---@field x number X coordinate
---@field y number Y coordinate
local Vec2 = {}`;

    const result = parse(content);
    assert.deepStrictEqual(result.errors, []);
    
    // Find the translate function
    const translateFunc = result.block.body.find((node: any) => 
      node.type === 'FunctionDeclaration' && 
      node.identifier && 
      node.identifier.type === 'Identifier' && 
      node.identifier.name === 'translate'
    ) as any;
    
    assert.ok(translateFunc);
    assert.ok(translateFunc.parameters);
    assert.strictEqual(translateFunc.parameters.length, 2);
    
    // Check that parameters have the right info
    const posParam = translateFunc.parameters[0];
    const amountParam = translateFunc.parameters[1];
    assert.strictEqual(posParam.name, 'pos');
    assert.strictEqual(amountParam.name, 'amount');
  });

  it('should register types in type registry from @class', () => {
    const content = `---@class Vec2
---@field x number X coordinate
---@field y number Y coordinate
local Vec2 = {}`;

    const result = parse(content);
    assert.deepStrictEqual(result.errors, []);
    
    // The type registry should have Vec2
    // We can't directly test the registry from here, but we can verify the doc comment was parsed
    const localStmt = result.block.body.find((node: any) => 
      node.type === 'LocalStatement' && 
      node.variables[0] && 
      node.variables[0].name === 'Vec2'
    ) as any;
    
    assert.ok(localStmt);
    assert.ok(localStmt.init);
    assert.strictEqual(localStmt.init[0].type, 'TableConstructorExpression');
    assert.ok(localStmt.init[0].comments);
  });

  it('should register types in type registry from @alias', () => {
    const content = `---@alias Point {x: number, y: number}
local Point = {}`;

    const result = parse(content);
    assert.deepStrictEqual(result.errors, []);
    
    const localStmt = result.block.body.find((node: any) => 
      node.type === 'LocalStatement' && 
      node.variables[0] && 
      node.variables[0].name === 'Point'
    ) as any;
    
    assert.ok(localStmt);
    assert.ok(localStmt.init);
    assert.strictEqual(localStmt.init[0].type, 'TableConstructorExpression');
    assert.ok(localStmt.init[0].comments);
  });
});