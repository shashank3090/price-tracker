import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsPhoneNumber,
  IsString,
  IsUrl,
  Max,
  Min,
} from 'class-validator';
import { AlertType } from '../../common/enums/alert-type.enum';

export class CreateProductDto {
  @IsUrl()
  productUrl!: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  targetPrice?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(1440)
  checkIntervalMinutes?: number;

  @IsOptional()
  @IsEnum(AlertType)
  alertType?: AlertType;

  @IsPhoneNumber()
  whatsappNumber!: string;
}
