import nodemailer from "nodemailer";
import Handlebars from "handlebars";
import fs from "fs";
import path from "path";
import "dotenv/config";

const { SMTP_HOST, SMTP_PORT, SMTP_LOGIN, SMTP_PASSWORD } = process.env;

if (!SMTP_HOST || !SMTP_PORT || !SMTP_LOGIN || !SMTP_PASSWORD) {
  throw new Error("Missing SMTP configuration in environment variables");
}

// Tworzenie transportera Nodemailer
const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: Number(SMTP_PORT),
  secure: false,
  auth: {
    user: SMTP_LOGIN,
    pass: SMTP_PASSWORD,
  },
});

// Funkcja do renderowania szablonów email
async function renderTemplate(templateName: string, context: any) {
  const filePath = path.join(__dirname, '../templates', `${templateName}.hbs`);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Template file "${templateName}.hbs" not found`);
  }

  const templateContent = fs.readFileSync(filePath, "utf-8");
  const compiledTemplate = Handlebars.compile(templateContent);
  return compiledTemplate(context);
}

// Klasa obsługująca wysyłanie emaili
export class EmailService {
  static async sendEmail(
    to: string,
    subject: string,
    templateName: string,
    context: any,
    attachments?:
      | {
          filename: string;
          path?: string | undefined;
          content?: Buffer | string | undefined;
          contentType?: string | undefined;
          encoding?: string | undefined;
          raw?: string | undefined;
        }[]
      | undefined
  ) {
    const html = await renderTemplate(templateName, context);

    const mailOptions = {
      from: `"RCP System" <${SMTP_LOGIN}>`,
      to,
      subject,
      html, // Ręcznie wygenerowany kod HTML
      attachments,
    };

    return transporter.sendMail(mailOptions);
  }
}
