import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { prisma } from './database';
import { verifyPassword } from '../utils/passwordUtils';
import { AppError, ErrorNames } from '../errors/errorHandler';

passport.use(
  new LocalStrategy(
    {
      usernameField: 'email', // Używamy emaila zamiast username
      passwordField: 'password',
    },
    async (email, password, done) => {
      try {
        const user = await prisma.user.findUnique({
          where: { email, role: { deletedAt: null } },
          select: {
            id: true,
            username: true,
            email: true,
            isActive: true,
            createdAt: true,
            updatedAt: true,
            role: {
              select: {
                id: true,
                name: true,
              },
            },
            department: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        });

        if (!user) {
          return done(
            new AppError(ErrorNames.UNAUTHORIZED, 401, 'Invalid credentials')
          );
        }

        // Pobieramy ostatnie hasło użytkownika
        const lastPassword = await prisma.password.findFirst({
          where: { userId: user.id },
          orderBy: { createdAt: 'desc' },
        });

        if (
          !lastPassword ||
          !(await verifyPassword(password, lastPassword.hash, lastPassword.salt))
        ) {
          return done(
            new AppError(ErrorNames.UNAUTHORIZED, 401, 'Invalid credentials')
          );
        }

        if (!user.isActive) {
          return done(new AppError(ErrorNames.FORBIDDEN, 403, 'User is inactive'));
        }

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }
  )
);

// Serializacja użytkownika (zapisywanie do sesji)
passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

// Deserializacja użytkownika (pobieranie z sesji)
passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id, isActive: true, role: { deletedAt: null } },
      include: {
        role: {
          select: {
            id: true,
            name: true,
          },
        },
        department: true,
      },
    });
    done(null, user || false);
  } catch (error) {
    done(error);
  }
});

export default passport;
