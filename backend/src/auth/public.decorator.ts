import { SetMetadata } from '@nestjs/common';

export const PUBLIC = 'public';
/** Marks a route that works without logging in. */
export const Public = () => SetMetadata(PUBLIC, true);
