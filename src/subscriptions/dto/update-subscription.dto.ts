import { IsBoolean, IsEnum, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { AlertType } from '../../common/enums/alert-type.enum';

export class UpdateSubscriptionDto {
  @IsOptional()
  @IsNumber()
  @Min(1)
  targetPrice?: number;

  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(1440)
  checkIntervalMinutes?: number;

  @IsOptional()
  @IsEnum(AlertType)
  alertType?: AlertType;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
