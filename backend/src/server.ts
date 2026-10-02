import { app } from "./app";
import { env } from "./lib/env";

app.listen(env.PORT, () => {
  console.log(`Gomnitech LMS API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});
