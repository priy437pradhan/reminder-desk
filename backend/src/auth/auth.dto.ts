import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Please enter a valid email address.' }) email: string;
  @IsString() @MaxLength(200) password: string;
}

export class SetupDto extends LoginDto {
  @IsString() @IsNotEmpty({ message: 'Please enter your name.' }) @MaxLength(100) name: string;
  @MinLength(8, { message: 'The password needs at least 8 characters.' }) declare password: string;
}
