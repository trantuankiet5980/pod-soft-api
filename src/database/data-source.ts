import { DataSource } from "typeorm";
import { config } from "dotenv";
import { join } from "path";

config(); // load .env

export default new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL,
  entities: [join(__dirname, "../**/*.entity{.ts,.js}")],
  migrations: [join(__dirname, "../database/migrations/!(*.spec){.ts,.js}")],
  synchronize: false,
  logging: process.env.NODE_ENV === "development",
});
