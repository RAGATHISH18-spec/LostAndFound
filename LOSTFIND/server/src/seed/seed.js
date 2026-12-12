import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { seedDatabase } from "./seedData.js";

const reset = process.argv.includes("--reset");

try {
  await connectDatabase(env.mongodbUri);
  const result = await seedDatabase({ reset });
  console.log(
    result.seeded
      ? "MongoDB seeded with CampusFind demo data."
      : `Seed skipped: ${result.reason}. Pass --reset to overwrite.`
  );
} catch (error) {
  console.error("Failed to seed database:", error);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
