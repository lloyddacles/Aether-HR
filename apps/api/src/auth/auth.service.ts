import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import type { JwtPayload } from './jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    if (dto.tenantSlug) {
      const tenant = await this.prisma.tenant.findUnique({ where: { slug: dto.tenantSlug } });
      if (!tenant) {
        throw new UnauthorizedException('Unknown tenant');
      }
      const user = await this.prisma.user.findUnique({
        where: { tenantId_email: { tenantId: tenant.id, email: dto.email } },
      });
      if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
        throw new UnauthorizedException('Invalid credentials');
      }
      const token = await this.signUser(user.id, user.tenantId, user.role);
      return { accessToken: token, tenantId: user.tenantId, userId: user.id, role: user.role };
    }

    const platformUser = await this.prisma.user.findFirst({
      where: {
        email: dto.email,
        tenantId: null,
        role: UserRole.SUPER_ADMIN,
      },
    });
    if (!platformUser || !(await bcrypt.compare(dto.password, platformUser.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials; provide tenantSlug for employee login');
    }
    const token = await this.signUser(platformUser.id, null, platformUser.role);
    return {
      accessToken: token,
      tenantId: null,
      userId: platformUser.id,
      role: platformUser.role,
    };
  }

  private signUser(userId: string, tenantId: string | null, role: UserRole) {
    const payload: JwtPayload = { sub: userId, tid: tenantId, role };
    return this.jwt.signAsync(payload);
  }
}
