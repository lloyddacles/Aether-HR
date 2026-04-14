import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  /** Required for tenant users; omit only for future SSO-only flows */
  @IsString()
  @IsOptional()
  tenantSlug?: string;
}
