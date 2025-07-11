#!/usr/bin/env ts-node
// import { UserService } from "../modules/auth/services/UserService";
// import { EmailService } from "../modules/notification/services/EmailService";
// import readline from "readline";

// const rl = readline.createInterface({
//   input: process.stdin,
//   output: process.stdout,
// });

// function askQuestion(query: string): Promise<string> {
//   return new Promise((resolve) => rl.question(query, resolve));
// }

// (async () => {
//   try {
//     console.log("🔹 Creating new user in RCP System...");

//     const username = await askQuestion("Enter username: ");
//     const email = await askQuestion("Enter email: ");
//     const password = await askQuestion("Enter password: ");

//     const user = await UserService.createUser(
//       username,
//       email,
//       password,
//       "admin"
//     );
//     console.log("✅ User created:", user);

//     // Wysyłanie emaila powitalnego
//     await EmailService.sendEmail(email, "Welcome to RCP System!", "welcome", {
//       username,
//     });
//     console.log("📨 Welcome email sent to", email);

//     return;
//   } catch (error: any) {
//     console.error("❌ Error:", error.message);
//   } finally {
//     rl.close();
//   }
// })();

import { InviteService } from "../modules/auth/services/InviteService";
import { EmailService } from "../modules/notification/services/EmailService";
import readline from "readline";
import { TokenService } from "../modules/auth/services/TokenService";
import crypto from "crypto";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function askQuestion(query: string): Promise<string> {
  return new Promise((resolve) => rl.question(query, resolve));
}

function generateRandomPassword(length: number = 16) {
  return crypto.randomBytes(length).toString("base64").slice(0, length);
}

(async () => {
  try {
    console.log("🔹 Creating new user in RCP System...");
    const email = await askQuestion("Enter email: ");
    const invite = await InviteService.createInvite(email, "admin");
    console.log(`🔗 Invite ${invite.token} link send to: ${email}`);

    return;
  } catch (error: any) {
    console.error("❌ Error:", error.message);
  } finally {
    rl.close();
  }
})();
