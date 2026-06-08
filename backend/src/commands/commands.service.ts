import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCommandDto } from './dto/create-command.dto';
import { UpdateCommandStatusDto } from './dto/update-command-status.dto';
import { CommandStatus } from '@prisma/client';
import { CommandsGateway } from './commands.gateway';

@Injectable()
export class CommandsService {
  constructor(
    private prisma: PrismaService,
    private gateway: CommandsGateway,
  ) {}

  /**
   * Dispatches a new training command.
   * Called by SUPERADMIN or INSTRUCTOR from the dashboard.
   */
  async dispatch(dto: CreateCommandDto, issuedById: string) {
    // Validate trainee exists and is a STUDENT
    const trainee = await this.prisma.user.findUnique({ where: { id: dto.traineeId } });
    if (!trainee) throw new NotFoundException('Trainee not found');
    if (trainee.role !== 'STUDENT') throw new ForbiddenException('Target user is not a STUDENT');

    // Validate module exists and is active
    const module = await this.prisma.trainingModule.findUnique({ where: { id: dto.moduleId } });
    if (!module) throw new NotFoundException('Training module not found');
    if (!module.isActive) throw new ForbiddenException('Training module is inactive');

    const command = await this.prisma.trainingCommand.create({
      data: {
        traineeId: dto.traineeId,
        moduleId: dto.moduleId,
        issuedById,
        machineId: dto.machineId,
        status: CommandStatus.PENDING,
      },
      include: {
        trainee: { select: { id: true, email: true, role: true } },
        module: true,
        issuedBy: { select: { id: true, email: true } },
      },
    });

    // Push command to connected agent via WebSocket
    this.gateway.sendCommandToMachine(dto.machineId, command);

    return { success: true, command };
  }

  /**
   * Returns all PENDING commands for a given machineId.
   * Used as fallback polling by the agent on reconnect.
   */
  async getPending(machineId: string) {
    const commands = await this.prisma.trainingCommand.findMany({
      where: { machineId, status: CommandStatus.PENDING },
      include: {
        trainee: { select: { id: true, email: true, role: true } },
        module: true,
        issuedBy: { select: { id: true, email: true } },
      },
      orderBy: { issuedAt: 'asc' },
    });
    return { success: true, commands };
  }

  /**
   * Updates a command's status — called by the agent after execution.
   */
  async updateStatus(commandId: string, dto: UpdateCommandStatusDto) {
    const command = await this.prisma.trainingCommand.findUnique({ where: { id: commandId } });
    if (!command) throw new NotFoundException('Command not found');

    const now = new Date();
    const updated = await this.prisma.trainingCommand.update({
      where: { id: commandId },
      data: {
        status: dto.status,
        errorMessage: dto.errorMessage ?? null,
        executedAt: dto.status === CommandStatus.EXECUTING ? now : command.executedAt,
        completedAt:
          dto.status === CommandStatus.COMPLETED || dto.status === CommandStatus.FAILED ? now : null,
      },
      include: {
        trainee: { select: { id: true, email: true } },
        module: true,
        issuedBy: { select: { id: true, email: true } },
      },
    });

    // Broadcast status update to all admin clients watching this machine
    this.gateway.broadcastStatusUpdate(updated);

    return { success: true, command: updated };
  }

  /**
   * Returns all commands (admin view) — optionally filtered by machineId.
   */
  async findAll(machineId?: string) {
    const commands = await this.prisma.trainingCommand.findMany({
      where: machineId ? { machineId } : undefined,
      include: {
        trainee: { select: { id: true, email: true } },
        module: { select: { id: true, name: true } },
        issuedBy: { select: { id: true, email: true } },
      },
      orderBy: { issuedAt: 'desc' },
      take: 100,
    });
    return { success: true, commands };
  }
}
