import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { env } from "../config/env.js";
import { getDb } from "../config/db.js";

const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;

let authInstance;

// Must be called after connectDB() so the MongoDB client exists.
export function getAuth() {
  if (authInstance) return authInstance;

  const db = getDb();
  const crossSite = env.isProd; // client and server live on different domains in production

  authInstance = betterAuth({
    appName: "GlamSlot",
    baseURL: env.authUrl,
    secret: env.authSecret,
    trustedOrigins: [env.clientUrl],
    database: mongodbAdapter(db, { client: db.client }),

    user: {
      modelName: "users",
      additionalFields: {
        // input:false => can never be set from a sign-up/update request body
        role: { type: "string", required: false, defaultValue: "customer", input: false },
        isBlocked: { type: "boolean", required: false, defaultValue: false, input: false },
        phone: { type: "string", required: false, input: false }, // edited only via PATCH /api/users/me
      },
    },

    emailAndPassword: { enabled: true, minPasswordLength: 6, autoSignIn: true },

    socialProviders:
      env.googleClientId && env.googleClientSecret
        ? { google: { clientId: env.googleClientId, clientSecret: env.googleClientSecret } }
        : {},

    plugins: [
      jwt({
        jwt: {
          issuer: env.authUrl,
          audience: env.authUrl,
          expirationTime: "1h",
          definePayload: ({ user }) => ({ id: user.id, email: user.email }),
        },
      }),
    ],

    advanced: {
      defaultCookieAttributes: crossSite
        ? { sameSite: "none", secure: true, httpOnly: true }
        : { sameSite: "lax", httpOnly: true },
    },

    hooks: {
      // Password policy: >= 6 chars, at least one upper and one lower case letter
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/sign-up/email") {
          const password = ctx.body?.password || "";
          if (!PASSWORD_RULE.test(password)) {
            throw new APIError("BAD_REQUEST", {
              message: "Password must be at least 6 characters with one uppercase and one lowercase letter",
            });
          }
        }
      }),
    },

    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const user = await db.collection("users").findOne({ _id: toObjectId(session.userId) });
            if (user?.isBlocked) {
              throw new APIError("FORBIDDEN", { message: "Your account has been blocked. Contact the salon." });
            }
            return { data: session };
          },
        },
      },
    },
  });

  return authInstance;
}

import { ObjectId } from "mongodb";
function toObjectId(id) {
  return ObjectId.isValid(id) ? new ObjectId(id) : id;
}
