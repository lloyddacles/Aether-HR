import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  IsDate,
} from 'class-validator';
import { AttendanceEventType, AttendanceSource } from '@prisma/client';

export class ClockDto {
  @IsEnum(AttendanceEventType)
  type!: AttendanceEventType;

  @IsOptional()
  @IsEnum(AttendanceSource)
  source?: AttendanceSource;

  /** Client-generated id for offline sync idempotency */
  @IsOptional()
  @IsString()
  @MaxLength(80)
  clientId?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  geofenceId?: string;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  /** When device was offline, server accepts backdated time with audit */
  occurredAt?: Date;
}
