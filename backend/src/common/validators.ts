import { applyDecorators } from '@nestjs/common';
import { IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

export const RequiredText = (label: string) =>
  applyDecorators(IsString({ message: `Please fill in: ${label}.` }), IsNotEmpty({ message: `Please fill in: ${label}.` }), MaxLength(200));
export const OptionalText = (max = 200) => applyDecorators(IsOptional(), IsString(), MaxLength(max));
export const OptionalLink = () => applyDecorators(IsOptional(), IsInt(), Min(1));
export const DateText = () => applyDecorators(Matches(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, { message: 'Please choose a date.' }));
export const OptionalDate = () => applyDecorators(IsOptional(), DateText());
export const TimeText = () => applyDecorators(Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'Please choose a time.' }));
export const Money = () =>
  applyDecorators(IsNumber({ maxDecimalPlaces: 2 }, { message: 'Please enter the amount as a number.' }), Min(0.01, { message: 'The amount must be more than 0.' }), Max(99_999_999_999));
export const OneOf = (values: readonly string[]) => applyDecorators(IsIn(values as string[]));
export const PhoneText = () =>
  applyDecorators(IsOptional(), IsString(), Matches(/^\+?[\d\s()-]{7,20}$/, { message: 'Please check the phone number.' }));
