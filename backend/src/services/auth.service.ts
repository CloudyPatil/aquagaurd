import { PrismaClient, User } from '@prisma/client';
import { generateOTP, getOTPExpiry, isOTPExpired } from '../utils/otp';
import { generateToken } from '../utils/jwt';
import { EmailService } from './email.service';
import { isValidEmail, isValidPhone } from '../utils/validators';

const prisma = new PrismaClient();

export class AuthService {
  static async sendOTP(identifier: string, type: 'email' | 'phone'): Promise<{ success: boolean; message: string }> {
    try {
      if (type === 'email' && !isValidEmail(identifier)) {
        throw new Error('Invalid email format');
      }
      if (type === 'phone' && !isValidPhone(identifier)) {
        throw new Error('Invalid phone number format');
      }

      const otp = generateOTP();
      const expiresAt = getOTPExpiry();

      await prisma.oTP.deleteMany({
        where: { identifier }
      });

      await prisma.oTP.create({
        data: {
          identifier,
          code: otp,
          expiresAt,
          verified: false
        }
      });

      if (type === 'email') {
        await EmailService.sendOTP(identifier, otp);
      } else {
        console.log(`📱 SMS OTP for ${identifier}: ${otp}`);
      }

      return {
        success: true,
        message: `OTP sent to ${type === 'email' ? 'your email' : 'your phone'}`
      };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to send OTP');
    }
  }

  static async verifyOTP(identifier: string, code: string, name?: string): Promise<{
    user: User;
    token: string;
    isNewUser: boolean;
  }> {
    try {
      const otpRecord = await prisma.oTP.findFirst({
        where: {
          identifier,
          code,
          verified: false
        },
        orderBy: { createdAt: 'desc' }
      });

      if (!otpRecord) {
        throw new Error('Invalid OTP');
      }

      if (isOTPExpired(otpRecord.expiresAt)) {
        throw new Error('OTP expired');
      }

      await prisma.oTP.update({
        where: { id: otpRecord.id },
        data: { verified: true }
      });

      const isEmail = isValidEmail(identifier);
      let user = await prisma.user.findFirst({
        where: isEmail ? { email: identifier } : { phone: identifier }
      });

      let isNewUser = false;

      if (!user) {
        isNewUser = true;
        user = await prisma.user.create({
          data: {
            email: isEmail ? identifier : undefined,
            phone: isEmail ? undefined : identifier,
            name: name || 'AquaGuard User',
            role: 'CITIZEN',
            points: 0,
            trustScore: 100.0
          }
        });

        if (isEmail) {
          await EmailService.sendWelcomeEmail(identifier, user.name);
        }
      }

      const token = generateToken({
        userId: user.id,
        email: user.email || undefined,
        phone: user.phone || undefined,
        role: user.role
      });

      return { user, token, isNewUser };
    } catch (error: any) {
      throw new Error(error.message || 'OTP verification failed');
    }
  }

  static async getProfile(userId: string): Promise<User | null> {
    return await prisma.user.findUnique({
      where: { id: userId },
      include: {
        leaksReported: {
          take: 5,
          orderBy: { createdAt: 'desc' }
        }
      }
    });
  }

  static async updateProfile(userId: string, data: { name?: string }): Promise<User> {
    return await prisma.user.update({
      where: { id: userId },
      data
    });
  }
}