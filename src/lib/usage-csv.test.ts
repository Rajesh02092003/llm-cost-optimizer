import { expect, it } from "vitest";
import { average, mapUsage, parseUsage, usageTable, validateFile } from "./usage-csv";

const mapping = { provider: "anthropic", model: "ID", input: "In", output: "Out", requests: "Calls" } as const;
const table = usageTable("Out,Calls,In,ID,Project\n20,2,80,claude-sonnet-5-5,private\n40,3,120,claude-sonnet-5-5,other");

it("maps selected headers, aggregates requests and drops unrelated columns", () => {
  const data = mapUsage(table, mapping);
  expect(data.items).toEqual([{ provider: "anthropic", model: "claude-sonnet-5-5", input: 200, output: 60, requests: 5 }]);
  expect(average(data.items[0], "5")).toMatchObject({ inputTokens: "40", outputTokens: "12" });
});

it("requires explicit volume for a mapped OpenAI file without a request column", () => {
  const data = mapUsage(usageTable("ID,In,Out\ngpt-6.3-astra,50,25"), { ...mapping, provider: "openai", requests: "" });
  expect(average(data.items[0], "")).toBeNull();
  expect(average(data.items[0], "5")?.outputTokens).toBe("5");
});

it("rejects reused, missing, partial-cache and wrong-provider mappings", () => {
  expect(() => mapUsage(table, { ...mapping, input: "Out" })).toThrow();
  expect(() => mapUsage(table, { ...mapping, output: "" })).toThrow();
  expect(() => mapUsage(table, { ...mapping, provider: "openai" })).toThrow();
  const partial = usageTable("ID,uncached_input_tokens,Out,Calls\nclaude-sonnet-5-5,40,20,1");
  expect(() => mapUsage(partial, { ...mapping, input: "uncached_input_tokens" })).toThrow();
});

const header = "model,input_tokens,output_tokens,num_model_requests";
const id = "gpt-6.3-astra";

it("aggregates one month before rounding and discards quoted private columns", () => {
  const data = parseUsage('\uFEFF' + header + ',note\r\n' + id + ',5,4,2,"hello, ""private""\nworld"\r\n' + id + ',6,2,1,ok');
  expect(data.records).toBe(2);
  expect(data.items).toEqual([{ model:id, provider:"openai", input:11, output:6, requests:3 }]);
  expect(average(data.items[0], "3")).toMatchObject({ inputTokens:"4", outputTokens:"2", taskType:"", repeatedPrefixShare:"" });
});

it("counts Anthropic cache reads and both writes exactly once and requires supplied volume", () => {
  const data = parseUsage("model,output_tokens,uncached_input_tokens,cache_read_input_tokens,cache_creation.ephemeral_5m_input_tokens,cache_creation.ephemeral_1h_input_tokens\nclaude-sonnet-5-5,20,10,40,5,15");
  expect(average(data.items[0], "")).toBeNull();
  expect(average(data.items[0], "2")).toMatchObject({ provider:"anthropic", inputTokens:"35", outputTokens:"10" });
});

it.each(["missing,1,2,3", id+",1,,2", id+",-1,2,3", id+",1,2,0", id+",1,2", id+",=1,2,3",
  id+",9007199254740992,0,1", '"broken', "claude-sonnet-5-5,1,2,3"])("rejects malformed usage %s", row => {
  expect(() => parseUsage(header+"\n"+row)).toThrow();
});
it("rejects cost-only exports, duplicate headers, wrong files and oversized files", () => {
  expect(() => parseUsage("model,cost\na,3")).toThrow();
  expect(() => parseUsage(header+",model\na,1,2,3,a")).toThrow();
  expect(() => validateFile({ name:"x.csv", type:"text/csv", size:1048577 })).toThrow();
  expect(() => validateFile({ name:"x.html", type:"text/html", size:1 })).toThrow();
});

it("reads labelled OpenAI usage without adding cached subsets twice", () => {
  expect(parseUsage("Provider,Model ID,Prompt Tokens,Completion Tokens,Requests,input_cached_tokens\nOpenAI," +
    id + ",100,30,2,50").items[0]).toMatchObject({ input: 100, output: 30, requests: 2 });
});

it("sums Anthropic aggregate writes, reads and uncached tokens with request volume", () => {
  expect(parseUsage("model,uncached_input_tokens,cache_read_input_tokens,cache_creation_input_tokens,output_tokens,request_count\nclaude-sonnet-5-5,11,12,13,5,3").items[0])
    .toMatchObject({ input: 36, requests: 3 });
});

it("requires explicit volume for total-only Anthropic rows", () => {
  const item = parseUsage("model,total_input_tokens,output_tokens\nclaude-sonnet-5-5,10,4").items[0];
  expect(average(item, "")).toBeNull();
  expect(average(item, "2")?.inputTokens).toBe("5");
});

it("rejects conflicting providers, duplicate count aliases and ambiguous cache writes", () => {
  expect(() => parseUsage(header + ",provider\n" + id + ",10,5,1,Anthropic")).toThrow(/provider mismatch/);
  expect(() => parseUsage(header + ",requests\n" + id + ",10,5,1,3")).toThrow(/Ambiguous/);
  expect(() => parseUsage("model,uncached_input_tokens,cache_creation_input_tokens,cache_creation.ephemeral_5m_input_tokens,output_tokens\nclaude-sonnet-5-5,3,2,2,1")).toThrow(/Ambiguous/);
});
