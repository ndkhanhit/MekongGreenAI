import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import * as QRCode from 'qrcode';
import { CryptoUtil } from '../../common/utils/crypto.util';

export interface GeneratedQrSession {
  qr_session_id: string;
  qr_token: string;
  qr_code_svg: string;
  issued_at: string;
  expires_at: string;
  ttl_seconds: number;
  office_name: string;
}

export interface VerifiedQrPayload {
  sessionId: string;
  issuedAt: number;
  expiresAt: number;
  officeName: string;
}

@Injectable()
export class QrCodeService {
  private readonly logger = new Logger(QrCodeService.name);
  private redisClient: Redis | null = null;
  private readonly memorySessions = new Map<string, VerifiedQrPayload>();
  private readonly qrTtlSeconds = Number(process.env.QR_TOKEN_TTL_SECONDS || 60);

  constructor() {
    try {
      this.redisClient = new Redis(process.env.REDIS_URL || 'redis://localhost:6395', {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
      });
      this.redisClient.on('error', () => {
        // Fallback seamlessly to in-memory session cache
      });
    } catch {
      this.redisClient = null;
    }
  }

  /**
   * Generates a dynamic HMAC-SHA256 signed QR token stored in Redis with TTL = 60s.
   * Prevents remote photo sharing / replay attacks (SRS UC-04.2).
   */
  async generateDynamicQr(
    officeName = 'MekongGreenAI HQ - Main Kiosk',
  ): Promise<GeneratedQrSession> {
    const ttlSeconds = Math.min(60, Math.max(30, this.qrTtlSeconds));
    const now = Date.now();
    const expiresAt = now + ttlSeconds * 1000;
    const sessionId = `qr_${now}_${CryptoUtil.generateSecureToken256().slice(0, 12)}`;

    const rawPayload = Buffer.from(
      JSON.stringify({
        sid: sessionId,
        iat: now,
        exp: expiresAt,
        office: officeName,
      }),
    ).toString('base64url');

    const signature = CryptoUtil.signHmacSha256(rawPayload);
    const qrToken = `${rawPayload}.${signature}`;

    const sessionData: VerifiedQrPayload = {
      sessionId,
      issuedAt: now,
      expiresAt,
      officeName,
    };

    const redisKey = `attendance:qr:${sessionId}`;
    let storedInRedis = false;
    if (this.redisClient) {
      try {
        await this.redisClient.set(
          redisKey,
          JSON.stringify(sessionData),
          'EX',
          ttlSeconds,
        );
        storedInRedis = true;
      } catch {
        storedInRedis = false;
      }
    }

    // Always mirror in local memory with strict expiration check as fallback
    this.memorySessions.set(sessionId, sessionData);
    this.cleanupExpiredMemorySessions();

    const qrCodeSvg = await QRCode.toString(qrToken, {
      type: 'svg',
      width: 280,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });

    this.logger.debug(
      `Generated dynamic QR session ${sessionId} (TTL=${ttlSeconds}s, redis=${storedInRedis})`,
    );

    return {
      qr_session_id: sessionId,
      qr_token: qrToken,
      qr_code_svg: qrCodeSvg,
      issued_at: new Date(now).toISOString(),
      expires_at: new Date(expiresAt).toISOString(),
      ttl_seconds: ttlSeconds,
      office_name: officeName,
    };
  }

  /**
   * Verifies HMAC-SHA256 signature and Redis TTL > 0 for an incoming qr_token.
   * Throws HTTP 400 ERR_QR_EXPIRED if expired, missing, or tampered.
   */
  async verifyQrToken(qrToken: string): Promise<VerifiedQrPayload> {
    if (!qrToken || typeof qrToken !== 'string' || !qrToken.includes('.')) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_QR_EXPIRED',
        message:
          'Mã QR chấm công không hợp lệ hoặc đã hết hạn. Vui lòng quét mã QR mới trên màn hình Kiosk.',
      });
    }

    const [rawPayload, signature] = qrToken.trim().split('.');
    if (!rawPayload || !signature || !CryptoUtil.verifyHmacSha256(rawPayload, signature)) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_QR_EXPIRED',
        message:
          'Chữ ký HMAC-SHA256 của mã QR không hợp lệ. Vui lòng quét trực tiếp từ màn hình Kiosk.',
      });
    }

    let decoded: { sid: string; iat: number; exp: number; office: string };
    try {
      decoded = JSON.parse(Buffer.from(rawPayload, 'base64url').toString('utf8'));
    } catch {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_QR_EXPIRED',
        message: 'Dữ liệu mã QR không đúng định dạng.',
      });
    }

    if (!decoded.sid || Date.now() > decoded.exp) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_QR_EXPIRED',
        message:
          'Mã QR đã quá hạn 60 giây (nghi vấn ảnh chụp từ xa). Vui lòng quét mã mới trên màn hình Kiosk.',
      });
    }

    const redisKey = `attendance:qr:${decoded.sid}`;
    let foundSession: VerifiedQrPayload | null = null;

    if (this.redisClient) {
      try {
        const cached = await this.redisClient.get(redisKey);
        if (cached) {
          foundSession = JSON.parse(cached) as VerifiedQrPayload;
        }
      } catch {
        // Fallback to memory cache below
      }
    }

    if (!foundSession) {
      const mem = this.memorySessions.get(decoded.sid);
      if (mem && Date.now() <= mem.expiresAt) {
        foundSession = mem;
      }
    }

    if (!foundSession || Date.now() > foundSession.expiresAt) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_QR_EXPIRED',
        message:
          'Phiên mã QR đã hết hiệu lực trên Redis (TTL = 0). Vui lòng quét mã QR mới trên Kiosk.',
      });
    }

    return foundSession;
  }

  private cleanupExpiredMemorySessions() {
    const now = Date.now();
    for (const [sid, session] of this.memorySessions.entries()) {
      if (session.expiresAt < now) {
        this.memorySessions.delete(sid);
      }
    }
  }
}
