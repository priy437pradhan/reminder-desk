# Reminder desk

Meetings, payments, bills, news channel clients and property follow-ups, with ready-made WhatsApp messages.

## Run it

```
bash run.sh
```

The first start downloads what it needs and takes a few minutes. The website then opens by itself at http://localhost:3000. Keep the terminal window open while you use it, and press Ctrl+C to stop.

| Command | What it does |
| --- | --- |
| `bash run.sh` | Starts the website |
| `bash run.sh phone` | Also lets your phone open it on the same Wi-Fi. Create your account before using this |
| `bash run.sh dev` | Reloads while you change the code |
| `bash run.sh test` | Checks the backend |

To run the two parts in separate terminals instead, use `npm run dev` inside `backend` and again inside `frontend`.

## Folders

```
backend/src/
  auth/            login and the first account
  bills/           services and bills: start, renewal, auto-pay, card bill and payment dates
  clients/         news channels (media CMS)
  meetings/        meetings with channels and property contacts
  payments/        money to receive
  property/        contacts/, listings/, follow-ups/
  reminders/       the combined list, and message-text.ts with the WhatsApp wording
  messages/        history of WhatsApp messages opened
  sample/          sample records
  database/        tables (schema.ts) and changes to them (migrations.ts)
frontend/
  app/(desk)/      one folder per section, each with a list, new and [id] page
  app/login/       login page
  components/      menu, lists, forms, message window
  lib/resources.ts fields shown in each form
```

## Your data

Everything is saved on this computer in the `ReminderDesk-data` folder in your home folder, so replacing the app with a newer version keeps your records. Copy that folder, while the app is stopped, to make a backup. Deleting it starts again from empty.

## Using another database

Copy `backend/.env.example` to `backend/.env`, put your PostgreSQL address in `DATABASE_URL`, and start again. The tables are created by themselves. Records already saved on this computer are not copied over.

## Putting it online

1. Publish this folder to a private GitHub repository. `backend/.env` is left out on purpose, because it holds your database password.
2. On https://render.com choose New, then Blueprint, and pick the repository. Render reads `render.yaml`.
3. Paste your PostgreSQL address when it asks for `DATABASE_URL`, then deploy.
4. In the service, open Settings, then Custom Domains, add your domain, and copy the shown records to the company where you bought it.

Each push to GitHub updates the website. If the database has no account yet, open the website straight away and create it, because the first visitor creates the account.
# reminder-desk
