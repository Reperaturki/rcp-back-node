import { InviteService } from '../modules/auth/services/InviteService';
import readline from 'readline';
import crypto from 'crypto';
import { prisma } from '../config/database';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function askQuestion(query: string): Promise<string> {
  return new Promise((resolve) => rl.question(query, resolve));
}

function generateRandomPassword(length: number = 16) {
  return crypto.randomBytes(length).toString('base64').slice(0, length);
}

(async () => {
  try {
    console.log('🔹 Fetching available roles...');
    // Pobierz dostępne role z bazy danych (tylko id i name)
    const roles = await prisma.role.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    if (roles.length === 0) {
      console.error('❌ No roles found in database.');
      return;
    }

    // Wypisz dostępne role z numeracją
    console.log('Available roles:');
    roles.forEach((role, index) => {
      console.log(`${index + 1}. ${role.name}`);
    });

    // Zapytaj użytkownika o numer roli
    const roleNumberStr = await askQuestion(
      'Enter the number of the desired role: '
    );
    const roleNumber = parseInt(roleNumberStr, 10);

    // Walidacja wyboru
    if (isNaN(roleNumber) || roleNumber < 1 || roleNumber > roles.length) {
      console.error('❌ Invalid role number selected.');
      return;
    }

    const selectedRole = roles[roleNumber - 1];

    console.log('🔹 Creating new user invite in RCP System...');
    const email = await askQuestion('Enter email: ');

    // Utwórz zaproszenie z wybraną rolą (zakładam, że role są przekazywane przez name)
    const invite = await InviteService.createInvite(email, selectedRole.id);

    console.log(`🔗 Invite ${invite.token} link sent to: ${email}`);

    // Opcjonalnie możesz tutaj dodać wysyłkę maila z zaproszeniem:
    // await EmailService.sendEmail(email, 'Invitation to RCP System', 'inviteTemplate', { inviteLink: `https://yourapp.com/invite/${invite.token}` });
    // console.log('📨 Invitation email sent.');
  } catch (error: any) {
    console.error('❌ Error:', error.message);
  } finally {
    rl.close();
  }
})();
