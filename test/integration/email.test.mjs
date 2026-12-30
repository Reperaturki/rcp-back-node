import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';

test('Szablon maila i transport Nodemailer bez SMTP', async () => {
    Object.assign(process.env, {
        SMTP_HOST: 'localhost', SMTP_PORT: '1',
        SMTP_LOGIN: 'system@example.org', SMTP_PASSWORD: 'fixture',
        DOTENV_CONFIG_PATH: 'test/no-env',
    });
    const transport = nodemailer.createTransport({ jsonTransport: true });
    vi.spyOn(nodemailer, 'createTransport').mockImplementation(() => transport);
    const { EmailService } = await import('../../src/modules/notification/services/EmailService');
    const result = await EmailService.sendEmail('user@example.org', 'Test', 'welcome', {
        username: '<user>',
    });
    const message = JSON.parse(result.message);
    assert.match(message.html, /&lt;user&gt;/);
    assert.equal(message.from.address, 'system@example.org');
});
