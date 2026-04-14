import { IsDateString, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateLeaveRequestDto {
  @IsString()
  @MinLength(2)
  type!: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

