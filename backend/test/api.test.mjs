// Starts the real backend on an empty temporary database and checks the main actions.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

const port = 4900 + (process.pid % 90);
const data = mkdtempSync(join(tmpdir(), 'reminder-desk-'));
const url = `http://127.0.0.1:${port}`;
let server, cookie = '';

const start = async () => {
  server = spawn(process.execPath, ['dist/main.js'], { env: { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL ?? '', DATA_DIR: data, PORT: String(port), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ok, no) => { server.stdout.on('data', (d) => String(d).includes('Backend ready') && ok()); server.on('exit', () => no(new Error('backend stopped'))); });
};
const stop = () => new Promise((ok) => { server.on('exit', ok); server.kill('SIGTERM'); });
const call = async (method, path, body, status = method === 'POST' ? 201 : 200) => {
  const res = await fetch(url + path, { method, headers: { 'content-type': 'application/json', cookie }, body: body && JSON.stringify(body) });
  const set = res.headers.get('set-cookie');
  if (set) cookie = set.split(';')[0];
  const json = await res.json();
  assert.equal(res.status, status, `${method} ${path}: ${JSON.stringify(json)}`);
  return json;
};
const pick = ({ title, category, vendor, amount, paidWith, repeat, startedOn, renewsOn, cardBillOn, autoPayOn, date, initiatedOn, deductOn, notes }) =>
  ({ title, category, vendor, amount, paidWith, repeat, startedOn, renewsOn, cardBillOn, autoPayOn, date, initiatedOn, deductOn, notes });
const day = (n) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() + n * 864e5));

before(start);
after(async () => { await stop(); rmSync(data, { recursive: true, force: true }); });

test('needs a login, and only the first person can create the account', async () => {
  await call('GET', '/reminders', undefined, 401);
  assert.deepEqual(await call('GET', '/auth/status'), { needsSetup: true });
  await call('POST', '/auth/setup', { name: 'A', email: 'a@example.com', password: 'short' }, 400);
  await call('POST', '/auth/setup', { name: 'A', email: 'A@example.com', password: 'long enough' });
  await call('POST', '/auth/setup', { name: 'B', email: 'b@example.com', password: 'long enough' }, 403);
  assert.equal((await call('GET', '/auth/me')).email, 'a@example.com');
  await call('POST', '/auth/login', { email: 'a@example.com', password: 'wrong' }, 401);
});

test('meeting and payment reminders carry the client, dates and message', async () => {
  const c = await call('POST', '/clients', { name: 'Channel X', contactPerson: 'Asha', phone: '98765 43210', stage: 'lead' });
  const m = await call('POST', '/meetings', { title: 'Demo', clientId: c.id, date: day(0), time: '16:05' });
  await call('POST', '/payments', { title: 'invoice 1', clientId: c.id, amount: 150000.5, date: day(-2) });
  await call('POST', '/payments', { title: 'bad', amount: 'x', date: day(0) }, 400);
  await call('POST', '/meetings', { title: 'bad', date: '2026-02-31', time: '10:00' }, 400);
  await call('POST', '/meetings', { title: 'bad', clientId: 999, date: day(0), time: '10:00' }, 400);
  const { items } = await call('GET', '/reminders');
  assert.deepEqual(items.map((i) => [i.kind, i.days]), [['payments', -2], ['meetings', 0]]);
  assert.match(items[0].texts.reminder, /Hello Asha, payment of ₹1,50,000.5 for invoice 1 was due on/);
  assert.match(items[1].texts.reminder, /at 4:05 pm/);
  await call('PATCH', `/meetings/${m.id}/done`, { done: true });
  await call('POST', '/messages', { kind: 'payments', refId: items[0].id, recipient: 'Asha', body: 'hi' });
  const next = (await call('GET', '/reminders')).items;
  assert.equal(next.length, 1);
  assert.ok(next[0].lastMessageAt);
  await call('DELETE', `/clients/${c.id}`);
  assert.equal((await call('GET', '/reminders')).items[0].who, '');
});

test('paying a monthly bill adds the next one, and undo removes it', async () => {
  const b = await call('POST', '/bills', { title: 'Server', amount: 4200, date: '2027-01-31', repeat: 'monthly' });
  const open = async () => (await call('GET', '/bills')).filter((x) => !x.done);
  await call('PATCH', `/bills/${b.id}/done`, { done: true });
  await call('PATCH', `/bills/${b.id}/done`, { done: true });
  const [feb, ...rest] = await open();
  assert.equal(feb.date, '2027-02-28');
  assert.equal(rest.length, 0);
  await call('PATCH', `/bills/${feb.id}/done`, { done: true });
  assert.equal((await open())[0].date, '2027-03-31');
  await call('PATCH', `/bills/${feb.id}/done`, { done: false });
  assert.deepEqual((await open()).map((x) => x.date), ['2027-02-28']);
  await call('PATCH', '/bills/999/done', { done: true }, 404);
});

