ALTER TABLE core_activity_events ADD COLUMN event_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_core_activity_event_id ON core_activity_events(event_id) WHERE event_id IS NOT NULL;
