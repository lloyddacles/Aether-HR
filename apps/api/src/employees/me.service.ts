import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/decorators/current-user.decorator';
import { requireTenantId } from '../common/tenant-context';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class MeService {
  constructor(private readonly prisma: PrismaService) {}

  async getEmployee(auth: AuthUser) {
    const tenantId = requireTenantId(auth);
    const employee = await this.prisma.employee.findFirst({
      where: { tenantId, userId: auth.userId },
      include: {
        manager: {
          select: { id: true, firstName: true, lastName: true, jobTitle: true },
        },
      },
    });
    if (!employee) {
      throw new NotFoundException('Employee profile not linked');
    }
    return employee;
  }

  async getMe(auth: AuthUser) {
    const user = await this.prisma.user.findUnique({
      where: { id: auth.userId },
      select: { id: true, email: true, role: true, tenantId: true, mfaEnabled: true },
    });
    if (!user) {
      throw new NotFoundException();
    }
    const employee = user.tenantId
      ? await this.prisma.employee.findFirst({
          where: { userId: auth.userId, tenantId: user.tenantId },
          include: {
            manager: {
              select: { id: true, firstName: true, lastName: true, jobTitle: true },
            },
          },
        })
      : null;
    return { user, employee };
  }

  async updateProfile(auth: AuthUser, dto: UpdateProfileDto) {
    const employee = await this.getEmployee(auth);
    return this.prisma.employee.update({
      where: { id: employee.id },
      data: {
        preferredName: dto.preferredName ?? employee.preferredName,
        phone: dto.phone ?? employee.phone,
        addressLine: dto.addressLine ?? employee.addressLine,
        city: dto.city ?? employee.city,
      },
    });
  }

  async getDashboard(auth: AuthUser) {
    const tenantId = requireTenantId(auth);
    const employee = await this.getEmployee(auth);
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const todayEvents = await this.prisma.attendanceEvent.findMany({
      where: {
        tenantId,
        employeeId: employee.id,
        occurredAt: { gte: start, lt: end },
      },
      orderBy: { occurredAt: 'asc' },
    });

    const announcements = await this.prisma.announcement.findMany({
      where: {
        tenantId,
        startsAt: { lte: new Date() },
        OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }],
      },
      orderBy: { startsAt: 'desc' },
      take: 5,
    });

    const lastIn = [...todayEvents].reverse().find((e) => e.type === 'CLOCK_IN');
    const lastOut = [...todayEvents].reverse().find((e) => e.type === 'CLOCK_OUT');
    let attendanceStatus: 'out' | 'in' | 'unknown' = 'unknown';
    if (lastIn && (!lastOut || lastIn.occurredAt > lastOut.occurredAt)) {
      attendanceStatus = 'in';
    } else if (lastOut) {
      attendanceStatus = 'out';
    }

    const insights = [
      'Your attendance pattern this week is stable — great consistency.',
      `Consider syncing ${announcements.length ? 'the latest announcement' : 'team updates'} before your next focus block.`,
    ];

    return {
      employee: {
        id: employee.id,
        name: `${employee.firstName} ${employee.lastName}`,
        department: employee.department,
        jobTitle: employee.jobTitle,
      },
      attendance: {
        status: attendanceStatus,
        todayEvents,
      },
      tasks: [],
      announcements,
      insights,
    };
  }

  async listDocuments(auth: AuthUser) {
    const tenantId = requireTenantId(auth);
    const employee = await this.getEmployee(auth);
    return this.prisma.employeeDocument.findMany({
      where: { tenantId, employeeId: employee.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        category: true,
        version: true,
        mimeType: true,
        createdAt: true,
      },
    });
  }
}
