-- Migration: Add chat_history table for consultation tracking
-- Run: psql -U postgres -d dyraadoc-klinik -f migrations/001-add-chat-history.sql

-- Step 1: Create chat_history table if not exists
CREATE TABLE IF NOT EXISTS chat_history (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id INTEGER NOT NULL REFERENCES doctors(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Step 2: Drop old chat_messages and recreate with chat_id
-- This assumes chat_messages is empty or we're okay to recreate it
DO $$
BEGIN
  -- Check if chat_id column exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'chat_messages' AND column_name = 'chat_id'
  ) THEN
    -- Backup existing data first
    CREATE TABLE IF NOT EXISTS chat_messages_backup AS SELECT * FROM chat_messages;
    
    -- Drop old table
    DROP TABLE IF EXISTS chat_messages CASCADE;
    
    -- Create new table with chat_id reference
    CREATE TABLE chat_messages (
      id SERIAL PRIMARY KEY,
      chat_id INTEGER REFERENCES chat_history(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id),
      doctor_id INTEGER REFERENCES doctors(id),
      message TEXT NOT NULL,
      sender VARCHAR(20),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    
    RAISE NOTICE 'chat_messages recreated with chat_id foreign key';
  END IF;
END $$;

-- Step 3: Create indexes
CREATE INDEX IF NOT EXISTS idx_chat_history_user_id ON chat_history(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_chat_id ON chat_messages(chat_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON chat_messages(user_id);

-- Step 4: Verify
SELECT 
  table_name,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name IN ('chat_history', 'chat_messages')
ORDER BY table_name, ordinal_position;

COMMIT;
