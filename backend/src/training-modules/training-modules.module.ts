import { Module } from '@nestjs/common';
import { TrainingModulesController } from './training-modules.controller';
import { TrainingModulesService } from './training-modules.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [TrainingModulesController],
  providers: [TrainingModulesService],
})
export class TrainingModulesModule {}
