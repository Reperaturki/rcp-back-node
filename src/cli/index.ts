#!/usr/bin/env node
import("./createUser").catch((err) => {
  console.error("❌ CLI Error:", err.message);
});
