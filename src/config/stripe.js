import Stripe from "stripe";
import { env } from "./env.js";

export const CURRENCY = "usd";

let client;
export function getStripe() {
  if (!env.stripeSecretKey) throw new Error("STRIPE_SECRET_KEY is not configured");
  return (client ??= new Stripe(env.stripeSecretKey));
}
