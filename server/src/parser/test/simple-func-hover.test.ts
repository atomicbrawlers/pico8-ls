/* eslint-disable @typescript-eslint/no-unsafe-call */
import * as assert from 'assert';
import { parse } from './test-utils';
import { buildUserFunctionHoverLabel } from '../hover-label';
import { hoverLabelToMarkdownWithTokens, createHoverMarkupContent } from '../hover-markdown';

describe('Hover for functions without doc comments', () => {
  it('should show function signature for simpleFunc without annotations', () => {
    const code = `--- Simple function without annotations
function simpleFunc(a, b)
    return a + b
end`;

    const result = parse(code);
    
    // Check that we have no parse errors
    assert.deepStrictEqual(result.errors, []);
    
    // Look up the simpleFunc definition
    const simpleFuncDef = result.definitionsUsages.lookup(2, 10); // line 2, column 10 (on 'simpleFunc')
    assert.ok(simpleFuncDef, 'simpleFunc should be found in definitions/usages');
    assert.strictEqual(simpleFuncDef.symbolName, 'simpleFunc');
    // The comment "Simple function without annotations" is parsed as a doc comment
    // but it has no @param or @return annotations
    assert.ok(simpleFuncDef.docComment, 'simpleFunc has a doc comment (the description)');
    assert.strictEqual(simpleFuncDef.docComment!.description, 'Simple function without annotations');
    assert.strictEqual(simpleFuncDef.docComment!.params.length, 0);
    assert.strictEqual(simpleFuncDef.docComment!.returns.length, 0);
    assert.ok(simpleFuncDef.node, 'simpleFunc should have an AST node');
    
    // Build hover label from the AST node
    const label = buildUserFunctionHoverLabel(simpleFuncDef.node!);
    
    assert.strictEqual(label.name, 'simpleFunc');
    assert.strictEqual(label.isMethod, false);
    assert.strictEqual(label.parameters.length, 2);
    assert.strictEqual(label.parameters[0].name, 'a');
    assert.strictEqual(label.parameters[1].name, 'b');
    
    // Convert to markdown
    const md = hoverLabelToMarkdownWithTokens(label);
    assert.ok(md.markdown.includes('```lua'));
    assert.ok(md.markdown.includes('simpleFunc(a, b)'));
    assert.ok(md.markdown.includes('```'));
    
    // Create hover markup content
    const hoverContent = createHoverMarkupContent(md.markdown);
    assert.strictEqual(hoverContent.kind, 'markdown');
    assert.ok(hoverContent.value.includes('simpleFunc(a, b)'));
  });
  
  it('should include doc comment description in hover for function without explicit annotations', () => {
    const code = `--- Simple function without annotations
function simpleFunc(a, b)
    return a + b
end`;

    const result = parse(code);
    
    // Look up the simpleFunc definition
    const simpleFuncDef = result.definitionsUsages.lookup(2, 10);
    assert.ok(simpleFuncDef);
    assert.ok(simpleFuncDef.docComment);
    assert.strictEqual(simpleFuncDef.docComment!.description, 'Simple function without annotations');
    assert.strictEqual(simpleFuncDef.docComment!.params.length, 0);
    assert.ok(simpleFuncDef.node);
    
    // Build hover label from the AST node
    const label = buildUserFunctionHoverLabel(simpleFuncDef.node!);
    
    // Convert to markdown
    const md = hoverLabelToMarkdownWithTokens(label);
    
    // Combine with description (simulating what server.ts does)
    const { combineHoverContent } = require('../hover-markdown');
    const combinedMd = combineHoverContent(md.markdown, simpleFuncDef.docComment!.description);
    const hoverContent = createHoverMarkupContent(combinedMd);
    
    assert.strictEqual(hoverContent.kind, 'markdown');
    assert.ok(hoverContent.value.includes('simpleFunc(a, b)'));
    assert.ok(hoverContent.value.includes('Simple function without annotations'));
  });
  
  it('should show function signature for function with doc comment', () => {
    const code = `--- Test function with full documentation
---@param x number The x coordinate
---@param y number The y coordinate
---@param radius number? The radius (optional)
---@return number The calculated area
---@return string Error message if invalid
---@deprecated
function calculateArea(x, y, radius)
    if radius then
        return 3.14 * radius * radius
    end
    return x * y
end`;

    const result = parse(code);
    
    // Check that we have no parse errors
    assert.deepStrictEqual(result.errors, []);
    
    // Look up the calculateArea definition
    const calcAreaDef = result.definitionsUsages.lookup(8, 10); // line 8, column 10 (on 'calculateArea')
    assert.ok(calcAreaDef, 'calculateArea should be found in definitions/usages');
    assert.strictEqual(calcAreaDef.symbolName, 'calculateArea');
    assert.ok(calcAreaDef.docComment, 'calculateArea should have a doc comment');
    assert.ok(calcAreaDef.node, 'calculateArea should have an AST node');
    
    // Build hover label from the AST node
    const label = buildUserFunctionHoverLabel(calcAreaDef.node!);
    
    assert.strictEqual(label.name, 'calculateArea');
    assert.strictEqual(label.isMethod, false);
    assert.strictEqual(label.parameters.length, 3);
    assert.strictEqual(label.parameters[0].name, 'x');
    assert.strictEqual(label.parameters[1].name, 'y');
    assert.strictEqual(label.parameters[2].name, 'radius');
    
    // Convert to markdown
    const md = hoverLabelToMarkdownWithTokens(label);
    assert.ok(md.markdown.includes('```lua'));
    assert.ok(md.markdown.includes('calculateArea(x, y, radius)'));
    assert.ok(md.markdown.includes('```'));
  });
});