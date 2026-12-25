const fs = require("node:fs");
const read = (file) => fs.readFileSync(file, "utf8");
const chunks = ["const lib={}"];
for (const name of [
  "common",
  "local-password",
  "username",
  "offline",
  "profile",
]) {
  const body = read("dist/" + name + ".js").replace(
    /require\("(\.\/data\/[^"]+.json)"\)/g,
    (_, file) => JSON.stringify(JSON.parse(read("dist/" + file))),
  );
  if (/require\("(?!\.\/)/.test(body))
    throw Error("Unexpected browser dependency");
  chunks.push(
    "(function(exports,require){" +
      body +
      '})(lib["./' +
      name +
      '"]={},id=>lib[id]);',
  );
}
fs.writeFileSync(
  "playground.html",
  read("examples/playground.html").replace("/* LIB */", () =>
    chunks.join(";\n").replace(/<\/script/gi, "<\\/script"),
  ),
);
