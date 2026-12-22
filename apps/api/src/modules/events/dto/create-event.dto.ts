
import {
  IsDateString,
  IsMongoId,
  IsNotEmpty,
  IsString,
  MaxLength,
  Min,
  IsInt,
} from 'class-validator';

export class CreateEventDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  venue!: string;

  @IsMongoId()
  communityId!: string;

  @IsDateString()
  startsAt!: string;

  @IsDateString()
  endsAt!: string;

  @IsInt()
  @Min(1)
  capacity!: number;
}
