-- Run once in Supabase SQL Editor after enabling the Cron integration.
-- Cron runs as postgres; no service secret or browser endpoint is needed.
select cron.schedule('finez-cutoffs','* * * * *','select private.run_statement_job()');
-- Inspect execution evidence:
-- select * from cron.job_run_details order by start_time desc limit 10;
