// start.js — supervisor that respawns bot.js on exit with backoff
import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const script = path.join(__dirname, "bot.js");
let attempts = 0;

function spawnBot() {
  attempts++;
  const backoff = Math.min(30000, 1000 * Math.pow(2, Math.max(0, attempts-1)));
  console.log(`[supervisor] Spawning bot (attempt ${attempts}), backoff=${backoff}ms`);
  const child = spawn(process.execPath, [script], { stdio: "inherit" });

  child.on("exit", (code, sig) => {
    console.log(`[supervisor] Bot exited with code=${code}, sig=${sig}`);
    if (code === 0) {
      console.log("[supervisor] Normal exit, not restarting.");
      process.exit(0);
    }
    console.log(`[supervisor] Restarting in ${backoff}ms...`);
    setTimeout(spawnBot, backoff);
  });

  child.on("error", (err) => {
    console.error("[supervisor] Spawn error:", err);
    setTimeout(spawnBot, 5000);
  });
}

spawnBot();
