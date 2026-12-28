import { prisma } from "../../../config/database";
import { AppError } from "../../../errors/errorHandler";
import { ErrorNames } from "../../../errors/errorHandler";
import {
  CreateEmployeeResponse,
  DeleteEmployeeResponse,
  GetAllEmployeesResponse,
  GetEmployeesByDepartmentResponse,
  GetOneEmployeeResponse,
  UpdateEmployeeResponse,
} from "../../../types/models/employee";

export class EmployeeService {
  static async getAll(
    limit: number = 100,
    offset: number = 0,
    _orderBy: string = "lastName",
    sort: string = "asc"
  ): Promise<GetAllEmployeesResponse> {
    const result = await Promise.allSettled([
      prisma.employee.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          firstName: true,
          middleName: true,
          lastName: true,
          metadata: true,
          createdAt: true,
          updatedAt: true,
          department: {
            select: {
              id: true,
              name: true,
            },
          },
          cards: {
            where: {
              deletedAt: null,
            },
            select: {
              id: true,
              key: true,
            },
          },
        },
        skip: offset,
        take: limit,
        orderBy: [
          { [_orderBy]: sort },
          { lastName: "asc" },
          { firstName: "asc" },
        ],
      }),
      prisma.employee.count({ where: { deletedAt: null } }),
    ]);

    if (result[0].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching employees, promise rejected: ${result[0].reason}`
      );
    }

    const employees = result[0].value;

    if (result[1].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error counting employees, promise rejected: ${result[1].reason}`
      );
    }

    const count = result[1].value;

    return {
      employees,
      limit,
      offset,
      count,
    };
  }

  static async getByDepartment(
    departmentId: string
  ): Promise<GetEmployeesByDepartmentResponse> {
    const existingDepartment = await prisma.department.findUnique({
      where: {
        id: departmentId,
      },
    });

    if (!existingDepartment) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Department with provided id not found"
      );
    }

    const employees = await prisma.employee.findMany({
      where: {
        departmentId,
        deletedAt: null,
      },
      include: {
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return { employees };
  }

  static async getOne(id: string): Promise<GetOneEmployeeResponse> {
    const dateGte = new Date();
    dateGte.setHours(0, 0, 0, 0);
    dateGte.setMonth(dateGte.getMonth() - 3);

    const employee = await prisma.employee.findUnique({
      where: { id, deletedAt: null },
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
        cards: {
          where: {
            deletedAt: null,
          },
          select: {
            id: true,
            key: true,
            metadata: true,
          },
        },
        leaves: {
          where: {
            startDate: { gte: dateGte },
          },
          select: {
            id: true,
            startDate: true,
            endDate: true,
            isApproved: true,
            rejectedAt: true,
            metadata: true,
          },
          orderBy: {
            startDate: "desc",
          },
        },
        employmentRecords: {
          where: {
            deletedAt: null,
          },
          select: {
            id: true,
            startDate: true,
            endDate: true,
            metadata: true,
            employmentType: {
              select: {
                id: true,
                name: true,
                workingHours: true,
                metadata: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 5,
        },
        preferredWorkingHours: {
          where: {
            deletedAt: null,
          },
          select: {
            id: true,
            startDate: true,
            endDate: true,
            startTime: true,
            metadata: true,
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 5,
        },
      },
    });

    if (!employee) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Employee not found"
      );
    }

    return { ...employee };
  }

  static async create(
    firstName: string,
    lastName: string,
    middleName: string | null,
    departmentId: string
  ): Promise<CreateEmployeeResponse> {
    const department = await prisma.department.findFirst({
      where: {
        id: departmentId,
      },
    });

    if (!department) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Department with provided ID not found"
      );
    }
    return prisma.employee.create({
      data: {
        firstName,
        lastName,
        middleName,
        departmentId,
      },
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
        departmentId: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  static async update(
    id: string,
    firstName: string,
    lastName: string,
    middleName: string | null,
    departmentId: string
  ): Promise<UpdateEmployeeResponse> {
    const employee = await prisma.employee.findUnique({
      where: { id, deletedAt: null },
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!employee) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Employee of provided ID not found"
      );
    }

    const department = await prisma.department.findFirst({
      where: {
        id: departmentId,
      },
    });

    if (!department) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Department with provided ID not found"
      );
    }

    return await prisma.employee.update({
      where: { id },
      data: {
        firstName,
        lastName,
        middleName,
        departmentId,
      },
      select: {
        id: true,
        firstName: true,
        middleName: true,
        lastName: true,
        departmentId: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  static async delete(id: string): Promise<DeleteEmployeeResponse> {
    const employee = await prisma.employee.findUnique({
      where: { id, deletedAt: null },
    });

    if (!employee) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Employee not found"
      );
    }

    const deletedAt = new Date();
    await prisma.$transaction([
      prisma.employee.update({
        where: { id, deletedAt: null },
        data: { deletedAt },
      }),
      prisma.card.updateMany({
        where: { employeeId: id, deletedAt: null },
        data: { deletedAt },
      }),
    ]);

    return { message: "Employee deleted successfully" };
  }
}
