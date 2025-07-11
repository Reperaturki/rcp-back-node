import { Request, Response, NextFunction } from "express";
import { CardService } from "../services/CardService";
import {
  AssignCardSchema,
  GetEmployeeCardsSchema,
  DeleteCardSchema,
  GetCardByIdSchema,
  GetAllCardsSchema,
} from "../../../types/schemas/card";

export class CardController {
  static async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetAllCardsSchema.parse(req.query);

      const result = await CardService.getAll(
        validatedData.limit,
        validatedData.offset,
        validatedData.orderBy,
        validatedData.sort
      );

      res.status(200).json(result);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async getCardById(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetCardByIdSchema.parse(req.params);

      const result = await CardService.getById(validatedData.cardId);
      res.status(200).json(result);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async assignCard(req: Request, res: Response, next: NextFunction) {
    try {
      // const { employeeId, cardKey } = req.body;
      const validatedData = AssignCardSchema.parse(req.body);

      const result = await CardService.assignCard(
        validatedData.employeeId,
        validatedData.cardKey
      );
      res.status(201).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async getEmployeeCards(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = GetEmployeeCardsSchema.parse({
        ...req.params,
        ...req.query,
      });

      const result = await CardService.getEmployeeCards(
        validatedData.employeeId,
        validatedData.limit,
        validatedData.offset,
        validatedData.orderBy,
        validatedData.sort
      );
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async deleteCard(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = DeleteCardSchema.parse(req.params);
      const result = await CardService.deleteCard(validatedData.cardId);
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }
}
