
> backend@1.0.0 typeorm
> typeorm-ts-node-commonjs schema:log -d src/database/data-source.ts

----------------------------------------------------------------
-- Schema synchronization will execute following sql queries (1):
----------------------------------------------------------------
ALTER TABLE "user_layout_configs" ALTER COLUMN "layout" SET DEFAULT '[]'::jsonb;
