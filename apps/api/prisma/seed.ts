import { PrismaClient, UserRole, AttendanceSource, AttendanceEventType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { buildPrismaOptions } from '../src/prisma/prisma-options';

const prisma = new PrismaClient(buildPrismaOptions());

async function main() {
  const passwordHash = await bcrypt.hash('ChangeMe!123', 10);

  let tenant = await prisma.tenant.findUnique({ where: { slug: 'acme-demo' } });
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        slug: 'acme-demo',
        name: 'Acme Corporation (Demo)',
        isSandbox: true,
      },
    });
  }

  const existingSuper = await prisma.user.findFirst({
    where: { email: 'platform@hrexp.local', tenantId: null },
  });
  if (!existingSuper) {
    await prisma.user.create({
      data: {
        tenantId: null,
        email: 'platform@hrexp.local',
        passwordHash,
        role: UserRole.SUPER_ADMIN,
      },
    });
  }

  let user = await prisma.user.findUnique({
    where: { tenantId_email: { tenantId: tenant.id, email: 'jamie@acme.demo' } },
  });
  if (!user) {
    user = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: 'jamie@acme.demo',
        passwordHash,
        role: UserRole.EMPLOYEE,
      },
    });
  }

  let managerUser = await prisma.user.findUnique({
    where: { tenantId_email: { tenantId: tenant.id, email: 'alex.manager@acme.demo' } },
  });
  if (!managerUser) {
    managerUser = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: 'alex.manager@acme.demo',
        passwordHash,
        role: UserRole.MANAGER,
      },
    });
  }

  let managerEmployee = await prisma.employee.findUnique({
    where: {
      tenantId_employeeNumber: { tenantId: tenant.id, employeeNumber: 'EMP-0002' },
    },
  });
  if (!managerEmployee) {
    managerEmployee = await prisma.employee.create({
      data: {
        tenantId: tenant.id,
        userId: managerUser.id,
        employeeNumber: 'EMP-0002',
        firstName: 'Alex',
        lastName: 'Manager',
        jobTitle: 'Design Manager',
        department: 'Design',
        hireDate: new Date('2020-01-15'),
        country: 'PH',
      },
    });
  } else if (!managerEmployee.userId) {
    managerEmployee = await prisma.employee.update({
      where: { id: managerEmployee.id },
      data: { userId: managerUser.id },
    });
  }

  let employee = await prisma.employee.findUnique({
    where: {
      tenantId_employeeNumber: { tenantId: tenant.id, employeeNumber: 'EMP-0001' },
    },
  });
  if (!employee) {
    employee = await prisma.employee.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        employeeNumber: 'EMP-0001',
        firstName: 'Jamie',
        lastName: 'Rivera',
        preferredName: 'Jamie',
        jobTitle: 'Senior Product Designer',
        department: 'Design',
        managerId: managerEmployee.id,
        hireDate: new Date('2022-03-01'),
        country: 'PH',
      },
    });
  } else if (!employee.userId) {
    employee = await prisma.employee.update({
      where: { id: employee.id },
      data: { userId: user.id },
    });
  } else if (!employee.managerId) {
    employee = await prisma.employee.update({
      where: { id: employee.id },
      data: { managerId: managerEmployee.id },
    });
  }

  const welcome = await prisma.announcement.findFirst({
    where: { tenantId: tenant.id, title: 'Welcome to EXP' },
  });
  if (!welcome) {
    await prisma.announcement.create({
      data: {
        tenantId: tenant.id,
        title: 'Welcome to EXP',
        body: 'Your AI-personalized hub for work, growth, and well-being is live.',
        priority: 'high',
      },
    });
  }

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const existingClock = await prisma.attendanceEvent.findFirst({
    where: {
      tenantId: tenant.id,
      employeeId: employee.id,
      occurredAt: { gte: start },
      type: AttendanceEventType.CLOCK_IN,
    },
  });
  if (!existingClock) {
    await prisma.attendanceEvent.create({
      data: {
        tenantId: tenant.id,
        employeeId: employee.id,
        type: AttendanceEventType.CLOCK_IN,
        source: AttendanceSource.WEB,
        occurredAt: new Date(),
      },
    });
  }

  const flag = await prisma.featureFlag.findFirst({
    where: { tenantId: tenant.id, key: 'wellbeing_checkins' },
  });
  if (!flag) {
    await prisma.featureFlag.create({
      data: { tenantId: tenant.id, key: 'wellbeing_checkins', enabled: true },
    });
  }

  const existingLeave = await prisma.leaveRequest.findFirst({
    where: { tenantId: tenant.id, employeeId: employee.id },
  });
  if (!existingLeave) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + 7);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);
    await prisma.leaveRequest.create({
      data: {
        tenantId: tenant.id,
        employeeId: employee.id,
        type: 'Vacation leave',
        startDate,
        endDate,
        status: 'pending',
        reason: 'Family commitment',
      },
    });
  }

  console.log('Seed OK. Login: jamie@acme.demo / ChangeMe!123 (tenant slug acme-demo)');
  console.log('Manager login: alex.manager@acme.demo / ChangeMe!123 (tenant slug acme-demo)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
