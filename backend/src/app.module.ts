import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CommandsModule } from './commands/commands.module';
import { TrainingModulesModule } from './training-modules/training-modules.module';

@Module({
  imports: [PrismaModule, AuthModule, UsersModule, CommandsModule, TrainingModulesModule],
  controllers: [AppController, HealthController],
  providers: [AppService]
})
export class AppModule {}

