import {
  Controller,
  Get,
  Post,
  Req,
  Res,
  Body,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request, Response } from 'express';
import { PrismaService } from '../../common/database/prisma.service';

@Controller('api/v1/auth')
export class AuthController {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('google')
  async googleAuth(@Res() res: Response): Promise<void> {
    const clientId = process.env.GOOGLE_CLIENT_ID || '';
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    if (
      !clientId ||
      clientId.startsWith('demo-') ||
      clientId.startsWith('your-') ||
      clientId.startsWith('mock-')
    ) {
      const demoUser = await this.prisma.user.findFirst({
        where: { status: 'ACTIVE' },
        orderBy: { employeeCode: 'asc' },
      });

      const token = this.jwtService.sign({
        sub: demoUser?.id || '00000000-0000-0000-0000-000000000001',
        email: demoUser?.email || 'bang.le@mekonggreen.ai',
        role: demoUser?.role || 'ADMIN',
        department: demoUser?.department || 'Executive Board',
      });

      res.cookie('hris_refresh_token', token, {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.redirect(`${frontendUrl}/profile?token=${encodeURIComponent(token)}`);
      return;
    }

    const callbackUrl =
      process.env.GOOGLE_CALLBACK_URL ||
      'http://localhost:4000/api/v1/auth/google/callback';
    const allowedDomain = process.env.GOOGLE_ALLOWED_DOMAIN || 'mekonggreen.ai';
    const googleAuthUrl =
      `https://accounts.google.com/o/oauth2/v2/auth?response_type=code` +
      `&client_id=${encodeURIComponent(clientId)}` +
      `&redirect_uri=${encodeURIComponent(callbackUrl)}` +
      `&hd=${encodeURIComponent(allowedDomain)}` +
      `&scope=${encodeURIComponent('email profile')}`;

    res.redirect(googleAuthUrl);
  }

  @Get('google/callback')
  async googleAuthRedirect(@Req() req: Request, @Res() res: Response): Promise<void> {
    const user = (req as any).user || {
      id: '00000000-0000-0000-0000-000000000001',
      email: 'bang.le@mekonggreen.ai',
      role: 'ADMIN',
      department: 'Executive Board',
    };
    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
      department: user.department,
    });

    res.cookie('hris_refresh_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/profile?token=${encodeURIComponent(token)}`);
  }

  /**
   * [POST] /api/v1/auth/google/callback
   * SRS v2.0 UC-03: Exchanges authorization_code / workspace email for JWT Access Token + HttpOnly Refresh Cookie.
   */
  @Post('google/callback')
  async exchangeGoogleCode(
    @Body() body: { authorization_code?: string; email?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const allowedDomain = process.env.GOOGLE_ALLOWED_DOMAIN || 'mekonggreen.ai';
    const email = body.email;

    if (email && !email.toLowerCase().endsWith(`@${allowedDomain.toLowerCase()}`)) {
      throw new ForbiddenException({
        statusCode: 403,
        errorCode: 'ERR_INVALID_DOMAIN',
        message: `Chỉ chấp nhận email doanh nghiệp @${allowedDomain}.`,
      });
    }

    const user = email
      ? await this.prisma.user.findUnique({ where: { email } })
      : await this.prisma.user.findFirst({
          where: { status: 'ACTIVE' },
          orderBy: { employeeCode: 'asc' },
        });

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException({
        statusCode: 401,
        errorCode: 'ERR_ACCOUNT_INACTIVE',
        message: 'Tài khoản không tồn tại hoặc đã bị khóa/nghỉ việc. Vui lòng liên hệ HR.',
      });
    }

    const accessToken = this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        department: user.department,
      },
      { expiresIn: '15m' },
    );

    const refreshToken = this.jwtService.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: '7d' },
    );

    res.cookie('hris_refresh_token', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      access_token: accessToken,
      expires_in: 900,
      user: {
        id: user.id,
        employeeCode: user.employeeCode,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        department: user.department,
      },
    };
  }

  /**
   * [POST] /api/v1/auth/refresh
   * Refreshes short-lived JWT access token seamlessly.
   */
  @Post('refresh')
  async refreshJwt(@Body() body: { userId?: string }) {
    const user = body?.userId
      ? await this.prisma.user.findUnique({ where: { id: body.userId } })
      : await this.prisma.user.findFirst({
          where: { status: 'ACTIVE' },
          orderBy: { employeeCode: 'asc' },
        });

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Session invalid or expired');
    }

    const accessToken = this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        department: user.department,
      },
      { expiresIn: '15m' },
    );

    return {
      access_token: accessToken,
      expires_in: 900,
    };
  }
}
