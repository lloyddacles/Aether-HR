import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AttendanceSource } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/decorators/current-user.decorator';
import { requireTenantId } from '../common/tenant-context';
import { ClockDto } from './dto/clock.dto';

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  private async resolveEmployee(auth: AuthUser, tenantId: string) {
    const employee = await this.prisma.employee.findFirst({
      where: { tenantId, userId: auth.userId },
    });
    if (!employee) {
      throw new NotFoundException('Employee profile not linked');
    }
    return employee;
  }

  async clock(auth: AuthUser, dto: ClockDto) {
    const tenantId = requireTenantId(auth);
    const employee = await this.resolveEmployee(auth, tenantId);
    const source = dto.source ?? AttendanceSource.WEB;
    const occurredAt = dto.occurredAt ?? new Date();

    if (dto.clientId) {
      const existing = await this.prisma.attendanceEvent.findUnique({
        where: {
          tenantId_clientId: { tenantId, clientId: dto.clientId },
        },
      });
      if (existing) {
        throw new ConflictException({ id: existing.id, deduped: true });
      }
    }

    return this.prisma.attendanceEvent.create({
      data: {
        tenantId,
        employeeId: employee.id,
        type: dto.type,
        source,
        latitude: dto.latitude,
        longitude: dto.longitude,
        geofenceId: dto.geofenceId,
        occurredAt,
        clientId: dto.clientId,
      },
    });
  }

  async today(auth: AuthUser) {
    const tenantId = requireTenantId(auth);
    const employee = await this.resolveEmployee(auth, tenantId);
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return this.prisma.attendanceEvent.findMany({
      where: {
        tenantId,
        employeeId: employee.id,
        occurredAt: { gte: start, lt: end },
      },
      orderBy: { occurredAt: 'asc' },
    });
  }
}
