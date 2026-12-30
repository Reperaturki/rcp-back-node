import { prisma } from "../../../config/database";
import { AppError, ErrorNames } from "../../../errors/errorHandler";
import {
  CreateCardReaderResponse,
  DeleteCardReaderResponse,
  GetAllCardReadersResponse,
  RestartCardReaderResponse,
  UpdateCardReaderResponse,
} from "../../../types/models/cardReader";
import { Client } from "ssh2";

export class CardReaderService {
  static async createReader(
    name: string,
    type: string,
    readerIp?: string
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
      data: { name, type, readerIp },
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
          readerIp: true,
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
        readerIp: true,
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
    type: string,
    readerIp?: string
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

    const [reader] = await prisma.cardReader.updateManyAndReturn({
      where: { id: readerId, deletedAt: null },
      data: { name, type, readerIp },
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
