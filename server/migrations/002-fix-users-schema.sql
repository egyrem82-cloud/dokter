-- Migration: Fix users table schema
-- Drop existing constraints and recreate table

-- Drop foreign keys first
ALTER TABLE IF EXISTS chat_history DROP CONSTRAINT IF EXISTS chat_history_user_id_fkey;
ALTER TABLE IF EXISTS antrean DROP CONSTRAINT IF EXISTS antrean_user_id_fkey;
ALTER TABLE IF EXISTS chat_messages DROP CONSTRAINT IF EXISTS chat_messages_user_id_fkey;

-- Drop existing users table
DROP TABLE IF EXISTS users CASCADE;

-- Recreate users table with correct schema
CREATE TABLE users (
  id VARCHAR(50) PRIMARY KEY,
  username VARCHAR(50) UNIQUE,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nama_lengkap VARCHAR(100) NOT NULL,
  no_hp VARCHAR(20),
  alamat TEXT,
  role VARCHAR(20) DEFAULT 'user',
  foto_profile VARCHAR(255),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP
);

-- Recreate indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);

-- Recreate foreign keys
ALTER TABLE antrean 
  ADD CONSTRAINT antrean_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE chat_history 
  ADD CONSTRAINT chat_history_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id);

ALTER TABLE chat_messages 
  ADD CONSTRAINT chat_messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id);

COMMIT;
