"use strict";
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
exports.EmailService = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const express_handlebars_1 = require("express-handlebars");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
require("dotenv/config");
const { SMTP_HOST, SMTP_PORT, SMTP_LOGIN, SMTP_PASSWORD } = process.env;
if (!SMTP_HOST || !SMTP_PORT || !SMTP_LOGIN || !SMTP_PASSWORD) {
    throw new Error("Missing SMTP configuration in environment variables");
}
// Tworzenie transportera Nodemailer
const transporter = nodemailer_1.default.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: false,
    auth: {
        user: SMTP_LOGIN,
        pass: SMTP_PASSWORD,
    },
});
// Konfiguracja Handlebars
const hbs = (0, express_handlebars_1.create)({
    extname: ".hbs",
    partialsDir: path_1.default.resolve("./src/modules/notification/templates"),
    defaultLayout: false,
});
// Funkcja do renderowania szablonów email
function renderTemplate(templateName, context) {
    return __awaiter(this, void 0, void 0, function* () {
        const filePath = path_1.default.resolve(`./src/modules/notification/templates/${templateName}.hbs`);
        if (!fs_1.default.existsSync(filePath)) {
            throw new Error(`Template file "${templateName}.hbs" not found`);
        }
        const templateContent = fs_1.default.readFileSync(filePath, "utf-8");
        const compiledTemplate = hbs.handlebars.compile(templateContent, {
            noEscape: true,
        }); // 👈 **Dodajemy opcje!**
        return compiledTemplate(context);
    });
}
// Klasa obsługująca wysyłanie emaili
class EmailService {
    static sendEmail(to, subject, templateName, context, attachments) {
        return __awaiter(this, void 0, void 0, function* () {
            const html = yield renderTemplate(templateName, context);
            const mailOptions = {
                from: `"RCP System" <${SMTP_LOGIN}>`,
                to,
                subject,
                html, // Ręcznie wygenerowany kod HTML
                attachments,
            };
            return transporter.sendMail(mailOptions);
        });
    }
}
exports.EmailService = EmailService;
