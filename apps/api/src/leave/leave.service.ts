import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/decorators/current-user.decorator';
import { requireTenantId } from '../common/tenant-context';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';

type LeaveDecision = 'approved' | 'denied';

@Injectable()
export class LeaveService {
  constructor(private readonly prisma: PrismaService) {}

  private isRole(auth: AuthUser, roles: string[]) {
    return roles.includes(auth.role);
  }

  private async resolveEmployeeId(auth: AuthUser, tenantId: string): Promise<string> {
    const employee = await this.prisma.employee.findFirst({
      where: { tenantId, userId: auth.userId },
      select: { id: true },
    });
    if (!employee) throw new NotFoundException('Employee profile not linked');
    return employee.id;
  }

  async create(auth: AuthUser, dto: CreateLeaveRequestDto) {
    const tenantId = requireTenantId(auth);
    const employeeId = await this.resolveEmployeeId(auth, tenantId);
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new ForbiddenException('Invalid dates');
    }
    if (endDate < startDate) {
      throw new ForbiddenException('endDate must be >= startDate');
    }
    return this.prisma.leaveRequest.create({
      data: {
        tenantId,
        employeeId,
        type: dto.type,
        startDate,
        endDate,
        status: 'pending',
        reason: dto.reason,
      },
      select: {
        id: true,
        type: true,
        startDate: true,
        endDate: true,
        status: true,
        submittedAt: true,
        reason: true,
        decidedAt: true,
        decisionReason: true,
      },
    });
  }

  async myRequests(auth: AuthUser) {
    const tenantId = requireTenantId(auth);
    const employeeId = await this.resolveEmployeeId(auth, tenantId);
    return this.prisma.leaveRequest.findMany({
      where: { tenantId, employeeId },
      orderBy: { submittedAt: 'desc' },
      select: {
        id: true,
        type: true,
        startDate: true,
        endDate: true,
        status: true,
        submittedAt: true,
        reason: true,
        decidedAt: true,
        decisionReason: true,
        approverEmployeeId: true,
      },
    });
  }

  async pendingForMyTeam(auth: AuthUser) {
    const tenantId = requireTenantId(auth);

    // HR / tenant admins can see all pending in-tenant.
    if (this.isRole(auth, ['HR', 'TENANT_ADMIN'])) {
      return this.prisma.leaveRequest.findMany({
        where: { tenantId, status: 'pending' },
        orderBy: { submittedAt: 'asc' },
        select: {
          id: true,
          type: true,
          startDate: true,
          endDate: true,
          status: true,
          submittedAt: true,
          reason: true,
          employee: { select: { id: true, firstName: true, lastName: true, employeeNumber: true } },
        },
      });
    }

    // Managers can see pending requests for their direct reports.
    const managerEmployeeId = await this.resolveEmployeeId(auth, tenantId);
    return this.prisma.leaveRequest.findMany({
      where: {
        tenantId,
        status: 'pending',
        employee: { managerId: managerEmployeeId },
      },
      orderBy: { submittedAt: 'asc' },
      select: {
        id: true,
        type: true,
        startDate: true,
        endDate: true,
        status: true,
        submittedAt: true,
        reason: true,
        employee: { select: { id: true, firstName: true, lastName: true, employeeNumber: true } },
      },
    });
  }

  async decide(
    auth: AuthUser,
    id: string,
    decision: LeaveDecision,
    decisionReason?: string,
  ) {
    const tenantId = requireTenantId(auth);
    const approverEmployeeId = await this.resolveEmployeeId(auth, tenantId);

    const req = await this.prisma.leaveRequest.findFirst({
      where: { tenantId, id },
      select: {
        id: true,
        status: true,
        employee: { select: { id: true, managerId: true } },
      },
    });
    if (!req) throw new NotFoundException('Leave request not found');
    if (req.status !== 'pending') {
      throw new ForbiddenException('Only pending requests can be decided');
    }

    const isApproverRole = this.isRole(auth, ['HR', 'TENANT_ADMIN', 'MANAGER']);
    if (!isApproverRole) throw new ForbiddenException('Not permitted to approve/deny leave');

    const isDirectManager = req.employee.managerId === approverEmployeeId;
    const isPrivileged = this.isRole(auth, ['HR', 'TENANT_ADMIN']);
    if (!isDirectManager && !isPrivileged) {
      throw new ForbiddenException('Not your report');
    }

    return this.prisma.leaveRequest.update({
      where: { id: req.id },
      data: {
        status: decision,
        decidedAt: new Date(),
        decisionReason: decisionReason || null,
        approverEmployeeId,
      },
      select: {
        id: true,
        status: true,
        decidedAt: true,
        decisionReason: true,
        approverEmployeeId: true,
      },
    });
  }
}

