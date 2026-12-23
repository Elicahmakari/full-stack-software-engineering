
import {
  IsMongoId,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateStoreDto {
  @IsMongoId()
  community!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;
}
