import fs from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";

const candidates = [
  path.resolve("flask/.venv/Scripts/python.exe"),
  path.resolve("flask/venv/Scripts/python.exe"),
  path.resolve("flask/.venv/bin/python"),
  path.resolve("flask/venv/bin/python"),
  "python3",
  "python",
];

let pythonCmd = "python";
for (const cand of candidates) {
  if (cand.includes(path.sep)) {
    if (fs.existsSync(cand)) {
      pythonCmd = cand;
      break;
    }
  }
}

const child = spawn(pythonCmd, [path.resolve("flask/app.py")], {
  stdio: "inherit",
});
child.on("exit", (code) => process.exit(code || 0));
