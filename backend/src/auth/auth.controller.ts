import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { LoginDto, SetupDto } from './auth.dto.js';
import { COOKIE, readToken } from './auth.guard.js';
import { AuthService, SESSION_DAYS } from './auth.service.js';
import { Public } from './public.decorator.js';

const cookie = { httpOnly: true, sameSite: 'lax' as const, path: '/', secure: process.env.COOKIE_SECURE === 'true' };

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public() @Get('status')
  async status() {
    return { needsSetup: await this.auth.needsSetup() };
  }

  @Public() @Post('setup')
  async setup(@Body() dto: SetupDto, @Res({ passthrough: true }) res: Response) {
    return this.remember(res, await this.auth.setup(dto));
  }

  @Public() @Post('login') @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    return this.remember(res, await this.auth.login(dto));
  }

  @Get('me')
  me(@Req() req: Request & { user: unknown }) {
    return req.user;
  }

  @Post('logout') @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(readToken(req)!);
    res.clearCookie(COOKIE, cookie);
    return { ok: true };
  }

  private remember(res: Response, token: string) {
    res.cookie(COOKIE, token, { ...cookie, maxAge: SESSION_DAYS * 86_400_000 });
    return { ok: true };
  }
}
