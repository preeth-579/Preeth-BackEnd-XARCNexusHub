import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { firebaseAdmin } from '../firebase/firebase-admin';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService) { }

  private getRedirectPath(role: string): string {
    const paths = {
      SUPERADMIN: '/superadmin/dashboard',
      INSTRUCTOR: '/instructor/dashboard',
      STUDENT: '/student/dashboard',
      OPERATOR: '/operator/dashboard',
      GUEST: '/guest/dashboard',
    };
    return paths[role as keyof typeof paths] || '/guest/dashboard';
  }

  async syncUser(token: string, role?: string) {
    try {
      // Verify token
      const decodedToken = await firebaseAdmin.auth().verifyIdToken(token);
      const email = decodedToken.email;

      if (!email) {
        throw new UnauthorizedException({ success: false, message: 'Token does not contain an email' });
      }

      // Check if user already exists in Postgres
      let user = await this.prisma.user.findUnique({
        where: { email },
      });

      if (user) {
        // Update firebaseUid if it was missing
        if (user.firebaseUid !== decodedToken.uid) {
          user = await this.prisma.user.update({
            where: { id: user.id },
            data: { firebaseUid: decodedToken.uid },
          });
        }
      } else {
        // Create new user in Postgres
        user = await this.prisma.user.create({
          data: {
            email,
            firebaseUid: decodedToken.uid,
            role: role || 'STUDENT', // Default to STUDENT if none provided
          },
        });
      }

      return {
        success: true,
        message: 'Login successful',
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        redirectPath: this.getRedirectPath(user.role),
      };
    } catch (error) {
      throw new UnauthorizedException({ success: false, message: 'Invalid or expired Firebase token' });
    }
  }

  async logout(userId: string, firebaseUid: string) {
    try {
      // Record the final lastSeenAt before the session ends
      await this.prisma.user.update({
        where: { id: userId },
        data: { lastSeenAt: new Date() },
      });

      // Revoke all Firebase refresh tokens for this user.
      // This invalidates ALL active sessions across ALL devices.
      // The frontend must still call Firebase signOut() to clear local state.
      if (firebaseUid) {
        await firebaseAdmin.auth().revokeRefreshTokens(firebaseUid);
      }

      return { success: true, message: 'Logged out successfully' };
    } catch (error) {
      // Do not expose internal errors — logout should always feel successful
      return { success: true, message: 'Logged out successfully' };
    }
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, createdAt: true, lastSeenAt: true },
    });

    if (!user) {
      throw new UnauthorizedException({ success: false, message: 'User not found' });
    }

    return {
      success: true,
      user,
    };
  }
}
