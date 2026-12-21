export const LIMIT_SCRIPT = `
local ipCount = redis.call("INCR", KEYS[1])

if ipCount == 1 then
  redis.call("EXPIRE", KEYS[1], tonumber(ARGV[1]))
end

if ipCount > tonumber(ARGV[2]) then
  return -1
end

-- Within EVAL no other admission can run between the check and debit.
local used = tonumber(redis.call("GET", KEYS[2]) or "0")
local amount = tonumber(ARGV[3])
if not used or used < 0 or used ~= math.floor(used) then return -3 end
if used + amount > tonumber(ARGV[5]) then return -2 end
local total = redis.call("INCRBY", KEYS[2], amount)
if total == amount then redis.call("EXPIRE", KEYS[2], tonumber(ARGV[4])) end
return 1
`;
