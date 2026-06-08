import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TrainingModulesService {
  constructor(private prisma: PrismaService) {}

  /** Returns all active XR training modules */
  async findAll() {
    const modules = await this.prisma.trainingModule.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
    return { success: true, modules };
  }

  /** Creates a new training module (SUPERADMIN only) */
  async create(data: { name: string; executablePath: string; description?: string }) {
    const module = await this.prisma.trainingModule.create({ data });
    return { success: true, module };
  }
}
