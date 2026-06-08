import { IsString, IsEnum, IsOptional } from 'class-validator';
import { CommandStatus } from '@prisma/client';

export class UpdateCommandStatusDto {
  @IsEnum(CommandStatus)
  status!: CommandStatus;

  @IsOptional()
  @IsString()
  errorMessage?: string;
}

