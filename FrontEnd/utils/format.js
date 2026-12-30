// FrontEnd/utils/format.js — small formatting helpers shared across screens.
import { API_URL } from "../services/api";

export function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const m    = Math.floor(diff / 60000);
  if (m < 1)  return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7)  return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function getInitials(name = "") {
  return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2) || "?";
}

/**
 * The address an <Image> can load for a stored profile photo.
 *   • "uploads/avatars/x.jpg" (local disk) → served by the API at /uploads
 *   • an R2/S3 storage URL → that bucket is private, so it goes through the
 *     API's /media/avatars route instead (see BackEnd/middleware/upload.js)
 *   • any other full URL → used as it is
 * The one place photo links are built — screens call this rather than
 * gluing API_URL onto the path, which broke full URLs.
 */
export function avatarUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) {
    const file = path.match(/\/avatars\/([^/?#]+)$/)?.[1];
    if (file && /r2\.cloudflarestorage\.com|amazonaws\.com|\/\/[^/]*s3[.-]/i.test(path)) {
      return `${API_URL}/media/avatars/${file}`;
    }
    return path;
  }
  return `${API_URL}/${path.replace(/^\/+/, "")}`;
}
