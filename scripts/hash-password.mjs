// Usage: npm run hash-password            (prompts, input hidden)
//        npm run hash-password -- "secret" (non-interactive; avoid on shared machines: shell history)
// Prints the value to paste into the ADMIN_PASSWORD_HASH environment variable.
import { hashPassword } from "../api/_lib/password.js";

async function prompt(q) {
  process.stdout.write(q);
  const stdin = process.stdin;
  stdin.setRawMode?.(true);
  stdin.resume();
  stdin.setEncoding("utf8");
  return new Promise((resolve) => {
    let s = "";
    stdin.on("data", (ch) => {
      if (ch === "\r" || ch === "\n" || ch === "\u0004") {
        stdin.setRawMode?.(false);
        stdin.pause();
        process.stdout.write("\n");
        resolve(s);
      } else if (ch === "\u0003") process.exit(1);
      else if (ch === "\u007f") s = s.slice(0, -1);
      else s += ch;
    });
  });
}

const pw = process.argv[2] ?? (await prompt("Admin password (min 12 chars): "));
if (pw.length < 12) {
  console.error("Use at least 12 characters.");
  process.exit(1);
}
console.log("\nADMIN_PASSWORD_HASH=" + (await hashPassword(pw)));
