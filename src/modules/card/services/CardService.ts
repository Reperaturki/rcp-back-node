import { prisma } from "../../../config/database";
import { AppError, ErrorNames } from "../../../errors/errorHandler";
import {
  AssignCardResponse,
  DeleteCardResponse,
  GetAllCardsResponse,
  GetCardByIdResponse,
  GetEmployeeCardsResponse,
} from "../../../types/models/card";

export class CardService {
  static async getAll(
    limit: number = 100,
    offset: number = 0,
    _orderBy: string = "createdAt",
    sort: string = "desc"
  ): Promise<GetAllCardsResponse> {
    // return await
    const result = await Promise.allSettled([
      prisma.card.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          key: true,
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          metadata: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { [_orderBy]: sort },
        take: limit,
        skip: offset,
      }),
      prisma.card.count({ where: { deletedAt: null } }),
    ]);

    if (result[0].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching cards, promise rejected: ${result[0].reason}`
      );
    }

    const cards = result[0].value;

    if (result[1].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error counting cards, promise rejected: ${result[1].reason}`
      );
    }

    const count = result[1].value;

    return {
      cards,
      offset,
      limit,
      count,
    };
  }

  static async getById(id: string): Promise<GetCardByIdResponse> {
    const card = await prisma.card.findUnique({
      where: { id, deletedAt: null },
      select: {
        id: true,
        key: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!card) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, "Card not found");
    }

    return card;
  }

  static async assignCard(
    employeeId: string,
    cardKey: string
  ): Promise<AssignCardResponse> {
    const result = await Promise.allSettled([
      prisma.card.findFirst({
        where: { key: cardKey, deletedAt: null },
      }),
      prisma.employee.findUnique({
        where: { id: employeeId, deletedAt: null },
      }),
    ]);

    if (result[0].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching card, promise rejecte: ${result[0].reason}`
      );
    }

    const existingCard = result[0].value;

    if (result[1].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching employee, promise rejected: ${result[1].reason}`
      );
    }

    const employee = result[1].value;

    if (existingCard) {
      throw new AppError(ErrorNames.CONFLICT, 409, "Card key already exists");
    }

    if (!employee) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Employee not found"
      );
    }

    // Przypisujemy kartę do pracownika
    const card = await prisma.card.create({
      data: {
        key: cardKey,
        employeeId: employee.id,
      },
      select: {
        id: true,
        key: true,
        employeeId: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return { ...card };
  }

  static async getEmployeeCards(
    employeeId: string,
    limit: number = 100,
    offset: number = 0,
    _orderBy: string = "createdAt",
    sort: string = "desc"
  ): Promise<GetEmployeeCardsResponse> {
    // Pobieramy karty przypisane do pracownika
    const result = await Promise.allSettled([
      prisma.card.findMany({
        where: { employeeId, deletedAt: null },
        select: {
          id: true,
          key: true,
          createdAt: true,
        },
        orderBy: { [_orderBy]: sort },
        take: limit,
        skip: offset,
      }),
      prisma.card.count({
        where: { employeeId, deletedAt: null },
      }),
    ]);

    if (result[0].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching employee cards, promise rejected: ${result[0].reason}`
      );
    }

    const cards = result[0].value;

    if (result[1].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error counting employee cards, promise rejected: ${result[1].reason}`
      );
    }

    const count = result[1].value;

    return {
      cards,
      limit,
      offset,
      count,
    };
  }

  static async deleteCard(cardId: string): Promise<DeleteCardResponse> {
    // Sprawdzamy, czy karta istnieje
    const card = await prisma.card.findUnique({
      where: { id: cardId, deletedAt: null },
    });
    if (!card) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, "Card not found");
    }

    // Usuwamy kartę
    // await prisma.card.delete({ where: { id: cardId } });
    await prisma.card.update({
      where: { id: cardId },
      data: {
        deletedAt: new Date(),
      },
    });

    return { message: "Card deleted successfully" };
  }
}
