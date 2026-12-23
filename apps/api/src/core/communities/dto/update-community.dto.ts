
import { IsOptional, IsString, IsNotEmpty } from 'class-validator';

export class UpdateCommunityDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  description?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  type?: string;
}
