SELECT current_user, current_database();
SELECT count(*) AS table_count FROM information_schema.tables WHERE table_schema='public';
