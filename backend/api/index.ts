// Vercel serverless entry point. `src/server.ts` (app.listen) is for a
// persistent process and is NOT used here — Vercel calls this file's default
// export as a request handler per invocation. An Express app is itself a
// valid (req, res) => void handler, so no adapter is needed.
//
// vercel.json rewrites every path to this one function; Express does its own
// internal routing from there exactly as it does locally.
import { app } from "../src/app";

export default app;
