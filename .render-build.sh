#!/bin/bash
# .render-build.sh
cd server
npm install

# Jalankan migrasi (misal: create-tables.js)
if [ "$NODE_ENV" = "production" ]; then
  echo "Running database migrations..."
  node scripts/migrate.js  # ← ganti dengan script migrasimu
fi