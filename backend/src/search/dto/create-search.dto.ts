import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsOptional,
  IsString,
  ArrayMaxSize,
  ArrayMinSize,
} from 'class-validator';

export class CreateSearchDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsString({ each: true })
  groups: string[];

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  keywords: string[];

  @IsArray()
  @IsOptional()
  @IsString({ each: true })
  blacklist?: string[];

  @IsDateString()
  @IsOptional()
  dateFrom?: string;

  @IsDateString()
  @IsOptional()
  dateTo?: string;

  @IsBoolean()
  @IsOptional()
  isMonitoring?: boolean;

  @IsString()
  @IsOptional()
  forwardTo?: string;
}
