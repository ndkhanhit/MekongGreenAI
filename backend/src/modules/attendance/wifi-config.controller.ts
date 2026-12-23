import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import * as os from 'os';
import { Request } from 'express';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditLogService } from '../../common/audit/audit-log.service';
import { CompanyWifiGuard } from '../../common/guards/company-wifi.guard';
import {
  Roles,
  RolesGuard,
  extractRequestIp,
} from '../../common/guards/roles.guard';

export class UpsertWifiConfigDto {
  id?: string;
  routerName?: string;
  router_name?: string;
  publicIp?: string;
  public_ip?: string;
  officeLocation?: string;
  office_location?: string;
  isActive?: boolean;
  is_active?: boolean;
}

function isValidIpOrCidr(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed === '::1') return true;
  // IPv4 with optional /0-32 CIDR
  const ipv4Cidr =
    /^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\/([0-9]|[1-2]\d|3[0-2]))?$/;
  if (ipv4Cidr.test(trimmed)) return true;
  // Basic IPv6 check (contains colons and hex chars, optional CIDR)
  const ipv6Cidr = /^[0-9a-fA-F:]+(\/([0-9]|[1-9]\d|1[0-1]\d|12[0-8]))?$/;
  return trimmed.includes(':') && ipv6Cidr.test(trimmed);
}

function getLocalLanIpv4Addresses(): string[] {
  const interfaces = os.networkInterfaces();
  const ips: string[] = [];
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal && info.address) {
        ips.push(info.address);
      }
    }
  }
  return Array.from(new Set(ips));
}

