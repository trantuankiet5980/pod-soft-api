const { Client } = require('pg');
const client = new Client({ connectionString: 'postgresql://postgres:password@192.168.1.128:5432/postgres_db_dev' });
async function run() {
  await client.connect();
  try {
    await client.query("ALTER TYPE reports_type_enum ADD VALUE IF NOT EXISTS 'LEAVE';");
    await client.query("ALTER TYPE reports_type_enum ADD VALUE IF NOT EXISTS 'REMOTE';");
    await client.query("ALTER TYPE reports_type_enum ADD VALUE IF NOT EXISTS 'RESIGNATION';");
    console.log('Enum updated successfully');
  } catch (e) {
    console.error(e.message);
  } finally {
    await client.end();
  }
}
run();
