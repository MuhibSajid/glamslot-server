import { assertEnv, env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { Appointment } from "./models/Appointment.js";
import { Transaction } from "./models/Transaction.js";
import { Service } from "./models/Service.js";

assertEnv();
const app = createApp();

connectDB()
  .then(async () => {
    await Promise.all([Appointment.syncIndexes(), Transaction.syncIndexes(), Service.syncIndexes()]);
    app.listen(env.port, () => console.log(`GlamSlot API running on port ${env.port}`));
  })
  .catch((err) => {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  });

export default app;
