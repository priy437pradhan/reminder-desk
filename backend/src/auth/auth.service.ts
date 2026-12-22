import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { ForbiddenException, HttpException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { and, count, eq, gt, lt } from 'drizzle-orm';
import { DB, type Db } from '../database/database.module.js';
import { sessions, users } from '../database/schema.js';
import type { LoginDto, SetupDto } from './auth.dto.js';

const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export const SESSION_DAYS = 30;
const MAX_TRIES = 10;
const TRY_WINDOW = 15 * 60_000;

@Injectable()
export class AuthService {
  private readonly tries = new Map<string, { n: number; until: number }>();
  private settingUp = false;

  constructor(@Inject(DB) private readonly db: Db) {}

  async needsSetup() {
    const [row] = await this.db.select({ n: count() }).from(users);
    return row.n === 0;
  }

  /** The first person to open the app creates the only account. */
  async setup(dto: SetupDto) {
    if (this.settingUp) throw new ForbiddenException('The account is already being created.');
    this.settingUp = true;
    try {
      if (!(await this.needsSetup())) throw new ForbiddenException('An account already exists. Please log in.');
      const salt = randomBytes(16);
      const hash = await derive(dto.password, salt, 64);
      const [user] = await this.db.insert(users)
        .values({ name: dto.name.trim(), email: dto.email.toLowerCase(), passwordHash: `${salt.toString('hex')}:${hash.toString('hex')}` })
        .returning();
      return this.startSession(user.id);
    } finally {
      this.settingUp = false;
    }
  }

  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase();
    const now = Date.now();
    for (const [key, t] of this.tries) if (t.until < now) this.tries.delete(key);
    const tried = this.tries.get(email) ?? { n: 0, until: now + TRY_WINDOW };
    if (tried.n >= MAX_TRIES) throw new HttpException('Too many tries. Please wait 15 minutes.', 429);
    tried.n++;
    this.tries.set(email, tried);

    const [user] = await this.db.select().from(users).where(eq(users.email, email));
    const [salt, hash] = (user?.passwordHash ?? `${'0'.repeat(32)}:${'0'.repeat(128)}`).split(':');
    const given = await derive(dto.password, Buffer.from(salt, 'hex'), 64);
    if (!timingSafeEqual(given, Buffer.from(hash, 'hex')) || !user) throw new UnauthorizedException('The email or password is not correct.');
    this.tries.delete(email);
    return this.startSession(user.id);
  }

  async userFor(token: string) {
    const [row] = await this.db.select({ id: users.id, name: users.name, email: users.email })
      .from(sessions).innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())));
    return row;
  }

  async logout(token: string) {
    await this.db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }

  private async startSession(userId: number) {
    const token = randomBytes(32).toString('hex');
    await this.db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
    await this.db.insert(sessions).values({ tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000) });
    return token;
  }
}
