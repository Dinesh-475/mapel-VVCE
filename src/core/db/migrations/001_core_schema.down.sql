-- DOWN migration for core schema (drop order respects FK constraints)
DROP TABLE IF EXISTS core_preferences;
DROP TABLE IF EXISTS core_accessibility_profiles;
DROP TABLE IF EXISTS core_sessions;
DROP TABLE IF EXISTS core_users;
DROP TABLE IF EXISTS _maple_migrations;
