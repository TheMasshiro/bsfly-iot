# Database

PostgreSQL, managed with [Drizzle](https://orm.drizzle.team). Schema: `server/src/db/schema.js`. Migrations: `server/drizzle/`.

## Why SQL

Users, devices, members and drawers are relational, and readings are time series. Postgres gives foreign keys, cascading deletes and `GROUP BY hour` for charts, so the server doesn't have to do it by hand.

## Schema

![Tables: users, devices, device_members, drawers, readings, actuator_states, actuator_events](diagrams/schema.svg)

- `drawers.name` (`Drawer 1` or `Drawer 2`) is unique per device.
- Deleting a user deletes the devices they own and all of those devices' data.
- API keys are stored as SHA-256 hashes. The full key is shown once, when you register the device or regenerate its key.

## Setup

![Local Postgres with Docker or a Neon project, then migrate and run](diagrams/db-setup.svg)

```bash
cd server
cp .env.example .env
docker compose up -d
npm install
npm run db:migrate
npm run dev
```

After you edit the schema, run `npm run db:generate`, commit the new file in `drizzle/`, then run `npm run db:migrate`. `npm run db:studio` opens a browser view of the data.

## Moving old MongoDB data

```bash
MONGODB_URI="mongodb+srv://…" npm run migrate:mongo
```

The script only reads from MongoDB, and you can run it twice without creating duplicates. It keeps the old device IDs and stores the old API keys as hashes. The old firmware never sent a key, though, so you still need to regenerate each device's key in the app and re-flash the device.

## Storage budget

At one reading every 5 s per drawer, that's about 35k rows and roughly 4 MB per day. Neon's free 0.5 GB lasts about 4 months. To keep only the last 90 days:

```sql
delete from readings where recorded_at < now() - interval '90 days';
```