@Controller('api/v1/admin/wifi-config')
@UseGuards(RolesGuard)
export class WifiConfigController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
    private readonly companyWifiGuard: CompanyWifiGuard,
  ) {}

  /**
   * [GET] /api/v1/admin/wifi-config
   * Returns all configured corporate WiFi routers along with the caller's detected IP and matched router.
   */
  @Get()
  async listWifiConfigs(@Req() req: Request) {
    const detectedIp = extractRequestIp(req);
    const localLanIps = getLocalLanIpv4Addresses();
    const routers = await this.prisma.wifiConfig.findMany({
      orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
      include: {
        updatedByAdmin: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    const matchedRouter =
      await this.companyWifiGuard.matchActiveCompanyRouter(detectedIp);

    return {
      detectedIp,
      localLanIps,
      isConnectedToCompanyWifi: Boolean(matchedRouter),
      matchedRouterId: matchedRouter?.id || null,
      matchedRouter: matchedRouter
        ? {
            id: matchedRouter.id,
            routerName: matchedRouter.routerName,
            publicIp: matchedRouter.publicIp,
            officeLocation: matchedRouter.officeLocation,
          }
        : null,
      total: routers.length,
      activeCount: routers.filter((r) => r.isActive).length,
      data: routers,
    };
  }

  /**
   * [POST] /api/v1/admin/wifi-config
   * Admin/HR adds a new corporate WiFi Router Public IP / CIDR.
   */
  @Post()
  @Roles('ADMIN', 'HR')
  async createWifiConfig(@Req() req: Request, @Body() body: UpsertWifiConfigDto) {
    const routerName = (body.routerName || body.router_name || '').trim();
    const publicIp = (body.publicIp || body.public_ip || '').trim();
    const officeLocation = (
      body.officeLocation ||
      body.office_location ||
      'MekongGreenAI HQ'
    ).trim();
    const isActive = body.isActive ?? body.is_active ?? true;
    const actor = (req as any).actor;
    const clientIp = extractRequestIp(req);

    if (!routerName || !publicIp) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_VALIDATION_FAILED',
        message: 'Vui lòng nhập đầy đủ Tên Router và địa chỉ Public IP / CIDR.',
      });
    }

    if (!isValidIpOrCidr(publicIp)) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_INVALID_IP_FORMAT',
        message: `Địa chỉ IP/CIDR "${publicIp}" không đúng định dạng (VD: 118.69.120.55 hoặc 192.168.1.0/24).`,
      });
    }

    const existing = await this.prisma.wifiConfig.findUnique({
      where: { publicIp },
    });
    if (existing) {
      throw new ConflictException({
        statusCode: 409,
        errorCode: 'ERR_WIFI_IP_EXISTS',
        message: `Địa chỉ IP ${publicIp} đã tồn tại trong danh sách cấu hình WiFi.`,
      });
    }

    const created = await this.prisma.wifiConfig.create({
      data: {
        routerName,
        publicIp,
        officeLocation,
        isActive,
        updatedBy: actor?.id || null,
      },
    });

    await this.auditLog.record({
      actorId: actor?.id,
      action: 'WIFI_CONFIG_CREATED',
      resourceType: 'wifi_configs',
      resourceId: created.id,
      details: { routerName, publicIp, officeLocation, isActive },
      ipAddress: clientIp,
    });

    return created;
  }

  /**
   * [PUT] /api/v1/admin/wifi-config
   * Upserts a WiFi Router IP config (supports SRS PUT /api/v1/admin/wifi-config).
   */
  @Put()
  @Roles('ADMIN', 'HR')
  async upsertWifiConfig(@Req() req: Request, @Body() body: UpsertWifiConfigDto) {
    const routerName = (body.routerName || body.router_name || '').trim();
    const publicIp = (body.publicIp || body.public_ip || '').trim();
    const officeLocation = (
      body.officeLocation ||
      body.office_location ||
      'MekongGreenAI HQ'
    ).trim();
    const isActive = body.isActive ?? body.is_active ?? true;
    const actor = (req as any).actor;
    const clientIp = extractRequestIp(req);

    if (!publicIp || !isValidIpOrCidr(publicIp)) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_VALIDATION_FAILED',
        message: 'Địa chỉ public_ip không hợp lệ (VD: 118.69.120.55 hoặc 192.168.1.0/24).',
      });
    }

    const upserted = await this.prisma.wifiConfig.upsert({
      where: { publicIp },
      update: {
        routerName: routerName || undefined,
        officeLocation,
        isActive,
        updatedBy: actor?.id || null,
      },
      create: {
        routerName: routerName || `Office Router (${publicIp})`,
        publicIp,
        officeLocation,
        isActive,
        updatedBy: actor?.id || null,
      },
    });

    await this.auditLog.record({
      actorId: actor?.id,
      action: 'WIFI_CONFIG_UPSERTED',
      resourceType: 'wifi_configs',
      resourceId: upserted.id,
      details: { routerName: upserted.routerName, publicIp, isActive },
      ipAddress: clientIp,
    });

    return upserted;
  }

  /**
   * [PUT] /api/v1/admin/wifi-config/:id
   * Updates an existing WiFi router entry by ID.
   */
  @Put(':id')
  @Roles('ADMIN', 'HR')
  async updateWifiConfigById(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: UpsertWifiConfigDto,
  ) {
    const existing = await this.prisma.wifiConfig.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy cấu hình WiFi #${id}`);
    }

    const actor = (req as any).actor;
    const clientIp = extractRequestIp(req);

    const rawRouterName = body.routerName ?? body.router_name;
    const rawPublicIp = body.publicIp ?? body.public_ip;
    const rawOfficeLocation = body.officeLocation ?? body.office_location;

    const nextRouterName =
      rawRouterName !== undefined ? rawRouterName.trim() : existing.routerName;
    const nextPublicIp =
      rawPublicIp !== undefined ? rawPublicIp.trim() : existing.publicIp;
    const nextOfficeLocation =
      rawOfficeLocation !== undefined
        ? rawOfficeLocation.trim()
        : existing.officeLocation;
    const nextIsActive = body.isActive ?? body.is_active ?? existing.isActive;

    if (!nextRouterName || !nextPublicIp) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_VALIDATION_FAILED',
        message: 'Tên Router và địa chỉ IP/CIDR không được để trống.',
      });
    }

    if (!isValidIpOrCidr(nextPublicIp)) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_INVALID_IP_FORMAT',
        message: `Địa chỉ IP/CIDR "${nextPublicIp}" không đúng định dạng (VD: 118.69.120.55 hoặc 192.168.1.0/24).`,
      });
    }

    if (nextPublicIp !== existing.publicIp) {
      const duplicate = await this.prisma.wifiConfig.findUnique({
        where: { publicIp: nextPublicIp },
      });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException({
          statusCode: 409,
          errorCode: 'ERR_WIFI_IP_EXISTS',
          message: `Địa chỉ IP ${nextPublicIp} đã được cấu hình cho Router "${duplicate.routerName}".`,
        });
      }
    }

    const updated = await this.prisma.wifiConfig.update({
      where: { id },
      data: {
        routerName: nextRouterName,
        publicIp: nextPublicIp,
        officeLocation: nextOfficeLocation || 'MekongGreenAI HQ',
        isActive: nextIsActive,
        updatedBy: actor?.id || existing.updatedBy,
      },
    });

    await this.auditLog.record({
      actorId: actor?.id,
      action: 'WIFI_CONFIG_UPDATED',
      resourceType: 'wifi_configs',
      resourceId: id,
      details: {
        previousRouterName: existing.routerName,
        previousPublicIp: existing.publicIp,
        routerName: updated.routerName,
        publicIp: updated.publicIp,
        officeLocation: updated.officeLocation,
        isActive: updated.isActive,
      },
      ipAddress: clientIp,
    });

    return updated;
  }

  /**
   * [DELETE] /api/v1/admin/wifi-config/:id
   * Removes a WiFi router IP from the whitelist.
   */
  @Delete(':id')
  @Roles('ADMIN')
  async deleteWifiConfig(@Req() req: Request, @Param('id') id: string) {
    const existing = await this.prisma.wifiConfig.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy cấu hình WiFi #${id}`);
    }

    const actor = (req as any).actor;
    const clientIp = extractRequestIp(req);

    await this.prisma.wifiConfig.delete({ where: { id } });

    await this.auditLog.record({
      actorId: actor?.id,
      action: 'WIFI_CONFIG_DELETED',
      resourceType: 'wifi_configs',
      resourceId: id,
      details: { publicIp: existing.publicIp, routerName: existing.routerName },
      ipAddress: clientIp,
    });

    return { deleted: true, id };
  }
}
