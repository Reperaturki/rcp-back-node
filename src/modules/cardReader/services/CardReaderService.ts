import { prisma } from "../../../config/database";
import { AppError, ErrorNames } from "../../../errors/errorHandler";
import {
  CreateCardReaderResponse,
  DeleteCardReaderResponse,
  GetAllCardReadersResponse,
  UpdateCardReaderResponse,
} from "../../../types/models/cardReader";

export class CardReaderService {
  static async createReader(
    name: string,
    type: string
  ): Promise<CreateCardReaderResponse> {
    // Sprawdzamy, czy czytnik o takiej nazwie już istnieje
    const existingReader = await prisma.cardReader.findFirst({
      where: { name, deletedAt: null },
    });
    if (existingReader) {
      throw new AppError(
        ErrorNames.CONFLICT,
        409,
        "Card reader with this name already exists"
      );
    }

    // Tworzymy nowy czytnik
    const reader = await prisma.cardReader.create({
      data: { name, type },
    });

    return { ...reader };
  }

  static async getAllReaders(
    limit: number = 100,
    offset: number = 0,
    _orderBy: string = "createdAt",
    sort: string = "desc"
  ): Promise<GetAllCardReadersResponse> {
    const result = await Promise.allSettled([
      prisma.cardReader.findMany({
        where: {
          deletedAt: null,
        },
        select: {
          id: true,
          name: true,
          type: true,
          metadata: true,
          createdAt: true,
        },
        orderBy: { [_orderBy]: sort },
        skip: offset,
        take: limit,
      }),
      prisma.cardReader.count({
        where: { deletedAt: null },
      }),
    ]);

    if (result[0].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching card readers, promise rejected: ${result[0].reason}`
      );
    }

    const readers = result[0].value;

    if (result[1].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error counting card readers, promise rejected: ${result[1].reason}`
      );
    }

    const count = result[1].value;

    return {
      readers,
      limit,
      offset,
      count,
    };
    // Pobieramy listę wszystkich czytników
  }

  static async getReader(readerId: string) {
    const reader = await prisma.cardReader.findUnique({
      where: { id: readerId, deletedAt: null },
      select: {
        id: true,
        name: true,
        type: true,
        metadata: true,
        createdAt: true,
      },
    });

    if (!reader) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Card reader not found"
      );
    }

    return reader;
  }

  static async deleteReader(
    readerId: string
  ): Promise<DeleteCardReaderResponse> {
    // Sprawdzamy, czy czytnik istnieje
    const reader = await prisma.cardReader.findUnique({
      where: { id: readerId, deletedAt: null },
    });
    if (!reader) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Card reader not found"
      );
    }

    // Usuwamy czytnik
    // await prisma.cardReader.delete({ where: { id: readerId } });

    await prisma.cardReader.update({
      where: { id: readerId },
      data: {
        deletedAt: new Date(),
      },
    });

    return { message: "Card reader deleted successfully" };
  }

  static async updateReader(
    readerId: string,
    name: string,
    type: string
  ): Promise<UpdateCardReaderResponse> {
    // Sprawdzamy, czy czytnik o takiej nazwie już istnieje
    const existingReader = await prisma.cardReader.findFirst({
      where: { name, deletedAt: null, NOT: { id: readerId } },
    });
    if (existingReader) {
      throw new AppError(
        ErrorNames.CONFLICT,
        409,
        "Card reader with this name already exists"
      );
    }

    // Updatujemy czytnik
    const reader = await prisma.cardReader.update({
      where: { id: readerId },
      data: {
        name: name,
        type: type,
      },
    });

    return { ...reader };
  }
}
