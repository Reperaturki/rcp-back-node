import { Router } from 'express';
import { CardReaderController } from './controllers/CardReaderController';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.post(
  '/create',
  /*
  #swagger.tags = ['Card Reader']
  #swagger.summary = 'Create a new card reader'
  #swagger.description = 'Creates a new card reader and stores it in the system.'
  #swagger.path = '/card-reader/create',
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["name", "type", "departmentIds"],
          properties: {
            name: { type: "string", example: "Wejście główne" },
            departmentIds: { type: "array", minItems: 1, uniqueItems: true, items: { type: "string", format: "uuid" } },
            type: {
              type: "string",
              enum: ["ENTRY", "EXIT", "BOTH"],
              example: "ENTRY"
            },
            readerIp: { type: "string", nullable: true, example: "192.168.1.20" },
            metadata: { type: "object", nullable: true }
          }
        }
      }
    }
  }
  #swagger.responses[422] = { description: 'Invalid input or inactive department' }
  #swagger.responses[201] = {
    description: 'Card reader created',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            departments: { type: "array", items: { type: "object", properties: {
              id: { type: "string", format: "uuid" }, name: { type: "string" }
            } } },
            type: { type: "string" },
            readerIp: { type: "string", nullable: true },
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
  requireAuth(Roles.ADMIN),
  CardReaderController.createReader
);
router.get(
  '/list',
  /*
  #swagger.tags = ['Card Reader']
  #swagger.summary = 'Get all card readers'
  #swagger.description = 'Returns a list of all card readers in the system.'
  #swagger.path = '/card-reader/list',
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
                  departments: { type: "array", items: { type: "object", properties: {
                    id: { type: "string", format: "uuid" }, name: { type: "string" }
                  } } },
                  type: { type: "string", enum: ["ENTRY", "EXIT", "BOTH"] },
                  readerIp: { type: "string", nullable: true },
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
  requireAuth(Roles.ADMIN),
  CardReaderController.getAllReaders
);
router.get(
  '/:readerId',
  /*
  #swagger.tags = ['Card Reader']
  #swagger.summary = 'Get card reader by ID'
  #swagger.description = 'Fetches details of a specific card reader by its ID.'
  #swagger.path = '/card-reader/{readerId}',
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
            departments: { type: "array", items: { type: "object", properties: {
              id: { type: "string", format: "uuid" }, name: { type: "string" }
            } } },
            type: { type: "string", enum: ["ENTRY", "EXIT", "BOTH"] },
            readerIp: { type: "string", nullable: true },
            metadata: { type: "object", nullable: true },
            createdAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  CardReaderController.getReaderById
);
router.delete(
  '/:readerId',
  /*
  #swagger.tags = ['Card Reader']
  #swagger.summary = 'Delete card reader'
  #swagger.description = 'Marks the card reader as deleted in the system.'
  #swagger.path = '/card-reader/{readerId}',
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
  requireAuth(Roles.ADMIN),
  CardReaderController.deleteReader
);

router.post(
  '/restart',
  /*
  #swagger.tags = ['Card Reader']
  #swagger.summary = 'Restart card reader'
  #swagger.description = 'Connects to the requested reader IP over SSH and sends the restart command.'
  #swagger.path = '/card-reader/restart',
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["readerIp"],
          properties: {
            readerIp: { type: "string", example: "192.168.1.20" }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Restart command sent',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Card reader restart command sent successfully" },
            readerIp: { type: "string", example: "192.168.1.20" }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  CardReaderController.restartReader
);

router.patch(
  '/:readerId',
  /* 
  #swagger.tags = ['Card Reader'],
  #swagger.summary = 'Updates a card reader by ID',
  #swagger.description = 'Updates the details of a specific card reader. Requires admin privileges.',
  #swagger.path = '/card-reader/{readerId}',
  #swagger.parameters['readerId'] = {
    in: 'path',
    description: 'UUID of the card reader to update',
    required: true,
    type: 'string',
    format: 'uuid',
    example: 'd9e2a99b-4321-4abc-afdd-112233445566'
  },
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Main Entrance Reader' },
            departmentIds: { type: 'array', minItems: 1, uniqueItems: true, items: { type: 'string', format: 'uuid' } },
            type: { type: 'string', enum: ['ENTRY', 'EXIT', 'BOTH'], example: 'BOTH' },
            readerIp: { type: 'string', nullable: true, example: '192.168.1.20' }
          },
          required: ['name', 'type', 'departmentIds']
        }
      }
    }
  },
  #swagger.responses[200] = {
    description: 'Card reader successfully updated',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', example: 'd9e2a99b-4321-4abc-afdd-112233445566' },
            name: { type: 'string', example: 'Main Entrance Reader' },
            departments: { type: 'array', items: { type: 'object', properties: {
              id: { type: 'string', format: 'uuid' }, name: { type: 'string' }
            } } },
            type: { type: 'string', enum: ['ENTRY', 'EXIT', 'BOTH'], example: 'BOTH' },
            readerIp: { type: 'string', nullable: true, example: '192.168.1.20' },
            metadata: { type: 'object', nullable: true },
            createdAt: { type: 'string', format: 'date-time', example: '2024-12-31T12:34:56Z' },
            updatedAt: { type: 'string', format: 'date-time', example: '2025-07-31T10:00:00Z' },
            deletedAt: { type: ['string', 'null'], format: 'date-time', nullable: true, example: null }
          }
        }
      }
    }
  },
  #swagger.responses[401] = { description: 'Unauthorized: admin privileges required' },
  #swagger.responses[404] = { description: 'Card reader not found' },
  #swagger.responses[422] = { description: 'Invalid input or inactive department' },
  */
  requireAuth(Roles.ADMIN),
  CardReaderController.updateReader
);

export default router;
