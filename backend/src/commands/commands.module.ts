import { Module } from '@nestjs/common';
import { CommandsController } from './commands.controller';
import { CommandsService } from './commands.service';
import { CommandsGateway } from './commands.gateway';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [CommandsController],
  providers: [CommandsService, CommandsGateway],
  exports: [CommandsGateway],
})
export class CommandsModule {}
