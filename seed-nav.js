require('dotenv').config();
const { Client } = require('pg');

async function run() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });
  await client.connect();
  
  try {
    // Check if Printing Houses already exists
    const res = await client.query("SELECT * FROM nav_items WHERE key = 'printing-houses'");
    if (res.rows.length === 0) {
      await client.query(`
        INSERT INTO nav_items (key, label, icon, href, view, position, created_at, updated_at) 
        VALUES ('printing-houses', 'Printing Houses', 'Briefcase', '/printing-houses', 'manager', 10, now(), now())
      `);
      console.log('Nav item inserted');
    } else {
      console.log('Nav item already exists');
    }
  } catch (err) {
    console.error('Failed', err);
  } finally {
    await client.end();
  }
}

run();
