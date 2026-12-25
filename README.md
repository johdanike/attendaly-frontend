# Attendaly frontend

The website for Attendaly: the dashboard for managers, the code on the screen by the door, and check-in on people's phones.
It is one responsive site. On a phone, people can add it to their home screen and use it like an app.

Everything it shows comes from [`attendaly-backend`](https://github.com/presence-verify/attendaly-backend). There is no sample data.

## Run it

You need Node 22 or newer, pnpm, and the backend running.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:5173. That is also the backend's default `FRONTEND_URL`, which the links in its emails use.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Runs the site for development |
| `pnpm build`, then `pnpm start` | Builds it and runs the result |
| `pnpm typecheck` | Checks the types |
| `pnpm test` | Runs the unit tests |

## Settings

| Variable | Default | Meaning |
| --- | --- | --- |
| `API_URL` | `https://attendaly-backend.onrender.com` | Where the backend runs. For one on your own machine, use `http://localhost:8080`. Only the site's server uses it |

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/app` | The pages. Each only picks a feature and its title. `src/app/api` is the server side |
| `src/app/platform` | For platform super admins: totals, organizations, accounts and failed deliveries |
| `src/features` | One file per area: sessions, door, queues, events, people, reports, check-in and so on |
| `src/components` | Building blocks shared by the features |
| `src/lib` | API client, types, roles, check-in links, formatting |

## How sign-in works

The browser never sees a token. It talks to this site's own server, which keeps the tokens in `HttpOnly` cookies and adds them when
it passes a request on to the backend. Changes are accepted only from this site's own pages. Hiding a button is a courtesy:
the backend checks every request, whatever the screen shows.

Every signed-in change carries an `Idempotency-Key`. When the connection drops before the answer arrives, trying again
reuses the key, so nothing happens twice.

All tabs share one sign-in. When someone signs in or out, every other tab drops what it shows and starts over, and signing out
also ends notifications on that device.

`src/lib/access.ts` says which permission each page needs. Organizations make roles of their own, so ask what someone may do
(`can('QUEUE_MANAGE')`), never which role they have.

## Putting it online

- **Use HTTPS.** Phones only allow the camera and location on a secure site, and the cookies are marked `Secure` in production.
- **Set `FRONTEND_URL`** on the backend to the site's public address.
- **Pass on the visitor's address.** The backend limits attempts per address. Put the site behind a proxy that *overwrites*
  `X-Forwarded-For`, and set `FORWARD_HEADERS_STRATEGY=native` on the backend. Without this, everyone shares one limit.
- **Keep the backend private** if you can. Only this site's server needs to reach it.
