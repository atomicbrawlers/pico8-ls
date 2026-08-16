---
name: pico8-doc-comments
description: Quick reference for PICO-8 LS doc comment annotations (@param, @return, @field, @type, @class, @alias, @enum, @see, @deprecated)
---

# PICO-8 Doc Comments Quick Reference

Use this skill when writing or reviewing doc comments in PICO-8 Lua files.

## Annotations

| Tag | Syntax | Example |
|-----|--------|---------|
| `@param` | `--@param name type? desc` | `--@param x number X coord`<br>`--@param radius number? Optional` |
| `@return` | `--@return type? desc` | `--@return number Area`<br>`--@return string Err msg` |
| `@field` | `--@field name type? desc` | `--@field x number X pos` |
| `@type` | `--@type type` | `--@type number\|string` |
| `@class` | `--@class Name[: Parent]` | `--@class Player`<br>`--@class Enemy: Entity` |
| `@alias` | `--@alias Name type` | `--@alias Vec2 {x:number,y:number}` |
| `@enum` | `--@enum Name` | `--@enum Direction` |
| `@see` | `--@see symbol` | `--@see calculateArea` |
| `@deprecated` | `--@deprecated [msg]` | `--@deprecated Use foo instead` |

**Type suffixes:** `?` optional, `|` union, `[]` array, `{}` table shape, `fun():ret` function.

## Complete Examples

```lua
--@class Player
--@field x number
--@field y number
player = { x = 0, y = 0 }

--@param self table
--@param dx number
--@return boolean
function player:move(dx) end

--@alias Vec2 {x:number,y:number}
--@param x number
--@param y number
--@return Vec2
function vec2(x,y) return {x=x,y=y} end

--@enum Direction
Direction = { UP="up", DOWN="down" }

--@param dir Direction
--@see player:move
--@see Direction
function moveInDirection(dir) end

--@deprecated Use moveInDirection
function oldMove(dir) end
```

## Type Syntax

**Basic:** `number`, `string`, `boolean`, `table`, `function`, `thread`, `userdata`, `nil`, `any`, `integer`, `float`

**Composite:** `type[]`, `type1\|type2`, `type?`, `{field:type}`, `fun(params):ret`

**Special:** `ClassName` (`@class`), `AliasName` (`@alias`), `EnumName` (`@enum`)

## Best Practices

1. Place comments immediately before documented item
2. Use consistent `--@` style
3. Document all public APIs
4. Keep descriptions concise
5. Use `@see` for cross-references
6. Mark deprecated with alternatives
7. Define reusable types with `@alias`

## IDE Features Enabled

- Hover tooltips with types
- Parameter hints
- Type checking
- Go to definition (`@class`/`@alias`/`@enum`)
- Semantic highlighting of `@` tags
- Auto-completion

## Supported Files

`.lua`, `.p8` (in `__lua__` section), any PICO-8 Lua file