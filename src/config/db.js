import mongoose from "mongoose";
import { env } from "./env.js";

let connecting;

// Reuses one connection (also safe for serverless cold starts).
export function connectDB() {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose.connection);
  if (!connecting) {
    connecting = mongoose
      .connect(env.mongoUri, { dbName: env.dbName })
      .then(() => mongoose.connection)
      .catch((err) => {
        connecting = null;
        throw err;
      });
  }
  return connecting;
}

export const getDb = () => mongoose.connection.getClient().db(env.dbName);
