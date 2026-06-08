import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CommandsService } from './commands.service';
import { CreateCommandDto } from './dto/create-command.dto';
import { UpdateCommandStatusDto } from './dto/update-command-status.dto';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('commands')
export class CommandsController {
  constructor(private readonly commandsService: CommandsService) {}

  /**
   * POST /commands
   * Admin dispatches a training command to a trainee's machine.
   * Requires: Firebase auth + SUPERADMIN or INSTRUCTOR role.
   */
  @Post()
  @UseGuards(FirebaseAuthGuard, RolesGuard)
  @Roles('SUPERADMIN', 'INSTRUCTOR')
  dispatch(@Body() dto: CreateCommandDto, @CurrentUser() user: any) {
    return this.commandsService.dispatch(dto, user.sub);
  }

  /**
   * GET /commands
   * Admin views command history (optionally filtered by machineId).
   * Requires: Firebase auth + SUPERADMIN or INSTRUCTOR role.
   */
  @Get()
  @UseGuards(FirebaseAuthGuard, RolesGuard)
  @Roles('SUPERADMIN', 'INSTRUCTOR')
  findAll(@Query('machineId') machineId?: string) {
    return this.commandsService.findAll(machineId);
  }

  /**
   * GET /commands/pending?machineId=<id>
   * Agent polls for PENDING commands targeted at its machine.
   * Requires: API key in x-api-key header.
   * Used as fallback on reconnect (primary delivery is WebSocket).
   */
  @Get('pending')
  @UseGuards(ApiKeyGuard)
  getPending(@Query('machineId') machineId: string) {
    return this.commandsService.getPending(machineId);
  }

  /**
   * PATCH /commands/:id/status
   * Agent updates the execution status of a command.
   * Requires: API key in x-api-key header.
   */
  @Patch(':id/status')
  @UseGuards(ApiKeyGuard)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateCommandStatusDto) {
    return this.commandsService.updateStatus(id, dto);
  }
}
