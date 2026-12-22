const base = `id serial PRIMARY KEY, sample boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()`;

/** Run once each, in order. To change the database later, add a new entry at the end; never edit an old one. */
export const migrations: string[] = [
  `
  CREATE TABLE users (id serial PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE, password_hash text NOT NULL);
  CREATE TABLE sessions (token_hash text PRIMARY KEY, user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL);
  CREATE TABLE clients (${base}, name text NOT NULL, contact_person text, phone text, email text, stage text NOT NULL DEFAULT 'lead', notes text);
  CREATE TABLE contacts (${base}, name text NOT NULL, role text NOT NULL DEFAULT 'tenant', phone text, notes text);
  CREATE TABLE listings (${base}, title text NOT NULL, location text, purpose text NOT NULL DEFAULT 'rent', price numeric(14,2), status text NOT NULL DEFAULT 'available',
    owner_id integer REFERENCES contacts(id) ON DELETE SET NULL, notes text);
  CREATE TABLE meetings (${base}, title text NOT NULL, client_id integer REFERENCES clients(id) ON DELETE SET NULL, contact_id integer REFERENCES contacts(id) ON DELETE SET NULL,
    date date NOT NULL, time text NOT NULL, place text, notes text, done boolean NOT NULL DEFAULT false);
  CREATE TABLE payments (${base}, title text NOT NULL, client_id integer REFERENCES clients(id) ON DELETE SET NULL, contact_id integer REFERENCES contacts(id) ON DELETE SET NULL,
    amount numeric(14,2) NOT NULL, date date NOT NULL, notes text, done boolean NOT NULL DEFAULT false);
  CREATE TABLE bills (${base}, title text NOT NULL, vendor text, amount numeric(14,2) NOT NULL, date date NOT NULL, repeat text NOT NULL DEFAULT 'none', repeat_day integer,
    next_id integer, notes text, done boolean NOT NULL DEFAULT false);
  CREATE TABLE follow_ups (${base}, title text NOT NULL, contact_id integer REFERENCES contacts(id) ON DELETE SET NULL, listing_id integer REFERENCES listings(id) ON DELETE SET NULL,
    message text, date date NOT NULL, time text NOT NULL, done boolean NOT NULL DEFAULT false);
  CREATE TABLE messages (${base}, kind text NOT NULL, ref_id integer NOT NULL, recipient text NOT NULL, body text NOT NULL);
  CREATE INDEX messages_ref ON messages (kind, ref_id);
  `,
  // Service tracking. Only adds columns, so bills saved before this stay as they are.
  `
  ALTER TABLE bills ADD COLUMN category text NOT NULL DEFAULT 'other', ADD COLUMN paid_with text, ADD COLUMN started_on date, ADD COLUMN renews_on date,
    ADD COLUMN card_bill_on date, ADD COLUMN auto_pay_on date, ADD COLUMN initiated_on date, ADD COLUMN deduct_on date, ADD COLUMN repeat_days jsonb
  `,
];
