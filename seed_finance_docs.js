const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://postgres:password@192.168.1.143:5432/postgres_db_dev'
});

async function run() {
  await client.connect();

  const financeTypes = [
    { code: 'ADVANCE_PROPOSAL', name: 'Advance Proposal', category: 'REQUEST', base_kind: 'ADVANCE_REQUEST' },
    { code: 'SALARY_ADVANCE_PROPOSAL', name: 'Salary Advance Proposal', category: 'REQUEST', base_kind: 'SALARY_ADVANCE_REQUEST' },
    { code: 'REIMBURSEMENT_PROPOSAL', name: 'Reimbursement Proposal', category: 'REQUEST', base_kind: 'REIMBURSEMENT_REQUEST' },
    { code: 'PAYMENT_PROPOSAL', name: 'Payment Proposal', category: 'REQUEST', base_kind: 'PAYMENT_REQUEST' },
    { code: 'RECEIPT_PROPOSAL', name: 'Receipt Proposal', category: 'REQUEST', base_kind: 'RECEIPT_REQUEST' },
    { code: 'PAYMENT_VOUCHER', name: 'Payment Voucher', category: 'VOUCHER', base_kind: 'PAYMENT_VOUCHER' },
    { code: 'RECEIPT_VOUCHER', name: 'Receipt Voucher', category: 'VOUCHER', base_kind: 'RECEIPT_VOUCHER' },
  ];

  for (const t of financeTypes) {
    const check = await client.query('SELECT id FROM finance_document_types WHERE code = $1', [t.code]);
    if (check.rows.length === 0) {
      await client.query(`
        INSERT INTO finance_document_types 
        (code, catalog_code, name, description, category, base_kind, creator_roles, required_approval_count, is_active, created_at, updated_at) 
        VALUES ($1, $1, $2, $3, $4, $5, '[]', 1, true, NOW(), NOW())
      `, [t.code, t.name, '', t.category, t.base_kind]);
      console.log('Inserted ' + t.code);
    }
  }

  await client.end();
}

run().catch(console.error);
