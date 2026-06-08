import { IsString, IsNotEmpty } from 'class-validator';

export class CreateCommandDto {
  @IsString()
  @IsNotEmpty()
  traineeId!: string;

  @IsString()
  @IsNotEmpty()
  moduleId!: string;

  @IsString()
  @IsNotEmpty()
  machineId!: string;
}
