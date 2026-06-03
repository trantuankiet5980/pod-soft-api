import { Client } from 'pg';

const url = 'postgresql://postgres:password@192.168.1.128:5432/postgres_db_dev';
const client = new Client({ connectionString: url });

async function run() {
  try {
    await client.connect();
    
    // Insert for Manager
    await client.query(`
      INSERT INTO nav_items (key, label, href, icon, view, "subItems", position, created_at, updated_at)
      VALUES (
        'hrm', 'HRM (Admin)', '/manager/hrm', 'Users', 'manager', 
        '[{"label": "Leave Types", "href": "/manager/hrm/leave-types"}, {"label": "Finance Doc Types", "href": "/manager/hrm/finance-document-types"}]',
        99, NOW(), NOW()
      ) ON CONFLICT (key) DO UPDATE SET "subItems" = EXCLUDED."subItems";
    `);

    // Insert for Employee
    await client.query(`
      INSERT INTO nav_items (key, label, href, icon, view, "subItems", position, created_at, updated_at)
      VALUES (
        'my-hrm', 'My HRM', '/staff/hrm', 'Users', 'employee', 
        '[{"label": "My Reports", "href": "/staff/hrm/reports"}, {"label": "My Finance Docs", "href": "/staff/hrm/finance-documents"}]',
        99, NOW(), NOW()
      ) ON CONFLICT (key) DO UPDATE SET "subItems" = EXCLUDED."subItems";
    `);

    console.log('Seeded nav items!');
  } catch (err) {
    console.error(err);
  } finally {
    await client.end();
  }
}
run();
