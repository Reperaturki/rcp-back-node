"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const CardReaderController_1 = require("./controllers/CardReaderController");
const authMiddleware_1 = require("../../middlewares/authMiddleware");
const isAdmin_1 = require("../../middlewares/isAdmin");
const router = (0, express_1.Router)();
router.post("/create", 
/*
#swagger.tags = ['Card Reader']
#swagger.summary = 'Create a new card reader'
#swagger.description = 'Creates a new card reader and stores it in the system.'
#swagger.requestBody = {
  required: true,
  content: {
    "application/json": {
      schema: {
        type: "object",
        required: ["name", "type"],
        properties: {
          name: { type: "string", example: "Wejście główne" },
          type: {
            type: "string",
            enum: ["ENTRY", "EXIT", "BOTH"],
            example: "ENTRY"
          },
          metadata: { type: "object", nullable: true }
        }
      }
    }
  }
}
#swagger.responses[200] = {
  description: 'Card reader created',
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          type: { type: "string" },
          metadata: { type: "object", nullable: true },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          deletedAt: { type: "string", format: "date-time", nullable: true }
        }
      }
    }
  }
}
*/
authMiddleware_1.isAuthenticated, isAdmin_1.isAdmin, CardReaderController_1.CardReaderController.createReader);
router.get("/list", 
/*
#swagger.tags = ['Card Reader']
#swagger.summary = 'Get all card readers'
#swagger.description = 'Returns a list of all card readers in the system.'
#swagger.responses[200] = {
  description: 'List of card readers',
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          readers: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                type: { type: "string", enum: ["ENTRY", "EXIT", "BOTH"] },
                metadata: { type: "object", nullable: true },
                createdAt: { type: "string", format: "date-time" }
              }
            }
          },
          count: { type: "number" },
          offset: { type: "number" },
          limit: { type: "number" }
        }
      }
    }
  }
}
*/
authMiddleware_1.isAuthenticated, isAdmin_1.isAdmin, CardReaderController_1.CardReaderController.getAllReaders);
router.get("/:readerId", 
/*
#swagger.tags = ['Card Reader']
#swagger.summary = 'Get card reader by ID'
#swagger.description = 'Fetches details of a specific card reader by its ID.'
#swagger.parameters['readerId'] = {
  in: 'path',
  required: true,
  type: 'string',
  example: 'b9220257-51ac-4973-926a-96a42d0c7a47'
}
#swagger.responses[200] = {
  description: 'Card reader details',
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          type: { type: "string", enum: ["ENTRY", "EXIT", "BOTH"] },
          metadata: { type: "object", nullable: true },
          createdAt: { type: "string", format: "date-time" }
        }
      }
    }
  }
}
*/
authMiddleware_1.isAuthenticated, isAdmin_1.isAdmin, CardReaderController_1.CardReaderController.getReaderById);
router.delete("/:readerId", 
/*
#swagger.tags = ['Card Reader']
#swagger.summary = 'Delete card reader'
#swagger.description = 'Marks the card reader as deleted in the system.'
#swagger.parameters['readerId'] = {
  in: 'path',
  required: true,
  type: 'string',
  example: 'b9220257-51ac-4973-926a-96a42d0c7a47'
}
#swagger.responses[200] = {
  description: 'Card reader deleted successfully',
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          message: { type: "string", example: "Card reader deleted successfully." }
        }
      }
    }
  }
}
*/
authMiddleware_1.isAuthenticated, isAdmin_1.isAdmin, CardReaderController_1.CardReaderController.deleteReader);
router.put("/:readerId", authMiddleware_1.isAuthenticated, isAdmin_1.isAdmin, CardReaderController_1.CardReaderController.updateReader);
exports.default = router;