test('a service keeps all its dates, and the next payment moves them on', async () => {
  const s = await call('POST', '/bills', {
    title: 'AWS', category: 'cloud', vendor: 'Amazon', amount: 900, paidWith: 'HDFC card', repeat: 'monthly', date: '2028-01-31',
    startedOn: '2026-05-01', cardBillOn: '2028-01-12', autoPayOn: '2028-01-31', renewsOn: '2028-12-01',
  });
  const steps = async () => (await call('GET', '/reminders')).items.filter((i) => i.title === 'AWS').map((i) => [i.step, i.date]);
  assert.deepEqual(await steps(), [['card-bill', '2028-01-12'], [null, '2028-01-31'], ['renewal', '2028-12-01']]);
  const taken = (await call('GET', '/reminders/day/2026-05-01')).items;
  assert.deepEqual(taken.map((i) => [i.step, i.detail]), [['taken', 'Service taken · HDFC card']]);
  await call('GET', '/reminders/day/2028-02-31', undefined, 400);

  assert.equal((await call('PATCH', `/bills/${s.id}/started`, { done: true })).initiatedOn, day(0));
  await call('PUT', `/bills/${s.id}`, { ...pick(s), initiatedOn: day(0), deductOn: day(-1) }, 400);
  assert.equal((await call('PUT', `/bills/${s.id}`, { ...pick(s), initiatedOn: day(0), deductOn: day(3) })).done, false);
  const paid = await call('PUT', `/bills/${s.id}`, { ...pick(s), initiatedOn: day(0), deductOn: day(0) });
  assert.equal(paid.done, true);
  const next = (await call('GET', '/bills')).find((b) => b.id === paid.nextId);
  assert.deepEqual([next.date, next.cardBillOn, next.autoPayOn, next.renewsOn, next.startedOn, next.initiatedOn, next.deductOn],
    ['2028-02-29', '2028-02-12', '2028-02-29', '2028-12-01', '2026-05-01', null, null]);
  const after = await call('PATCH', `/bills/${next.id}/done`, { done: true });
  assert.equal(after.deductOn, day(0));
  assert.equal((await call('GET', `/bills/${after.nextId}`)).autoPayOn, '2028-03-31');
  assert.equal((await call('PUT', `/bills/${next.id}`, { ...pick(next), deductOn: null })).done, false);
});

test('messages can be deleted', async () => {
  const m = await call('POST', '/messages', { kind: 'bills', refId: 1, recipient: 'You', body: 'x' });
  await call('DELETE', `/messages/${m.id}`);
  assert.ok(!(await call('GET', '/messages')).some((x) => x.id === m.id));
});

test('property records work', async () => {
  const p = await call('POST', '/property/contacts', { name: 'Imran', role: 'tenant' });
  const l = await call('POST', '/property/listings', { title: 'Shop 4', purpose: 'rent', price: null, status: 'available', ownerId: p.id });
  await call('POST', '/property/follow-ups', { title: 'papers', contactId: p.id, listingId: l.id, message: 'Please send papers', date: day(1), time: '10:00' });
  const f = (await call('GET', '/reminders')).items.find((i) => i.kind === 'follow-ups');
  assert.equal(f.detail, 'Shop 4');
  assert.equal(f.texts.reminder, 'Please send papers');
  await call('PUT', `/property/listings/${l.id}`, { title: 'Shop 5', purpose: 'rent', price: 100, status: 'closed' });
  assert.equal((await call('GET', `/property/listings/${l.id}`)).title, 'Shop 5');
});

test('sample records come and go without touching real ones', async () => {
  const n = async () => (await call('GET', '/reminders')).items.length;
  const before = await n();
  await call('POST', '/sample');
  assert.ok((await n()) > before);
  await call('DELETE', '/sample');
  assert.equal(await n(), before);
});

test('records and login survive a restart', async () => {
  const before = (await call('GET', '/reminders')).items.length;
  await stop();
  await start();
  assert.equal((await call('GET', '/reminders')).items.length, before);
  await call('POST', '/auth/logout', undefined, 200);
  await call('GET', '/reminders', undefined, 401);
});
