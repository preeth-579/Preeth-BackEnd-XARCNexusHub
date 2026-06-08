import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { TrainingModulesService } from './training-modules.service';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('training-modules')
@UseGuards(FirebaseAuthGuard, RolesGuard)
export class TrainingModulesController {
  constructor(private readonly service: TrainingModulesService) {}

  /**
   * GET /training-modules
   * Returns all active XR training modules for admin dropdown.
   * Accessible by SUPERADMIN and INSTRUCTOR.
   */
  @Get()
  @Roles('SUPERADMIN', 'INSTRUCTOR')
  findAll() {
    return this.service.findAll();
  }

  /**
   * POST /training-modules
   * Creates a new XR training module entry.
   * SUPERADMIN only.
   */
  @Post()
  @Roles('SUPERADMIN')
  create(
    @Body() body: { name: string; executablePath: string; description?: string },
  ) {
    return this.service.create(body);
  }
}
