import { Controller, Get, UseGuards } from '@nestjs/common';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';

@Controller('users')
@UseGuards(FirebaseAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * GET /users/trainees
   * Returns all users with the STUDENT role.
   * Used by admin to populate the trainee selection dropdown.
   */
  @Get('trainees')
  @Roles('SUPERADMIN', 'INSTRUCTOR')
  async getTrainees() {
    const trainees = await this.prisma.user.findMany({
      where: { role: 'STUDENT' },
      select: { id: true, email: true, role: true, createdAt: true },
      orderBy: { email: 'asc' },
    });
    return { success: true, trainees };
  }

  @Get('admin-only')
  @Roles('SUPERADMIN')
  getAdminData(@CurrentUser() user: any) {
    return {
      message: 'This is protected data only for SUPERADMIN',
      user,
    };
  }

  @Get('instructor-dashboard')
  @Roles('INSTRUCTOR', 'SUPERADMIN')
  getInstructorData(@CurrentUser() user: any) {
    return {
      message: 'This is protected data for INSTRUCTOR and SUPERADMIN',
      user,
    };
  }

  @Get('student-portal')
  @Roles('STUDENT')
  getStudentData(@CurrentUser() user: any) {
    return {
      message: 'This is protected data for STUDENT',
      user,
    };
  }
}

