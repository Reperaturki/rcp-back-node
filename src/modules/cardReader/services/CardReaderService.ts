import { prisma } from "../../../config/database";
import { AppError, ErrorNames } from "../../../errors/errorHandler";
import { Prisma } from "../../../generated/prisma/client";
import type {
  CreateCardReaderRequest,
  UpdateCardReaderRequest,
} from "../../../types/schemas/cardReader";
import {
  CreateCardReaderResponse,
  DeleteCardReaderResponse,
  GetAllCardReadersResponse,
  GetCardReaderByIdResponse,
  RestartCardReaderResponse,
  UpdateCardReaderResponse,
} from "../../../types/models/cardReader";
import { Client } from "ssh2";

const activeDepartments = {
  where: { deletedAt: null },
  select: { id: true, name: true },
  orderBy: { name: "asc" },
} as const;

const readerSelect = {
  id: true,
  name: true,
  type: true,
  readerIp: true,
  departments: activeDepartments,
  metadata: true,
  createdAt: true,
} as const;

export class CardReaderService {
  private static async validateReader(
    tx: Prisma.TransactionClient,
    { name, departmentIds }: CreateCardReaderRequest,
    readerId?: string
  ) {
    const existingReader = await tx.cardReader.findFirst({
      where: { name, deletedAt: null, ...(readerId && { NOT: { id: readerId } }) },
      select: { id: true },
    });
    if (existingReader) {
      throw new AppError(ErrorNames.CONFLICT, 409, "Card reader with this name already exists");
    }

    const departments = await tx.department.findMany({
      where: { id: { in: departmentIds }, deletedAt: null },
      select: { id: true },
    });
    if (!departments.length || departments.length !== departmentIds.length) {
      throw new AppError(ErrorNames.VALIDATION_ERROR, 422, "Invalid department selection");
    }
    return departments;
  }

  static async createReader(data: CreateCardReaderRequest): Promise<CreateCardReaderResponse> {
    const { name, type, readerIp } = data;
    return prisma.$transaction(async (tx) => {
      const departments = await this.validateReader(tx, data);
      return tx.cardReader.create({
        data: { name, type, readerIp, departments: { connect: departments } },
        include: { departments: activeDepartments },
      });
    }, { isolationLevel: "Serializable" });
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
        select: readerSelect,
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
  }

  static async getReader(readerId: string): Promise<GetCardReaderByIdResponse> {
    const reader = await prisma.cardReader.findUnique({
      where: { id: readerId, deletedAt: null },
      select: readerSelect,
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

    await prisma.cardReader.update({
      where: { id: readerId },
      data: {
        deletedAt: new Date(),
      },
    });

    return { message: "Card reader deleted successfully" };
  }

  static async updateReader(data: UpdateCardReaderRequest): Promise<UpdateCardReaderResponse> {
    const { readerId, name, type, readerIp } = data;
    try {
      return await prisma.$transaction(async (tx) => {
        const departments = await this.validateReader(tx, data, readerId);
        return tx.cardReader.update({
          where: { id: readerId, deletedAt: null },
          data: { name, type, readerIp, departments: { set: departments } },
          include: { departments: activeDepartments },
        });
      }, { isolationLevel: "Serializable" });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, "Card reader not found");
      }
      throw error;
    }
  }

  static async restartReader(
    readerIp: string
  ): Promise<RestartCardReaderResponse> {
    const username = process.env.READER_SSH_USERNAME;
    const password = process.env.READER_SSH_PASSWORD;
    const port = Number(process.env.READER_SSH_PORT || 22);
    const command = process.env.READER_RESTART_COMMAND || "shutdown -r now";

    if (!username || !password) {
      throw new AppError(
        ErrorNames.INTERNAL_SERVER_ERROR,
        500,
        "Reader SSH credentials are not configured"
      );
    }

    if (!Number.isInteger(port) || port <= 0) {
      throw new AppError(
        ErrorNames.INTERNAL_SERVER_ERROR,
        500,
        "Reader SSH port is invalid"
      );
    }

    const reader = await prisma.cardReader.findFirst({
      where: { readerIp, deletedAt: null },
      select: { id: true },
    });
    if (!reader) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, "Reader not found");
    }

    await this.executeSshCommand(readerIp, port, username, password, command);

    return {
      message: "Card reader restart command sent successfully",
      readerIp,
    };
  }

  private static executeSshCommand(
    host: string,
    port: number,
    username: string,
    password: string,
    command: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const client = new Client();
      let settled = false;

      const settle = (error?: Error) => {
        if (settled) {
          return;
        }
        settled = true;
        client.end();

        if (error) {
          reject(error);
          return;
        }

        resolve();
      };

      client
        .on("ready", () => {
          client.exec(command, (error, stream) => {
            if (error) {
              settle(error);
              return;
            }

            stream
              .on("data", () => {
                settle();
              })
              .on("close", () => settle())
              .stderr.on("data", (data: Buffer) => {
                const message = data.toString().trim();
                if (message) {
                  settle(
                    new AppError(
                      ErrorNames.INTERNAL_SERVER_ERROR,
                      500,
                      `Reader restart command failed: ${message}`
                    )
                  );
                }
              });

            setTimeout(() => settle(), 1000);
          });
        })
        .on("error", (error) => {
          settle(error);
        })
        .connect({
          host,
          port,
          username,
          password,
          readyTimeout: 10000,
        });
    });
  }
}
