import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditLogService } from '../../common/audit/audit-log.service';
import { CryptoUtil } from '../../common/utils/crypto.util';
import {
  CreateEmployeeDto,
  UpdateEmployeeDto,
  EmployeeFilterQueryDto,
  UserRoleEnum,
  ContractTypeEnum,
  ContractStatusEnum,
} from './dto/user-contract.dto';

@Injectable()
export class HrService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  public resolveDepartment(
    explicitDepartment?: string,
    jobTitle?: string,
    role?: UserRoleEnum,
  ): { code: string; name: string } {
    if (explicitDepartment && explicitDepartment.trim().length > 0) {
      const normalized = explicitDepartment.trim();
      const code = normalized
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '_')
        .slice(0, 16);
      return { code: code || 'GENERAL', name: normalized };
    }

    const titleLower = (jobTitle || '').toLowerCase();
    if (
      titleLower.includes('engineer') ||
      titleLower.includes('developer') ||
      titleLower.includes('devops') ||
      titleLower.includes('qa') ||
      titleLower.includes('architect')
    ) {
      return { code: 'ENG', name: 'Engineering' };
    }
    if (
      titleLower.includes('product') ||
      titleLower.includes('designer') ||
      titleLower.includes('ux')
    ) {
      return { code: 'PROD', name: 'Product & Design' };
    }
    if (
      role === UserRoleEnum.HR ||
      titleLower.includes('hr') ||
      titleLower.includes('recruiter')
    ) {
      return { code: 'HR_ADMIN', name: 'Human Resources' };
    }
    if (
      role === UserRoleEnum.ADMIN ||
      titleLower.includes('director') ||
      titleLower.includes('ceo')
    ) {
      return { code: 'EXEC', name: 'Executive Board' };
    }
    if (
      role === UserRoleEnum.MANAGER ||
      titleLower.includes('manager') ||
      titleLower.includes('pm')
    ) {
      return { code: 'PMO', name: 'Project Management Office' };
    }

    return { code: 'OPS', name: 'Operations' };
  }

  private generateEmployeeCode(): string {
    const year = new Date().getFullYear();
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `EMP-${year}-${randomNum}`;
  }

  private generateContractNumber(): string {
    const year = new Date().getFullYear();
    const randomNum = Math.floor(10000 + Math.random() * 90000);
    return `HDLD-${year}-${randomNum}`;
  }

  async findAllEmployees(query: EmployeeFilterQueryDto) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const where: Record<string, any> = {};

    if (query.department) {
      where.department = { contains: query.department, mode: 'insensitive' };
    }
    if (query.role) {
      where.role = query.role;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.search) {
      where.OR = [
        { fullName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { employeeCode: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          contracts: {
            orderBy: { startDate: 'desc' },
          },
          userDevices: {
            where: { status: 'ACTIVE' },
            select: { id: true, deviceName: true, status: true, registeredAt: true },
          },
          manager: {
            select: {
              id: true,
              fullName: true,
              email: true,
              jobTitle: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findEmployeeById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        contracts: {
          orderBy: { startDate: 'desc' },
        },
        devices: true,
        userDevices: {
          orderBy: { registeredAt: 'desc' },
        },
        manager: {
          select: { id: true, fullName: true, email: true, jobTitle: true },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }

    return user;
  }

  async createEmployee(dto: CreateEmployeeDto, actorId?: string, ipAddress?: string) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException({
        statusCode: 409,
        errorCode: 'ERR_EMAIL_EXISTS',
        message: `Employee with email ${dto.email} already exists`,
      });
    }

    if (dto.contract?.startDate && dto.contract?.endDate) {
      if (new Date(dto.contract.endDate) <= new Date(dto.contract.startDate)) {
        throw new BadRequestException({
          statusCode: 400,
          errorCode: 'ERR_VALIDATION_FAILED',
          message: 'Ngày kết thúc hợp đồng (end_date) phải lớn hơn ngày bắt đầu (start_date).',
        });
      }
    }

    const resolvedDept = this.resolveDepartment(dto.department, dto.jobTitle, dto.role);
    const employeeCode = dto.employeeCode || this.generateEmployeeCode();

    const created = await this.prisma.$transaction(async (tx) => {
      const departmentRecord = await tx.department.upsert({
        where: { code: resolvedDept.code },
        update: { name: resolvedDept.name },
        create: {
          code: resolvedDept.code,
          name: resolvedDept.name,
          description: `Auto-managed department for ${resolvedDept.name}`,
        },
      });

      const createdUser = await tx.user.create({
        data: {
          employeeCode,
          email: dto.email,
          fullName: dto.fullName,
          phone: dto.phone,
          dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
          nationalId: dto.nationalId,
          role: dto.role || UserRoleEnum.EMPLOYEE,
          department: departmentRecord.name,
          departmentId: departmentRecord.id,
          jobTitle: dto.jobTitle || 'Staff',
          managerId: dto.managerId || null,
          dependentsCount: dto.dependentsCount ?? 0,
          annualLeaveQuota: dto.annualLeaveQuota ?? 12.0,
        },
      });

      if (dto.contract) {
        await tx.contract.create({
          data: {
            contractNumber: dto.contract.contractNumber || this.generateContractNumber(),
            userId: createdUser.id,
            contractType: dto.contract.contractType || ContractTypeEnum.FIXED_TERM_1Y,
            baseSalary: dto.contract.baseSalary,
            encryptedBaseSalary: CryptoUtil.encryptAes256(dto.contract.baseSalary),
            allowances: dto.contract.allowances ?? 0,
            insuranceSalaryBase: dto.contract.insuranceSalaryBase ?? dto.contract.baseSalary,
            probationRate: dto.contract.probationRate ?? 100,
            startDate: new Date(dto.contract.startDate),
            endDate: dto.contract.endDate ? new Date(dto.contract.endDate) : null,
            signedDate: dto.contract.signedDate ? new Date(dto.contract.signedDate) : new Date(),
            status: dto.contract.status || ContractStatusEnum.ACTIVE,
            notes: dto.contract.notes,
          },
        });
      }

      return tx.user.findUnique({
        where: { id: createdUser.id },
        include: { contracts: true, departmentRel: true },
      });
    });

    await this.auditLog.record({
      actorId: actorId || null,
      action: 'EMPLOYEE_CONTRACT_CREATED',
      resourceType: 'users',
      resourceId: created?.id,
      details: { email: dto.email, department: resolvedDept.name },
      ipAddress,
    });

    return created;
  }

  async updateEmployee(
    id: string,
    dto: UpdateEmployeeDto,
    actorId?: string,
    ipAddress?: string,
  ) {
    const existing = await this.prisma.user.findUnique({
      where: { id },
      include: { contracts: true },
    });

    if (!existing) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }

    if (dto.contract?.startDate && dto.contract?.endDate) {
      if (new Date(dto.contract.endDate) <= new Date(dto.contract.startDate)) {
        throw new BadRequestException({
          statusCode: 400,
          errorCode: 'ERR_VALIDATION_FAILED',
          message: 'Ngày kết thúc hợp đồng (end_date) phải lớn hơn ngày bắt đầu (start_date).',
        });
      }
    }

    const resolvedDept =
      dto.department || dto.jobTitle || dto.role
        ? this.resolveDepartment(
            dto.department ?? existing.department,
            dto.jobTitle ?? (existing.jobTitle || undefined),
            (dto.role as UserRoleEnum) ?? (existing.role as unknown as UserRoleEnum),
          )
        : null;

    const updated = await this.prisma.$transaction(async (tx) => {
      let departmentId = existing.departmentId;
      let departmentName = existing.department;

      if (resolvedDept) {
        const dept = await tx.department.upsert({
          where: { code: resolvedDept.code },
          update: { name: resolvedDept.name },
          create: { code: resolvedDept.code, name: resolvedDept.name },
        });
        departmentId = dept.id;
        departmentName = dept.name;
      }

      await tx.user.update({
        where: { id },
        data: {
          email: dto.email,
          fullName: dto.fullName,
          phone: dto.phone,
          dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
          nationalId: dto.nationalId,
          role: dto.role,
          department: departmentName,
          departmentId,
          jobTitle: dto.jobTitle,
          managerId: dto.managerId,
          dependentsCount: dto.dependentsCount,
          annualLeaveQuota: dto.annualLeaveQuota,
          status: dto.status,
        },
      });

      if (dto.contract) {
        if (dto.contract.id) {
          await tx.contract.update({
            where: { id: dto.contract.id },
            data: {
              contractType: dto.contract.contractType,
              baseSalary: dto.contract.baseSalary,
              encryptedBaseSalary:
                dto.contract.baseSalary !== undefined
                  ? CryptoUtil.encryptAes256(dto.contract.baseSalary)
                  : undefined,
              allowances: dto.contract.allowances,
              probationRate: dto.contract.probationRate,
              startDate: dto.contract.startDate ? new Date(dto.contract.startDate) : undefined,
              endDate: dto.contract.endDate ? new Date(dto.contract.endDate) : undefined,
              status: dto.contract.status,
              notes: dto.contract.notes,
            },
          });
        } else if (dto.contract.baseSalary !== undefined && dto.contract.startDate) {
          await tx.contract.updateMany({
            where: { userId: id, status: ContractStatusEnum.ACTIVE },
            data: { status: ContractStatusEnum.EXPIRED },
          });

          await tx.contract.create({
            data: {
              contractNumber: this.generateContractNumber(),
              userId: id,
              contractType: dto.contract.contractType || ContractTypeEnum.FIXED_TERM_1Y,
              baseSalary: dto.contract.baseSalary,
              encryptedBaseSalary: CryptoUtil.encryptAes256(dto.contract.baseSalary),
              allowances: dto.contract.allowances ?? 0,
              probationRate: dto.contract.probationRate ?? 100,
              startDate: new Date(dto.contract.startDate),
              endDate: dto.contract.endDate ? new Date(dto.contract.endDate) : null,
              status: dto.contract.status || ContractStatusEnum.ACTIVE,
              notes: dto.contract.notes,
            },
          });
        }
      }

      return tx.user.findUnique({
        where: { id },
        include: { contracts: { orderBy: { startDate: 'desc' } } },
      });
    });

    await this.auditLog.record({
      actorId: actorId || null,
      action: 'EMPLOYEE_CONTRACT_UPDATED',
      resourceType: 'users',
      resourceId: id,
      details: { updatedFields: Object.keys(dto) },
      ipAddress,
    });

    return updated;
  }
}
