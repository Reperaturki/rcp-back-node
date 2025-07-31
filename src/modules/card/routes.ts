import { Router } from 'express';
import { CardController } from './controllers/CardController';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.get(
  '/',
  /*
  #swagger.tags = ['Card']
  #swagger.summary = 'Get all cards'
  #swagger.description = 'Returns a list of all cards in the system along with assigned employee and metadata.'
  #swagger.path = '/card'
  #swagger.responses[200] = {
    description: 'List of cards',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            cards: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  key: { type: "string" },
                  employee: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      firstName: { type: "string" },
                      lastName: { type: "string" }
                    }
                  },
                  metadata: { type: "object", nullable: true },
                  createdAt: { type: "string", format: "date-time" },
                  updatedAt: { type: "string", format: "date-time" }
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
  requireAuth(Roles.ADMIN),
  CardController.getAll
);
router.post(
  '/assign',
  /*
  #swagger.tags = ['Card']
  #swagger.summary = 'Assign a card'
  #swagger.description = 'Assigns a card to an employee.'
  #swagger.path = '/card/assign'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["key", "employeeId"],
          properties: {
            key: { type: "string", example: "abc123" },
            employeeId: { type: "string", example: "e9bed270-80fc-4420-8dfe-192e4f92fe47" },
            metadata: { type: "object", nullable: true }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Card assigned successfully',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            key: { type: "string" },
            employeeId: { type: "string" },
            metadata: { type: "object", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  CardController.assignCard
);
router.get(
  '/employee/:employeeId',
  /*
  #swagger.tags = ['Card']
  #swagger.summary = 'Get cards assigned to employee'
  #swagger.description = 'Returns all cards assigned to a specific employee.'
  #swagger.path = '/card/employee/{employeeId}'
  #swagger.parameters['employeeId'] = {
    in: 'path',
    required: true,
    type: 'string',
    example: 'e9bed270-80fc-4420-8dfe-192e4f92fe47'
  }
  #swagger.responses[200] = {
    description: 'Employee cards',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            cards: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  key: { type: "string" },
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
  requireAuth(Roles.ADMIN),
  CardController.getEmployeeCards
);
router.get(
  '/:cardId',
  /*
  #swagger.tags = ['Card']
  #swagger.summary = 'Get card by ID'
  #swagger.description = 'Returns a single card with assigned employee and metadata.'
  #swagger.path = '/card/{cardId}'
  #swagger.parameters['cardId'] = {
    in: 'path',
    required: true,
    type: 'string',
    example: '123e4567-e89b-12d3-a456-426614174000'
  }
  #swagger.responses[200] = {
    description: 'Card data',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            key: { type: "string" },
            employee: {
              type: "object",
              properties: {
                id: { type: "string" },
                firstName: { type: "string" },
                lastName: { type: "string" }
              }
            },
            metadata: { type: "object", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  CardController.getCardById
);
router.delete(
  '/:cardId',
  /*
  #swagger.tags = ['Card']
  #swagger.summary = 'Delete card'
  #swagger.description = 'Deletes a card by its ID.'
  #swagger.path = '/card/{cardId}'
  #swagger.parameters['cardId'] = {
    in: 'path',
    required: true,
    type: 'string',
    example: '123e4567-e89b-12d3-a456-426614174000'
  }
  #swagger.responses[200] = {
    description: 'Card deleted successfully',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Card deleted successfully." }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  CardController.deleteCard
);

export default router;
