#!/usr/bin/env node
try {
  require("./createUser");
} catch (err) {
  console.error("❌ CLI Error:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
}
