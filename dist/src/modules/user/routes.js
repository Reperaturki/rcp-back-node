"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const UserController_1 = require("./controllers/UserController");
const isAdmin_1 = require("../../middlewares/isAdmin");
const authMiddleware_1 = require("../../middlewares/authMiddleware");
const router = (0, express_1.Router)();
router.get("/me", 
/*
#swagger.tags = ['User']
#swagger.summary = 'Get current user'
#swagger.description = 'Returns details of the currently authenticated user.'
#swagger.responses[200] = {
  description: 'User data retrieved successfully',
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid", example: "c762a442-38d6-4f4c-b2cf-c34f52dfd088" },
          email: { type: "string", example: "admin@example.com" },
          role: { type: "string", example: "admin" },
          username: { type: "string", example: "adminuser" },
          isActive: { type: "boolean", example: true },
          createdAt: { type: "string", format: "date-time", example: "2024-01-10T12:30:45.000Z" },
          updatedAt: { type: "string", format: "date-time", example: "2024-04-28T08:22:10.000Z" }
        }
      }
    }
  }
}
*/
authMiddleware_1.isAuthenticated, isAdmin_1.isAdmin, UserController_1.UserController.getMe);
router.put("/me/update", 
/*
#swagger.tags = ['User']
#swagger.summary = 'Update current user'
#swagger.description = 'Allows the currently authenticated user to update their own account details.'
#swagger.requestBody = {
  required: true,
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          username: { type: "string", example: "newUsername" },
          email: { type: "string", example: "newemail@example.com" }
        }
      }
    }
  }
}
#swagger.responses[200] = {
  description: 'User updated successfully',
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid", example: "c762a442-38d6-4f4c-b2cf-c34f52dfd088" },
          email: { type: "string", example: "newemail@example.com" },
          role: { type: "string", example: "admin" },
          username: { type: "string", example: "newUsername" },
          createdAt: { type: "string", format: "date-time", example: "2024-01-10T12:30:45.000Z" },
          updatedAt: { type: "string", format: "date-time", example: "2025-04-29T09:45:00.000Z" }
        }
      }
    }
  }
}
*/
authMiddleware_1.isAuthenticated, isAdmin_1.isAdmin, UserController_1.UserController.updateMe);
exports.default = router;
