# Supabase stays free: what leaves the database is counted

Owner, 30.12.2026: Supabase wrote that an account is full; keep it working, stable and free.

- **The narrow limit is traffic, not size.** The free plan gives 5 GB of egress a month for all projects together, and 500 MB per database (344 MB that day). Past the grace period every request is answered 402, on all projects.
- **A big store file is asked for its etag first.** `lib/master/durable.ts` holds files from 16,000 characters up and downloads the body only when it changed. It is still the store's own answer, so compare-and-swap stays safe. A save returns the etag, never the body.
- **Every writer of `worker_fanlife_files` changes `etag`**, SQL by hand included; otherwise a running server keeps its older copy.
- New code never polls a body. Select the columns you use, and page a prefix instead of reading file by file.
