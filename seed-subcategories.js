// Seed asset subcategories
const { Client } = require('pg');
require('dotenv').config();

async function seed() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  const subcategories = [
    // HARDWARE
    { name: 'Table', type: 'HARDWARE' },
    { name: 'Computer', type: 'HARDWARE' },
    { name: 'Monitor', type: 'HARDWARE' },
    { name: 'Printer', type: 'HARDWARE' },
    { name: 'Laptop', type: 'HARDWARE' },
    { name: 'Phone', type: 'HARDWARE' },
    { name: 'Chair', type: 'HARDWARE' },
    { name: 'Network Equipment', type: 'HARDWARE' },
    // SOFTWARE
    { name: 'Operating System', type: 'SOFTWARE' },
    { name: 'Productivity', type: 'SOFTWARE' },
    { name: 'Design', type: 'SOFTWARE' },
    { name: 'Development', type: 'SOFTWARE' },
    { name: 'Security', type: 'SOFTWARE' },
  ];

  for (const sub of subcategories) {
    const exists = await client.query(
      'SELECT id FROM asset_subcategories WHERE name = $1 AND type = $2',
      [sub.name, sub.type]
    );
    if (exists.rows.length === 0) {
      await client.query(
        'INSERT INTO asset_subcategories (name, type) VALUES ($1, $2)',
        [sub.name, sub.type]
      );
      console.log(`Created: ${sub.type} > ${sub.name}`);
    } else {
      console.log(`Exists: ${sub.type} > ${sub.name}`);
    }
  }

  await client.end();
  console.log('Done!');
}

seed().catch(console.error);
