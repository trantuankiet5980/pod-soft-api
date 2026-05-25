import { DataSource } from "typeorm";
import * as fs from "fs";
import * as path from "path";
import { config } from "dotenv";

config(); // Load environment variables from .env

async function run() {
  const backupsDir = path.join(process.cwd(), "backups");

  // 1. Check backup file argument
  let backupFile = process.argv[2];

  if (!backupFile) {
    console.log("❌ Error: No backup file specified.");
    if (fs.existsSync(backupsDir)) {
      const files = fs.readdirSync(backupsDir)
        .filter(f => f.startsWith("backup-") && f.endsWith(".json"))
        .sort((a, b) => b.localeCompare(a)); // Sort latest first

      if (files.length > 0) {
        console.log("\nAvailable backups (latest first):");
        files.forEach((f, index) => {
          console.log(`  [${index + 1}] ${f}`);
        });
        console.log(`\n👉 Run: npx ts-node restore-db.ts ${files[0]}`);
      } else {
        console.log("No backup files found in 'backups/' directory.");
      }
    } else {
      console.log("No 'backups/' directory found.");
    }
    process.exit(1);
  }

  const backupFilePath = path.isAbsolute(backupFile) 
    ? backupFile 
    : path.join(backupsDir, backupFile);

  if (!fs.existsSync(backupFilePath)) {
    console.error(`❌ Error: Backup file not found at "${backupFilePath}"`);
    process.exit(1);
  }

  console.log(`📂 Reading backup file: ${path.basename(backupFilePath)}...`);
  let backupData: any;
  try {
    const raw = fs.readFileSync(backupFilePath, "utf8");
    backupData = JSON.parse(raw);
  } catch (err) {
    console.error("❌ Error: Failed to parse backup JSON file.", err);
    process.exit(1);
  }

  const { tables, timestamp } = backupData;
  if (!tables) {
    console.error("❌ Error: Invalid backup format. 'tables' object is missing.");
    process.exit(1);
  }

  console.log(`🕒 Backup Timestamp: ${timestamp}`);
  const tableNames = Object.keys(tables);
  console.log(`📊 Found ${tableNames.length} tables in backup.`);

  if (tableNames.length === 0) {
    console.log("Nothing to restore.");
    process.exit(0);
  }

  // 2. Initialize database connection
  console.log("🔌 Connecting to database...");
  const dataSource = new DataSource({
    type: "postgres",
    url: process.env.DATABASE_URL,
    synchronize: false,
    logging: false,
  });

  try {
    await dataSource.initialize();
    console.log("✅ Connected successfully!");

    await dataSource.transaction(async (manager) => {
      // A. Disable foreign key triggers if possible (requires superuser/owner)
      let triggersDisabled = false;
      try {
        console.log("🔒 Disabling triggers to prevent foreign key violations...");
        for (const tableName of tableNames) {
          await manager.query(`ALTER TABLE "${tableName}" DISABLE TRIGGER ALL;`);
        }
        triggersDisabled = true;
      } catch (err) {
        console.warn("⚠️  Warning: Could not disable system triggers (requires superuser/owner).");
        console.warn("   Will attempt to restore without disabling triggers. If it fails, please run with a superuser.");
      }

      // B. Truncate all tables in one command to handle circular dependencies
      console.log("🧹 Truncating existing tables...");
      const truncateList = tableNames.map(name => `"${name}"`).join(", ");
      await manager.query(`TRUNCATE TABLE ${truncateList} RESTART IDENTITY CASCADE;`);

      // C. Insert data in chunks
      for (const tableName of tableNames) {
        const records = tables[tableName];
        if (!records || records.length === 0) {
          console.log(`  - Table "${tableName}": Empty (skipped)`);
          continue;
        }

        const columns = Object.keys(records[0]);
        const columnsStr = columns.map(c => `"${c}"`).join(", ");
        
        // Chunk inserts to avoid PostgreSQL query parameter limits (65,535 parameters)
        const chunkSize = Math.min(500, Math.floor(60000 / columns.length));
        console.log(`📥 Restoring table "${tableName}" (${records.length} records)...`);

        for (let i = 0; i < records.length; i += chunkSize) {
          const chunk = records.slice(i, i + chunkSize);
          const values: any[] = [];
          const valueRows: string[] = [];
          let paramIndex = 1;

          for (const record of chunk) {
            const rowParams: string[] = [];
            for (const col of columns) {
              rowParams.push(`$${paramIndex++}`);
              values.push(record[col]);
            }
            valueRows.push(`(${rowParams.join(", ")})`);
          }

          const query = `INSERT INTO "${tableName}" (${columnsStr}) VALUES ${valueRows.join(", ")}`;
          await manager.query(query, values);
        }
      }

      // D. Re-enable triggers if we disabled them
      if (triggersDisabled) {
        console.log("🔓 Re-enabling triggers...");
        for (const tableName of tableNames) {
          await manager.query(`ALTER TABLE "${tableName}" ENABLE TRIGGER ALL;`);
        }
      }

      // E. Sync sequences for auto-increment columns
      console.log("🔄 Synchronizing primary key sequences...");
      for (const tableName of tableNames) {
        const records = tables[tableName];
        if (records && records.length > 0 && typeof records[0].id === "number") {
          try {
            await manager.query(`
              SELECT setval(
                pg_get_serial_sequence('"${tableName}"', 'id'), 
                COALESCE(MAX("id"), 1)
              ) FROM "${tableName}";
            `);
          } catch (seqErr) {
            // Silence sequence sync errors for tables that don't use auto-increment sequence on id
          }
        }
      }
    });

    console.log("\n🎉 Database restoration completed successfully!");
  } catch (error) {
    console.error("\n❌ Database restoration failed:", error);
    process.exit(1);
  } finally {
    await dataSource.destroy();
  }
}

run();
