## Database setup

The database setup recreates `husdjursportalen_v2` from [database/setup.sql](database/setup.sql).
It prompts before replacing the database:

```powershell
cd backend
npm run db:setup
```

To recreate it without the confirmation prompt:

```powershell
cd backend
npm run db:setup:force
```

Database values are read from the repository [.env](.env) file. If `DB_PASSWORD` is blank,
the setup script prompts for the MySQL password securely.