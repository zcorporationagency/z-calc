# Z-CALC 6.2.0 — Database migration and safety

## Storage locations

- New installs use `~/.zcalc/data/` (Windows: `%USERPROFILE%\\.zcalc\\data`).
- `ZCALC_DATA_DIR` explicitly overrides the default location.
- Existing source checkouts with a regular `storage/data/database.json` continue using that directory to avoid moving an in-place project database.
- Installs under `node_modules` always use the user data directory. If the old package-local `storage/data/` still exists, it is copied before the database opens.

## Legacy NPM migration

The migration copies regular files from the old package-local data directory, including the database, AI credential file, logs, and user-imported data. It is idempotent, uses private file/directory modes where supported, does not follow symlinks, does not overwrite a file already present at the destination, and does not delete the source. Doctor reports copied, preserved, and skipped files.

This migration can only copy files that still exist when 6.2.0 first runs. It cannot recover data already removed by a previous package manager upgrade or manual deletion. Keep a separate backup before upgrading legacy installations when possible.

## Non-destructive database handling

| Condition | Behavior |
|---|---|
| Database file missing | Create a new database with defaults. |
| Malformed JSON | Move the original file to a timestamped `.corrupt-*` path, then create defaults. |
| Permission or transient I/O error | Stop with an error; leave the original file untouched. |
| File larger than the configured maximum | Stop with an error; leave the original file untouched. |
| Unsupported/future schema version | Stop with an error; leave the original file untouched. |
| Invalid schema/prototype-pollution content | Stop with an error; leave the original file untouched. |
| Data directory itself is a symlink | Reject the path; do not write through it. |

The directory is set to mode `0700` and the database file to `0600` on POSIX systems when supported. Windows relies on the account's filesystem ACLs; POSIX mode bits are not treated as an access-control guarantee there.

## Stale writer protection

Each database instance stores a SHA-256 fingerprint of the bytes it loaded. Before writing, it compares that value with the current file. If another Z-CALC process has already changed the database, the stale instance's write is rejected with `ZCALC_DATABASE_CONFLICT`. Restart the process to load the latest state. This prevents the normal sequential stale-write case; it is optimistic conflict detection, not a cross-process transactional lock, so only one process should perform concurrent writes at a time.

## Regression coverage

- Legacy source checkout path selection.
- Legacy NPM package migration and API key file migration.
- Idempotent migration and destination-file preservation.
- Symlinked migration destination rejection.
- Database data-directory symlink rejection.
- Permission-error preservation without quarantine.
- Oversized database preservation.
- Unsupported future schema preservation.
- Corrupt JSON quarantine with source bytes retained.
- Stale instance write rejection and explicit reload.
