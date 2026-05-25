const { Client } = require('pg');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '.env') });

const connectionString = process.env.DATABASE_URL || "postgresql://postgres:password@192.168.1.128:5432/postgres_db";
const tableName = process.argv[2];

if (!tableName) {
  console.log("\n❌ Please provide a table name!");
  console.log("Usage: node show-db-schema.js <table_name>");
  console.log("Example: node show-db-schema.js users\n");
  process.exit(1);
}

const client = new Client({ connectionString });

async function main() {
  await client.connect();
  console.log(`\n======================================================`);
  console.log(`📡 Connected to database successfully!`);
  console.log(`🔍 Inspecting table: "${tableName}"`);
  console.log(`======================================================\n`);

  // Query table columns
  const columnsQuery = `
    SELECT 
      column_name AS "Column", 
      data_type AS "Type", 
      character_maximum_length AS "Max Length", 
      is_nullable AS "Nullable", 
      column_default AS "Default Value"
    FROM 
      information_schema.columns
    WHERE 
      table_name = $1
    ORDER BY 
      ordinal_position;
  `;
  const columnsRes = await client.query(columnsQuery, [tableName]);

  if (columnsRes.rows.length === 0) {
    console.log(`❌ Table "${tableName}" does not exist in the database!`);
    console.log("Please check the table name spelling and try again.\n");
    await client.end();
    return;
  }

  console.log("📋 COLUMNS STRUCTURE:");
  console.table(columnsRes.rows);

  // Query table constraints (PK, FK, Unique)
  const constraintsQuery = `
    SELECT DISTINCT
      tc.constraint_name AS "Constraint Name", 
      tc.constraint_type AS "Constraint Type", 
      kcu.column_name AS "Column"
    FROM 
      information_schema.table_constraints AS tc 
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
    WHERE 
      tc.table_name = $1;
  `;
  const constraintsRes = await client.query(constraintsQuery, [tableName]);

  if (constraintsRes.rows.length > 0) {
    console.log("\n🔐 TABLE CONSTRAINTS:");
    console.table(constraintsRes.rows);
  } else {
    console.log("\nℹ️ No constraints found for this table.");
  }

  // Query table indexes
  const indexesQuery = `
    SELECT
      schemaname AS "Schema",
      indexname AS "Index Name",
      indexdef AS "Definition"
    FROM
      pg_indexes
    WHERE
      tablename = $1;
  `;
  const indexesRes = await client.query(indexesQuery, [tableName]);

  if (indexesRes.rows.length > 0) {
    console.log("\n⚡ TABLE INDEXES:");
    console.table(indexesRes.rows);
  }

  console.log("\n======================================================\n");
  await client.end();
}

main().catch(err => {
  console.error("❌ Error connecting or querying database:", err.message);
  process.exit(1);
});
