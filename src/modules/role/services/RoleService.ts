import { prisma } from '../../../config/database';
import { GetAllRolesResponse } from '../../../types/models/roles';

export class RoleService {
  static async GetAllRoles(): Promise<GetAllRolesResponse> {
    const roles = await prisma.role.findMany();
    return { roles };
  }
}
