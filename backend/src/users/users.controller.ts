import { Controller, Get, UseGuards } from '@nestjs/common';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('users')
@UseGuards(FirebaseAuthGuard, RolesGuard)
export class UsersController {
  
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
