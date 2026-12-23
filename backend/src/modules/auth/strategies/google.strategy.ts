import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback, Profile } from 'passport-google-oauth20';
import { PrismaService } from '../../../common/database/prisma.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(private readonly prisma: PrismaService) {
    super({
      clientID: process.env.GOOGLE_CLIENT_ID || 'mock-google-client-id',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'mock-google-client-secret',
      callbackURL:
        process.env.GOOGLE_CALLBACK_URL ||
        'http://localhost:4000/api/v1/auth/google/callback',
      scope: ['email', 'profile'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): Promise<void> {
    try {
      const { id: googleId, name, emails, photos } = profile;
      const email = emails?.[0]?.value;

      if (!email) {
        return done(
          new UnauthorizedException('Google account does not provide a valid email address'),
          false,
        );
      }

      const allowedDomain = process.env.GOOGLE_ALLOWED_DOMAIN;
      if (
        allowedDomain &&
        process.env.NODE_ENV === 'production' &&
        !email.toLowerCase().endsWith(`@${allowedDomain.toLowerCase()}`)
      ) {
        return done(
          new UnauthorizedException(
            `Only Google Workspace accounts under @${allowedDomain} are permitted`,
          ),
          false,
        );
      }

      const fullName =
        [name?.givenName, name?.familyName].filter(Boolean).join(' ') ||
        profile.displayName ||
        email.split('@')[0];
      const avatarUrl = photos?.[0]?.value;

      let user = await this.prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        user = await this.prisma.user.create({
          data: {
            employeeCode: `EMP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
            email,
            fullName,
            googleId,
            avatarUrl,
            department: 'Engineering',
            jobTitle: 'Member',
          },
        });
      } else if (user.googleId !== googleId || (avatarUrl && user.avatarUrl !== avatarUrl)) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: {
            googleId,
            avatarUrl: avatarUrl || user.avatarUrl,
          },
        });
      }

      done(null, {
        id: user.id,
        employeeCode: user.employeeCode,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        department: user.department,
        avatarUrl: user.avatarUrl,
        accessToken,
      });
    } catch (error) {
      done(error as Error, false);
    }
  }
}
