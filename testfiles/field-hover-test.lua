--- Player class with documented fields
---@class Player
---@field x number X position
---@field y number Y position
---@field health number Current health points
---@field max_health number Maximum health points
---@field speed number Movement speed
player = {
    x = 0,
    y = 0,
    health = 100,
    max_health = 100,
    speed = 2,
}

--- Enemy class with documented fields
---@class Enemy
---@field damage number Attack damage
---@field is_boss boolean Whether this is a boss enemy
enemy = {
    damage = 10,
    is_boss = false,
}

-- Test accessing fields
function test()
    -- Hover over these should show field documentation
    local px = player.x
    local py = player.y
    local ph = player.health
    local pmh = player.max_health
    local ps = player.speed
    
    local ed = enemy.damage
    local eb = enemy.is_boss
    
    -- Test method call on player
    player:move(5)
end

--- Move the player
---@param self Player The player object
---@param speed number Movement speed
function player:move(speed)
    self.x = self.x + speed
end