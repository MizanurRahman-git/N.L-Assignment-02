import app from "./app";

import { initDB } from "./config/db";
import config from "./config/env";

const port = config.port || 8000;

const main = () => {
  try {
    initDB();
    app.listen(port, () => {
      console.log(`Server Running with ${port} port...`);
    });
  } catch (error) {
    console.error("Failed to connect Server...", error);
  }
};

main();
