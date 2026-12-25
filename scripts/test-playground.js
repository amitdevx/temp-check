const vm = require("node:vm");
const assert = require("node:assert/strict");
const body = require("node:fs")
  .readFileSync("playground.html", "utf8")
  .split("<script>")[1]
  .split("</script>")[0];
const buttons = [{}, {}, {}, {}];
const fields = {
  secret: { value: "coffee garden 123 river" },
  relay: { value: "allow" },
  email: { value: "demo@duck.com" },
  handle: { value: "amit123" },
  status: { style: {} },
  result: {},
};
const document = {
  addEventListener() {},
  getElementById: (id) => fields[id],
  querySelectorAll: () => buttons,
};
vm.runInNewContext(body, { document, URL, TextEncoder });
buttons.forEach((b, i) => {
  b.onclick();
  assert.equal(
    fields.status.textContent,
    ["allow", "block", "block", "allow"][i],
  );
});
fields.relay.value = "verify";
buttons[0].onclick();
assert.equal(fields.status.textContent, "verify");
console.log("Playground interactions passed");
