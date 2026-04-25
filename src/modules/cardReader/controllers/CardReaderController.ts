import { Request, Response, NextFunction } from "express";
import { CardReaderService } from "../services/CardReaderService";
import {
  CreateCardReaderSchema,
  DeleteCardReaderSchema,
  GetAllReadersSchema,
  GetCardReaderByIdSchema,
  RestartCardReaderSchema,
  UpdateCardReaderSchema,
} from "../../../types/schemas/cardReader";

export class CardReaderController {
  static async createReader(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = CreateCardReaderSchema.parse(req.body);

      const result = await CardReaderService.createReader(
        validatedData.name,
        validatedData.type,
        validatedData.readerIp
      );

      res.status(201).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async getAllReaders(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetAllReadersSchema.parse(req.query);

      const result = await CardReaderService.getAllReaders(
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

  static async getReaderById(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetCardReaderByIdSchema.parse(req.params);

      const result = await CardReaderService.getReader(validatedData.readerId);
      res.status(200).json(result);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async deleteReader(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = DeleteCardReaderSchema.parse(req.params);

      const result = await CardReaderService.deleteReader(
        validatedData.readerId
      );
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async updateReader(req: Request, res: Response, next: NextFunction) {
    try {
      const readerData = {
        ...req.body,
        readerId: req.params.readerId || undefined,
      };
      const validatedData = UpdateCardReaderSchema.parse(readerData);

      const result = await CardReaderService.updateReader(
        validatedData.readerId,
        validatedData.name,
        validatedData.type,
        validatedData.readerIp
      );
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async restartReader(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = RestartCardReaderSchema.parse(req.body);

      const result = await CardReaderService.restartReader(
        validatedData.readerIp
      );
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }
}
