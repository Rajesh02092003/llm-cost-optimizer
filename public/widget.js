// Self-contained illustration. No storage, network calls or provider prices.
(() => {
  const script = document.currentScript;
  if (!script || !script.src) return;
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = ":host{display:block;min-width:0;max-width:100%}*{box-sizing:border-box}section{overflow-wrap:anywhere;width:100%;background:#0b202a;color:white;padding:clamp(12px,4vw,22px);border-radius:16px;max-width:440px;font:16px/1.5 system-ui}label,output,a{display:block;margin-top:14px}input{margin:0;min-width:0;min-height:32px;width:100%;accent-color:#72efd3}output{font-size:22px;color:#72efd3}a{color:white}small{color:#d3e9e5}";
  const box = document.createElement("section");
  const title = document.createElement("strong");
  title.textContent = "TokenTuner · Savings scenario";
  const output = document.createElement("output");
  const spend = slider("Monthly spend in USD", 100000, 100, 1000);
  const rate = slider("Assumed reduction in percent", 100, 1, 10);
  function slider(name, max, step, initial) {
    const input = document.createElement("input");
    input.type = "range";
    input.max = String(max);
    input.step = String(step);
    input.value = String(initial);
    input.addEventListener("input", update);
    const label = document.createElement("label");
    label.append(name, input);
    return label;
  }
  function update() {
    const amount = spend.querySelector("input").valueAsNumber;
    const percent = rate.querySelector("input").valueAsNumber;
    output.textContent = "$" + amount + " × " + percent + "% = $" + amount * percent / 100 + "/month";
  }
  update();
  const note = document.createElement("small");
  note.textContent = "Illustration only. Choose your own assumptions.";
  const link = document.createElement("a");
  link.href = new URL("/", script.src).href;
  link.textContent = "Compare real workloads →";
  link.rel = "noreferrer";
  box.append(title, spend, rate, output, note, link);
  root.append(style, box);
  script.after(host);
})();
