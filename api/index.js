// Точка входа Vercel. Все /api/* приходят сюда через rewrite из vercel.json.
import { createHandler } from "../server/http.js";

const handle = createHandler();
export default function handler(req, res) {
  const url = new URL(req.url, "http://x");
  const route = url.searchParams.get("route");
  return handle(req, res, route === null ? url.pathname : "/api/" + route);
}
