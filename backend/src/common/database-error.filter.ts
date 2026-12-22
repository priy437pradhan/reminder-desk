import { ArgumentsHost, BadRequestException, Catch } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';

const explained: Record<string, string> = {
  '23503': 'The linked record was not found. Please choose it again.',
  '22008': 'That date does not exist. Please check it.',
};

/** Turns common database errors into a clear 400 answer. */
@Catch()
export class DatabaseErrorFilter extends BaseExceptionFilter {
  override catch(error: any, host: ArgumentsHost) {
    const code = error?.cause?.code ?? error?.code;
    super.catch(explained[code] ? new BadRequestException(explained[code]) : error, host);
  }
}
