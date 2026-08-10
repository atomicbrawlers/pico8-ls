---@param pos Vec2 The position to translate
---@param amount number The amount to translate by
function translate(pos, amount)
  return pos.x + amount
end

---@class Vec2
---@field x number X coordinate
---@field y number Y coordinate
local Vec2 = {}

-- Test: hover over 'pos' in the function body
translate(Vec2, 5)