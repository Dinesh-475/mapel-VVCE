DROP TABLE IF EXISTS core_audit_log;
DROP TABLE IF EXISTS core_consents;
DROP TABLE IF EXISTS core_links;
ALTER TABLE core_activity_events DROP COLUMN at;
ALTER TABLE core_activity_events DROP COLUMN meta_json;
ALTER TABLE core_activity_events DROP COLUMN correct;
ALTER TABLE core_activity_events DROP COLUMN duration_ms;
ALTER TABLE core_activity_events DROP COLUMN feature;
ALTER TABLE core_users DROP COLUMN role;
