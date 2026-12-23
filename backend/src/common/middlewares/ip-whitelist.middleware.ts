import { Injectable, NestMiddleware, ForbiddenException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { CompanyWifiGuard } from '../guards/company-wifi.guard';
import { extractRequestIp } from '../guards/roles.guard';

@Injectable()
export class IpWhitelistMiddleware implements NestMiddleware {
  constructor(private readonly companyWifiGuard: CompanyWifiGuard) {}

  async use(req: Request, _res: Response, next: NextFunction): Promise<void> {
    const clientIp = extractRequestIp(req);
    const matchedRouter =
      await this.companyWifiGuard.matchActiveCompanyRouter(clientIp);
    const isWifiAllowed = Boolean(matchedRouter);

    (req as any).clientIp = clientIp;
    (req as any).isOfficeWifiValid = isWifiAllowed;
    (req as any).verifiedRouter = matchedRouter;

    const hasGpsFallback =
      req.body &&
      typeof req.body.latitude === 'number' &&
      typeof req.body.longitude === 'number';

    if (!isWifiAllowed && !hasGpsFallback) {
      throw new ForbiddenException({
        statusCode: 403,
        errorCode: 'ERR_INVALID_WIFI',
        message: `Địa chỉ IP (${clientIp}) không thuộc danh sách Router WiFi công ty đang bật và không có tọa độ GPS hợp lệ.`,
        detectedIp: clientIp,
      });
    }

    next();
  }
}
