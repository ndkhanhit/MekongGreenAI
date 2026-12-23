import {
  IsString,
  IsEnum,
  IsDateString,
  IsNumber,
  IsOptional,
  Min,
  Max,
  MinLength,
} from 'class-validator';

export enum LeaveRequestTypeEnum {
  ANNUAL_LEAVE = 'ANNUAL_LEAVE',
  SICK_LEAVE = 'SICK_LEAVE',
  UNPAID_LEAVE = 'UNPAID_LEAVE',
  MATERNITY_LEAVE = 'MATERNITY_LEAVE',
  OVERTIME = 'OVERTIME',
  WFH = 'WFH',
}

export enum ApprovalStatusEnum {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export class CreateLeaveRequestDto {
  @IsString()
  userId!: string;

  @IsOptional()
  @IsString()
  approverId?: string;

  @IsEnum(LeaveRequestTypeEnum)
  requestType!: LeaveRequestTypeEnum;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional()
  @IsNumber()
  @Min(0.5)
  @Max(180)
  totalDays?: number;

  @IsString()
  @MinLength(3)
  reason!: string;
}

export class CreateOvertimeRequestDto {
  @IsString()
  userId!: string;

  @IsOptional()
  @IsString()
  approverId?: string;

  @IsDateString()
  workDate!: string;

  @IsNumber()
  @Min(0.5)
  @Max(16)
  overtimeHours!: number;

  @IsString()
  @MinLength(3)
  reason!: string;
}

export class ApproveOrRejectRequestDto {
  @IsOptional()
  @IsString()
  approverId?: string;

  @IsEnum(ApprovalStatusEnum)
  status!: ApprovalStatusEnum.APPROVED | ApprovalStatusEnum.REJECTED;

  @IsOptional()
  @IsString()
  approverComment?: string;

  @IsOptional()
  @IsString()
  reject_reason?: string;
}
