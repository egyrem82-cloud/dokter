#!/bin/bash
# setup-db.sh - Database initialization script untuk Dyraadoc

echo "🔧 Setting up Dyraadoc database..."

# Check if PostgreSQL is available
if ! command -v psql &> /dev/null; then
    echo "❌ PostgreSQL not found. Please install PostgreSQL first."
    exit 1
fi

# Get database credentials from .env
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-dyraadoc-klinik}
DB_USER=${DB_USER:-postgres}
DB_PASSWORD=${DB_PASSWORD:-postgrest}

echo "📚 Creating database: $DB_NAME"
PGPASSWORD=$DB_PASSWORD createdb -h $DB_HOST -p $DB_PORT -U $DB_USER $DB_NAME 2>/dev/null || echo "⚠️  Database already exists"

echo "🔄 Running migrations..."
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f database.sql

echo "✅ Database setup complete!"
echo "🎯 You can now start the server with: npm start"
