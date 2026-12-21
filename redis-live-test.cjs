
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require("fs");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const crypto = require("crypto");

async function main() {
  const env = fs.readFileSync(".env.local", "utf8");

  function getEnv(name) {
    const line = env.split(/\r?\n/).find(
      x => x.trim().startsWith(name + "=")
    );

    if (!line) return "";

    return line.slice(line.indexOf("=") + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
  }

  const url = getEnv("UPSTASH_REDIS_REST_URL").replace(/\/$/, "");
  const token = getEnv("UPSTASH_REDIS_REST_TOKEN");

  if (!url || !token) {
    throw new Error("Redis configuration missing");
  }

  async function redisCommand(command) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(10000)
    });

    const text = await response.text();

    if (!response.ok) {
      throw new Error(`Redis HTTP ${response.status}: ${text}`);
    }

    const data = JSON.parse(text);

    if (data.error) {
      throw new Error(data.error);
    }

    return data.result;
  }

  const id = crypto.randomUUID();
  const rateKey = `test:rate:${id}`;
  const budgetKey = `test:budget:${id}`;

  const limitScript = `
local ipCount = redis.call("INCR", KEYS[1])
if ipCount == 1 then
  redis.call("EXPIRE", KEYS[1], tonumber(ARGV[1]))
end
if ipCount > tonumber(ARGV[2]) then return -1 end

local used = tonumber(redis.call("GET", KEYS[2]) or "0")
local amount = tonumber(ARGV[3])

if not used or used < 0 or used ~= math.floor(used) then
  return -3
end

if used + amount > tonumber(ARGV[5]) then
  return -2
end

local total = redis.call("INCRBY", KEYS[2], amount)

if total == amount then
  redis.call("EXPIRE", KEYS[2], tonumber(ARGV[4]))
end

return 1
`;

  const reservation = Math.ceil(
    (131072 * 0.17 + 1200 * 0.36) / 100
  );

  const args = [3600, 10, reservation, 172800, 50000];

  try {
    console.log("Starting isolated Redis tests...");
    console.log("Temporary keys only. Groq API will not be called.\n");

    // Test 1: Rate limit
    console.log("TEST 1: Rate limit");

    for (let i = 1; i <= 11; i++) {
      const result = await redisCommand([
        "EVAL",
        limitScript,
        "2",
        rateKey,
        budgetKey,
        ...args.map(String)
      ]);

      console.log(`Request ${i}: ${result}`);

      if (i <= 10 && Number(result) !== 1) {
        throw new Error(`Request ${i} should have been allowed`);
      }

      if (i === 11 && Number(result) !== -1) {
        throw new Error("11th request should have been rate limited");
      }
    }

    console.log("PASS: First 10 allowed; 11th blocked.\n");

    // Test 2: Daily budget
    console.log("TEST 2: Daily budget limit");

    await redisCommand(["DEL", rateKey, budgetKey]);
    await redisCommand(["SET", budgetKey, "49800"]);

    const budgetResult = await redisCommand([
      "EVAL",
      limitScript,
      "2",
      rateKey,
      budgetKey,
      ...args.map(String)
    ]);

    console.log("Budget test result:", budgetResult);

    if (Number(budgetResult) !== -2) {
      throw new Error("Daily budget limit test failed");
    }

    console.log("PASS: Request blocked when daily budget would exceed $5.\n");

    // Test 3: Reservation
    console.log("TEST 3: Budget reservation");

    await redisCommand(["DEL", rateKey, budgetKey]);

    const reservationResult = await redisCommand([
      "EVAL",
      limitScript,
      "2",
      rateKey,
      budgetKey,
      ...args.map(String)
    ]);

    const storedBudget = await redisCommand(["GET", budgetKey]);

    console.log("Reservation result:", reservationResult);
    console.log("Stored budget units:", storedBudget);
    console.log("Expected reservation units:", reservation);

    if (
      Number(reservationResult) !== 1 ||
      Number(storedBudget) !== reservation
    ) {
      throw new Error("Budget reservation test failed");
    }

    console.log("PASS: Budget reservation successful.\n");
    console.log("ALL REDIS TESTS PASSED.");

  } finally {
    await redisCommand(["DEL", rateKey, budgetKey]);
    console.log("Temporary test keys cleaned up.");
  }
}

main().catch(error => {
  console.error("\nREDIS TEST FAILED:", error.message);
  process.exitCode = 1;
});
