-- Extended accessibility profile columns for DyslexiAide & Screening personalisation.
ALTER TABLE core_accessibility_profiles ADD COLUMN font_family TEXT NOT NULL DEFAULT 'sans';
ALTER TABLE core_accessibility_profiles ADD COLUMN letter_spacing REAL NOT NULL DEFAULT 0;
ALTER TABLE core_accessibility_profiles ADD COLUMN line_height REAL NOT NULL DEFAULT 1.6;
ALTER TABLE core_accessibility_profiles ADD COLUMN text_scale REAL NOT NULL DEFAULT 1.0;
ALTER TABLE core_accessibility_profiles ADD COLUMN overlay_tint TEXT NOT NULL DEFAULT 'default';
ALTER TABLE core_accessibility_profiles ADD COLUMN bg_color TEXT;
ALTER TABLE core_accessibility_profiles ADD COLUMN text_color TEXT;
ALTER TABLE core_accessibility_profiles ADD COLUMN reading_ruler INTEGER NOT NULL DEFAULT 0;
ALTER TABLE core_accessibility_profiles ADD COLUMN tts_highlight INTEGER NOT NULL DEFAULT 0;
ALTER TABLE core_accessibility_profiles ADD COLUMN reduced_motion INTEGER NOT NULL DEFAULT 0;
ALTER TABLE core_accessibility_profiles ADD COLUMN enabled_modules_json TEXT NOT NULL DEFAULT '{}';
