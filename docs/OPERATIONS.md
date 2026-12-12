# Operations

Environment inventory and deploy commands are in DEPLOYMENT.md; preserve separate development/staging/production projects and secrets. Frontend contains public VITE configuration only. Worker contains Supabase server secret, Turnstile secret and rate salt. Never commit local .dev.vars/.env.local/.env.integration.local or backup archives. Rotate secrets through Cloudflare/Supabase, rebuild public configuration when changed, and verify session/provider behavior after rotations.

Deploy changes through feature branch → PR → green root CI → reviewed main. Pages Git integration is the frontend deployment path; Worker is deployed manually with the named environment. No CI database migration or duplicate deployment workflow exists. Record commit SHA, migration names/checksums, deployed versions, operator and verification evidence. Use exact allowed origins and Auth callback URLs; do not solve preview problems with permissive wildcards.

Monitoring: review Worker HTTP errors, CPU percentiles and requests; Supabase database/egress/MAU/error metrics; Pages build failures; Auth SMTP delivery; Turnstile failures; and daily retention execution. Log safe status/code/operation only, never bodies/PII/tokens/secret URLs. Dashboard tracking is optional and cannot be an availability monitor. Use /api/health for transport only; separately check published catalogue and authenticated reports to test database connectivity. No paid monitoring or extra scheduler is enabled. Supabase Free can pause on inactivity; unpause in its dashboard and communicate outage status rather than synthesizing traffic.

The production Worker cron at 03:17 UTC invokes purge_activity_events(EVENT_RETENTION_DAYS), default 90 (1–365). Staging cron is off. Verify last successful run and oldest event date after deployment; investigate failures/row growth. Raw data is permanently removed; reports do not preserve aggregates. Do not run a destructive manual purge without appropriate approval. Contact/enquiry retention needs a separately approved policy; no automatic contact deletion is assumed.

## Backup and restore procedure

Supabase Free does not include automatic backups/PITR. [Official guidance](https://supabase.com/docs/guides/platform/backups) recommends regular off-site exports. App source/migrations do not back up customer data or Auth identities. Assign an operator, propose daily application/Auth export with a seven-day rotation plus a pre-migration export, and obtain business approval for retention/location. Target recovery point is at most 24 hours only when that process actually runs; no recovery time guarantee exists until rehearsal.

Use an authorised private admin machine with a native PostgreSQL client version compatible with the project's PostgreSQL version. Obtain the database direct/session-pooler connection from Supabase Connect; use the session pooler when direct IPv6 is unavailable, not transaction pooling for pg_dump. Keep password in a private password file or enter interactively. Store a protected connection string in a task-specific shell variable without printing it. Do not export into this repository. The following creates a schema/data archive of application plus Auth state:

```powershell
# Privately populate $backupDatabaseUrl and $backupFile outside shell history.
# $backupFile must be on an approved encrypted location outside this repository.
pg_dump --dbname $backupDatabaseUrl --format=custom --no-owner --no-acl --schema=public --schema=private --schema=auth --file $backupFile
if ($LASTEXITCODE -ne 0) { throw 'Backup failed; do not proceed with migration.' }
pg_restore --list $backupFile
Get-FileHash -Algorithm SHA256 -LiteralPath $backupFile
```

Record timestamp/checksum/project/PostgreSQL version/migration ledger privately; verify nonempty archive/listing. Archive includes sensitive Auth/contact data; restrict access and encrypt at rest/off-site. Source images remain in Git; storage objects/SMTP/settings/secrets are not backed up by this archive. Record nonsecret environment settings separately, secrets in an approved secret manager. Inspect for provider-managed schema compatibility before restoration.

Restore rehearsal must use an isolated empty Supabase project, never production. Create it with matching Auth settings, apply reviewed migrations in order, then review the archive's table-data list. Restore only intended auth.users/auth.identities and application table data; do not overwrite managed Auth schema/functions or import old sessions/refresh tokens. Use the provider's [backup/restore migration guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) for the current managed PostgreSQL version and permitted trigger/role handling. A plain schema-wide pg_restore into managed Auth is **not** a supported shortcut. Its reviewed data-list command is:

```powershell
# restoreDataList contains only reviewed TABLE DATA entries for the intended tables.
# Prerequisite: provider-approved handling of triggers/FKs/Auth ownership, per linked guide.
pg_restore --dbname $restoreDatabaseUrl --use-list $restoreDataList --data-only --no-owner --no-acl --single-transaction $backupFile
if ($LASTEXITCODE -ne 0) { throw 'Restore failed; retain archive and investigate.' }
```

If permissions/triggers cause failure, stop and follow the provider's supported procedure; do not disable RLS or grants to force it. Validate row counts, Auth/profile UUID relationships, no orphan enquiry/items, role grants, publication, own-history/RLS denial, admin reports and new email sign-in/recovery. New project signing/refresh configuration may require all users to sign in again. Record actual recovery time and any lost data. This rehearsal has not been executed against managed Supabase in this sprint and remains a production gate.

## Incidents and rollback

For an outage: identify frontend vs API vs database/Auth/SMTP/provider pause; capture safe errors/versions/time; check current provider status and recent deploys. Disable optional analytics first if it causes load; forms fail honestly and never fabricate success. Follow DEPLOYMENT.md to restore the previous Pages/Worker version or old HTML domain mapping under approved incident authority. Keep the old deployment and DNS/email export available.

For credential exposure: revoke/rotate affected keys, terminate sessions through provider controls, restrict affected account, assess database access and contact the owner privately. Preserve minimum necessary audit evidence without copying customer records into issues. For data corruption, stop affected writes, preserve a fresh forensic backup, assess recovery point and require explicit restore approval. Prefer forward migrations for code/schema problems; never drop production tables as rollback. Document cause, timeline, customer impact, recovery result and prevention work.
