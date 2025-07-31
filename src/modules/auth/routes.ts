import { Router } from 'express';
import { AuthController } from './controllers/AuthController';
import passport from 'passport';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { isAdmin } from '../../middlewares/isAdmin';
import { InviteController } from './controllers/InviteController';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.post(
  '/login',
  /*
  #swagger.tags = ['Auth']
  #swagger.summary = 'Log in to the system'
  #swagger.description = 'Authenticate a user using local strategy (username/password).'
  #swagger.path = '/auth/login'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", example: "admin@example.com" },
            password: { type: "string", example: "admin123" }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Logged in successfully',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            user: {
              type: "object",
              properties: {
                id: { type: "string" },
                username: { type: "string" },
                email: { type: "string" },
                role: { type: "string" },
                isActive: { type: "boolean" },
                createdAt: { type: "string", format: "date-time" },
                updatedAt: { type: "string", format: "date-time" }
              }
            }
          }
        }
      }
    }
  }
*/
  passport.authenticate('local'),
  AuthController.login
);
router.post(
  '/logout',
  /*
  #swagger.tags = ['Auth']
  #swagger.summary = 'Log out'
  #swagger.description = 'Logs the current user out by destroying the session.'
  #swagger.path = '/auth/logout'
  #swagger.responses[200] = {
    description: 'Logged out successfully',
    schema: { type: "string", example: "Logged out" }
  }
*/
  requireAuth(),
  AuthController.logout
);
router.post(
  '/change-password',
  /*
  #swagger.tags = ['Auth']
  #swagger.summary = 'Change password'
  #swagger.description = 'Allows an authenticated user to change their password.'
  #swagger.path = '/auth/change-password'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["oldPassword", "newPassword"],
          properties: {
            oldPassword: { type: "string", example: "oldPass123" },
            newPassword: { type: "string", example: "newSecurePass456" }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Password changed successfully',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Password changed successfully." }
          }
        }
      }
    }
  }
*/
  requireAuth(),
  AuthController.changePassword
);
router.post(
  '/request-password-reset',
  /*
  #swagger.tags = ['Auth']
  #swagger.summary = 'Request password reset'
  #swagger.description = 'Initiates password reset and sends an email with reset link if user exists.'
  #swagger.path = '/auth/request-password-reset'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["email"],
          properties: {
            email: { type: "string", example: "user@example.com" }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Reset request accepted',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Password reset email sent." },
            retryAfterSeconds: { type: "number", example: 3600, nullable: true }
          }
        }
      }
    }
  }
*/
  AuthController.requestPasswordReset
);
router.post(
  '/reset-password',
  /*
  #swagger.tags = ['Auth']
  #swagger.summary = 'Reset password'
  #swagger.description = 'Resets user password using token provided in the email.'
  #swagger.path = '/auth/reset-password'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["token", "newPassword"],
          properties: {
            token: { type: "string", example: "abcd1234efgh5678" },
            newPassword: { type: "string", example: "myNewPassword123" }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Password reset successful',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Password has been reset." }
          }
        }
      }
    }
  }
*/
  AuthController.resetPassword
);
router.post(
  '/invite',
  /*
  #swagger.tags = ['Auth']
  #swagger.summary = 'Create new invitation'
  #swagger.description = 'Allows an admin to invite a new user to the system.'
  #swagger.path = '/auth/invite'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["email", "role"],
          properties: {
            email: { type: "string", example: "newuser@example.com" },
            role: { type: "string", example: "admin" }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Invitation created',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Invite sent." }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  InviteController.createInvite
);
router.post(
  '/invite/resend',
  /*
  #swagger.tags = ['Auth']
  #swagger.summary = 'Resend invitation'
  #swagger.description = 'Resends an invitation email to a user.'
  #swagger.path = '/auth/invite/resend'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["email"],
          properties: {
            email: { type: "string", example: "user@example.com" }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Invitation resent',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Invitation resent." }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  InviteController.resendInvite
);
router.post(
  '/invite/accept',
  /*
  #swagger.tags = ['Auth']
  #swagger.summary = 'Accept invitation'
  #swagger.description = 'Accepts invitation and creates user account.'
  #swagger.path = '/auth/invite/accept'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["token", "password"],
          properties: {
            token: { type: "string", example: "invite-token-1234" },
            password: { type: "string", example: "securePassword123" }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Invitation accepted',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Account created successfully." }
          }
        }
      }
    }
  }
*/
  InviteController.acceptInvite
);
router.delete(
  '/invite/remove',
  /*
  #swagger.tags = ['Auth']
  #swagger.summary = 'Remove invitation'
  #swagger.description = 'Deletes an existing pending invitation.'
  #swagger.path = '/auth/invite/remove'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["email"],
          properties: {
            email: { type: "string", example: "user@example.com" }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Invitation removed',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Invitation removed." }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  InviteController.deleteInvite
);
router.get(
  '/invite/list',
  /*
  #swagger.tags = ['Auth']
  #swagger.summary = 'List all invites'
  #swagger.description = 'Returns a list of all created invitations.'
  #swagger.path = '/auth/invite/list'
  #swagger.responses[200] = {
    description: 'List of invites',
    content: {
      "application/json": {
        schema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              accepted: { type: "boolean", example: false },
              acceptedAt: { type: "string", format: "date-time", nullable: true },
              email: { type: "string" },
              role: { type: "string" },
              expiresAt: { type: "string", format: "date-time" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" }
            }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  InviteController.listInvites
);
router.get(
  '/invite/:id',
  /*
  #swagger.tags = ['Auth']
  #swagger.summary = 'Get invite by ID'
  #swagger.description = 'Returns a specific invitation by its ID.'
  #swagger.path = '/auth/invite/{id}'
  #swagger.parameters["id"] = {
    in: "path",
    required: true,
    type: "string"
  }
  #swagger.responses[200] = {
    description: 'Invite found',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            accepted: { type: "boolean" },
            acceptedAt: { type: "string", format: "date-time", nullable: true },
            email: { type: "string" },
            role: { type: "string" },
            expiresAt: { type: "string", format: "date-time" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  InviteController.getInviteById
);

export default router;
