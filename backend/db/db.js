import pg from "pg";
import { readFileSync } from "node:fs";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    ca: readFileSync(new URL("./prod-ca-2021.crt", import.meta.url)),
  },
});

export default pool;
