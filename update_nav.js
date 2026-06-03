const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://postgres:password@192.168.1.143:5432/postgres_db_dev'
});

async function run() {
  await client.connect();
  const res = await client.query("SELECT * FROM nav_items WHERE key = 'settings'");
  console.log(JSON.stringify(res.rows, null, 2));
  
  if (res.rows.length > 0) {
    const settings = res.rows[0];
    let subItems = settings.subItems || [];
    
    // Check if it already exists
    if (!subItems.find(s => s.href === '/manager/settings/request-voucher-config')) {
      subItems.push({
        label: 'Request & Voucher Config',
        href: '/manager/settings/request-voucher-config',
        feature: 'navigation'
      });
      
      await client.query("UPDATE nav_items SET \"subItems\" = $1 WHERE key = 'settings'", [JSON.stringify(subItems)]);
      console.log('Successfully added to nav_items');
    } else {
      console.log('Already exists');
    }
  }
  await client.end();
}

run().catch(console.error);
