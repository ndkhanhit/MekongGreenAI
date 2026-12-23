import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Request } from 'express';
import { HrService } from './hr.service';
import {
  CreateEmployeeDto,
  UpdateEmployeeDto,
  EmployeeFilterQueryDto,
} from './dto/user-contract.dto';
import {
  extractRequestIp,
  extractUserIdFromRequest,
} from '../../common/guards/roles.guard';

@Controller('api/v1/hr/employees')
export class HrController {
  constructor(private readonly hrService: HrService) {}

  @Get()
  async getAllEmployees(@Query() query: EmployeeFilterQueryDto) {
    return this.hrService.findAllEmployees(query);
  }

  @Get(':id')
  async getEmployeeById(@Param('id') id: string) {
    return this.hrService.findEmployeeById(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createEmployee(@Req() req: Request, @Body() dto: CreateEmployeeDto) {
    const actorId = extractUserIdFromRequest(req) || undefined;
    const ip = extractRequestIp(req);
    return this.hrService.createEmployee(dto, actorId, ip);
  }

  @Put(':id')
  async updateEmployee(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeDto,
  ) {
    const actorId = extractUserIdFromRequest(req) || undefined;
    const ip = extractRequestIp(req);
    return this.hrService.updateEmployee(id, dto, actorId, ip);
  }
}
