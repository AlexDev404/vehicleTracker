const fs = require("fs");
const path = require("path");
process.chdir("c:/Users/Immanuel/Downloads/s_/out/home/tracker/vehicleTracker");
const mods = new Set();
function walk(dir) {
  for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, file.name);
    if (file.isDirectory()) walk(full);
    else if (full.endsWith(".js")) {
      const content = fs.readFileSync(full, "utf8");
  const regex = /(?:import[^;]*?from\s+|import\s+|export\s+[^;]*?from\s+)["']([^"'\n\r]+)["']/g;
      let m;
      while ((m = regex.exec(content))) {
        const target = m[1];
        if (target && !target.startsWith(".") && !target.startsWith("/"))
          mods.add(target);
      }
    }
  }
}
walk("frontend/src");
console.log(Array.from(mods).sort().join("\n"));
