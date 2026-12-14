import { env } from "../config/env.js";
import { AppError } from "./AppError.js";

export async function uploadToImgBB(buffer, name = "glamslot") {
  if (!env.imgbbKey) throw new AppError("Image upload is not configured", 500);
  const form = new FormData();
  form.append("image", buffer.toString("base64"));
  form.append("name", name);

  const res = await fetch(`https://api.imgbb.com/1/upload?key=${env.imgbbKey}`, { method: "POST", body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json?.data?.url) throw new AppError("Image upload failed. Please try again.", 502);
  return json.data.url;
}
