#!/usr/bin/env ts-node
"use strict";
// import { UserService } from "../modules/auth/services/UserService";
// import { EmailService } from "../modules/notification/services/EmailService";
// import readline from "readline";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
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
const InviteService_1 = require("../modules/auth/services/InviteService");
const readline_1 = __importDefault(require("readline"));
const crypto_1 = __importDefault(require("crypto"));
const rl = readline_1.default.createInterface({
    input: process.stdin,
    output: process.stdout,
});
function askQuestion(query) {
    return new Promise((resolve) => rl.question(query, resolve));
}
function generateRandomPassword(length = 16) {
    return crypto_1.default.randomBytes(length).toString("base64").slice(0, length);
}
(() => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log("🔹 Creating new user in RCP System...");
        const email = yield askQuestion("Enter email: ");
        const invite = yield InviteService_1.InviteService.createInvite(email, "admin");
        console.log(`🔗 Invite ${invite.token} link send to: ${email}`);
        return;
    }
    catch (error) {
        console.error("❌ Error:", error.message);
    }
    finally {
        rl.close();
    }
}))();
