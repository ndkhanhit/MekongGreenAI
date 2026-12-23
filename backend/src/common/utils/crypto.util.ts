import * as crypto from 'crypto';

const DEFAULT_AES_SECRET =
  process.env.AES_ENCRYPTION_KEY ||
  'mega-hris-aes-256-gcm-enterprise-secret-key-2026';

const DEFAULT_QR_HMAC_SECRET =
  process.env.QR_HMAC_SECRET ||
  process.env.JWT_SECRET ||
  'mega-hris-qr-hmac-sha256-secret-2026';

export class CryptoUtil {
  private static getAesKey(): Buffer {
    return crypto.createHash('sha256').update(DEFAULT_AES_SECRET).digest();
  }

  /**
   * Encrypts sensitive financial fields (base_salary, gross_salary, net_salary)
   * using AES-256-GCM (authenticated encryption).
   */
  public static encryptAes256(plainText: string | number): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.getAesKey(), iv);
    const encrypted = Buffer.concat([
      cipher.update(String(plainText), 'utf8'),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return `aes256gcm:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  /**
   * Decrypts an AES-256-GCM encrypted payload.
   */
  public static decryptAes256(cipherText?: string | null): string | null {
    if (!cipherText || !cipherText.startsWith('aes256gcm:')) {
      return cipherText ?? null;
    }
    try {
      const [, ivHex, tagHex, dataHex] = cipherText.split(':');
      const decipher = crypto.createDecipheriv(
        'aes-256-gcm',
        this.getAesKey(),
        Buffer.from(ivHex, 'hex'),
      );
      decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(dataHex, 'hex')),
        decipher.final(),
      ]);
      return decrypted.toString('utf8');
    } catch {
      return null;
    }
  }

  /**
   * Generates an HMAC-SHA256 signature for dynamic QR tokens and software-verified WebAuthn payloads.
   */
  public static signHmacSha256(
    payload: string,
    secret = DEFAULT_QR_HMAC_SECRET,
  ): string {
    return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  }

  public static verifyHmacSha256(
    payload: string,
    signature: string,
    secret = DEFAULT_QR_HMAC_SECRET,
  ): boolean {
    const expected = this.signHmacSha256(payload, secret);
    const a = Buffer.from(expected);
    const b = Buffer.from(signature || '');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  /**
   * Generates a 256-bit cryptographically secure random hex/base64url token.
   */
  public static generateSecureToken256(): string {
    return crypto.randomBytes(32).toString('hex');
  }
}
