import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateNavItemsTable20260523114021 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "nav_items" ("id" SERIAL NOT NULL, "key" character varying NOT NULL, "label" character varying NOT NULL, "href" character varying NOT NULL, "icon" character varying NOT NULL, "view" character varying NOT NULL, "subItems" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_key" UNIQUE ("key"), CONSTRAINT "PK_nav_items" PRIMARY KEY ("id"))`);
        
        const managerItems = [
            { key: 'dashboard', label: 'Dashboard', href: '/manager/dashboard', icon: 'LayoutDashboard', view: 'manager', subItems: null },
            { key: 'operations', label: 'Operations Center', href: '/manager/operations', icon: 'ShieldCheck', view: 'manager', subItems: JSON.stringify([{ label: 'Trello', href: '/manager/operations/trello' }, { label: 'Team', href: '/manager/operations/team' }]) },
            { key: 'orders', label: 'Orders', href: '/manager/orders', icon: 'Package', view: 'manager', subItems: null },
            { key: 'pnl', label: 'P&L', href: '/manager/pnl', icon: 'DollarSign', view: 'manager', subItems: null },
            { key: 'cashflow', label: 'Cash Flow', href: '/manager/cashflow', icon: 'Wallet', view: 'manager', subItems: null },
            { key: 'settings', label: 'Settings', href: '/manager/settings', icon: 'Settings', view: 'manager', subItems: null }
        ];
        
        const employeeItems = [
            { key: 'orders-config', label: 'Orders Config', href: '/staff/orders-config', icon: 'ShoppingCart', view: 'employee', subItems: null },
            { key: 'cost-center', label: 'Cost Center', href: '/staff/cost-center', icon: 'Upload', view: 'employee', subItems: null },
            { key: 'pnl-config', label: 'P&L Config', href: '/staff/pnl-config', icon: 'DollarSign', view: 'employee', subItems: null },
            { key: 'transactions', label: 'Transactions', href: '/staff/transactions', icon: 'ReceiptLong', view: 'employee', subItems: null },
            { key: 'my-account', label: 'My Account', href: '/staff/my-account', icon: 'Settings', view: 'employee', subItems: null }
        ];
        
        const allItems = [...managerItems, ...employeeItems];
        for (const item of allItems) {
            await queryRunner.query(
                `INSERT INTO "nav_items" ("key", "label", "href", "icon", "view", "subItems") VALUES ($1, $2, $3, $4, $5, $6)`,
                [item.key, item.label, item.href, item.icon, item.view, item.subItems]
            );
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "nav_items"`);
    }
}

