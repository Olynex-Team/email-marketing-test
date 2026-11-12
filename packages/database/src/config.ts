import path from "path";
import fs from "fs";
import dotenv from "dotenv";

function findEnvFile(startDir: string, fileName: string): string | null {
  let dir = startDir;
  while (true) {
    const filePath = path.join(dir, fileName);
    if (fs.existsSync(filePath)) {
      return filePath;
    }
    const parentDir = path.dirname(dir);
    if (parentDir === dir) {
      break;
    }
    dir = parentDir;
  }
  return null;
}

// Find and load .env.local or .env starting from current file directory
const envLocalPath = findEnvFile(__dirname, ".env.local") || path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
} else {
  const envPath = findEnvFile(__dirname, ".env") || path.resolve(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

export const ENV = {
  databaseUrl: process.env.DATABASE_URL,
  directURL: process.env.DIRECT_URL,
  node_env: process.env.NODE_ENV,
  server_port: process.env.SERVER_PORT,
  better_auth_url: process.env.BETTER_AUTH_URL,
  better_auth_secret: process.env.BETTER_AUTH_SECRET,
  client_url: process.env.CLIENT_URL || "http://localhost:3000",
};
