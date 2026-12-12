import http from "node:http";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/db.js";
import { createApp } from "./app.js";
import { createSocketServer } from "./socket.js";
import { seedDatabase } from "./seed/seedData.js";

async function start() {
  await connectDatabase(env.mongodbUri);
  console.log(`Connected to MongoDB at ${env.mongodbUri}`);

  if (env.autoSeed) {
    const result = await seedDatabase();
    if (result.seeded) {
      console.log("Seeded initial CampusFind demo data into MongoDB.");
    }
  }

  const app = createApp();
  const httpServer = http.createServer(app);
  const io = createSocketServer(httpServer);
  app.set("io", io);

  httpServer.listen(env.port, () => {
    console.log(`CampusFind API + Socket.IO listening on http://localhost:${env.port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start CampusFind server:", error);
  process.exit(1);
});
