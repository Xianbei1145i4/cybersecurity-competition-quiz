// Usage: node scripts/offline.cjs > offline.html
const fs = require("node:fs");
const path = require("node:path");
const source = name => fs.readFileSync(path.join(__dirname,"..",name),"utf8");
const html = source("index.html")
  .replace(/<link rel="stylesheet" href="\.\/([\w.-]+)"\s*\/>/g,
    (_,file) => "<style>\n"+source(file)+"\n</style>")
  .replace(/<script src="\.\/([\w.-]+)"><\/script>/g,
    (_,file) => "<script>\n"+source(file).replace(/<\/script/gi,"<\\/script")+"\n</script>");
if (/<script src=|<link rel="stylesheet"/.test(html)) throw Error("Missing offline resource");
process.stdout.write(html);
