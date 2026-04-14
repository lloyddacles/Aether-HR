import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthUser } from '../common/decorators/current-user.decorator';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { DecideLeaveRequestDto } from './dto/decide-leave-request.dto';
import { LeaveService } from './leave.service';

@Controller('leave')
@UseGuards(JwtAuthGuard)
export class LeaveController {
  constructor(private readonly leave: LeaveService) {}

  @Post('requests')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateLeaveRequestDto) {
    return this.leave.create(user, dto);
  }

  @Get('requests')
  myRequests(@CurrentUser() user: AuthUser) {
    return this.leave.myRequests(user);
  }

  @Get('team/pending')
  pendingTeam(@CurrentUser() user: AuthUser) {
    return this.leave.pendingForMyTeam(user);
  }

  @Post('requests/:id/approve')
  approve(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: DecideLeaveRequestDto,
  ) {
    return this.leave.decide(user, id, 'approved', dto.decisionReason);
  }

  @Post('requests/:id/deny')
  deny(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: DecideLeaveRequestDto,
  ) {
    return this.leave.decide(user, id, 'denied', dto.decisionReason);
  }
}

