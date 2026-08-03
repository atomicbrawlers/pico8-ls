--- Test function with full documentation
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
end

--- Simple function without annotations
function simpleFunc(a, b)
    return a + b
end

--- Method with self parameter
---@param self table The object instance
---@param speed number Movement speed
---@return boolean True if moved
function player:move(speed)
    self.x = self.x + speed
    return true
end

--- Table constructor with field documentation
---@class Player
---@field x number X position
---@field y number Y position
---@field health number Current health
player = {
    x = 0,
    y = 0,
    health = 100,
}

--- Function with type alias
---@alias Vec2 {x: number, y: number}
---@param pos Vec2 Position vector
---@return Vec2 New position
function translate(pos)
    return {x = pos.x + 1, y = pos.y + 1}
end

--- Function with enum
---@enum Direction
---@param dir Direction The direction to move
function moveInDirection(dir)
    if dir == "up" then
        y = y - 1
    elseif dir == "down" then
        y = y + 1
    end
end

--- Function with see reference
---@see calculateArea
---@see player:move
function relatedFunction()
    return calculateArea(1, 2)
end

--- Function with class inheritance
---@class Enemy : Entity
---@field damage number Attack damage
enemy = {
    damage = 10,
}

--- Function with multiple returns
---@return number First value
---@return number Second value
---@return string Status message
function multiReturn()
    return 1, 2, "success"
end