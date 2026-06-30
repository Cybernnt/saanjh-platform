import { IsEmail, IsString, Matches, MinLength } from "class-validator";

export class CreateWaitlistEntryDto {
  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsString()
  @Matches(/^[+\d][\d\s-]{7,}$/)
  phoneNumber!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(2)
  city!: string;

  @IsString()
  @MinLength(2)
  intent!: string;
}
