import { buildApp, SERVICE_NAME, SERVICE_VERSION } from "./app.js";
import { loadConfig } from "./config.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const app = await buildApp(config);

  const shutdown = async (signal: NodeJS.Signals) => {
    app.log.info({ signal }, "Shutting down API");
    try {
      await app.close();
      process.exit(0);
    } catch (error) {
      app.log.error({ err: error }, "Failed to shut down cleanly");
      process.exit(1);
    }
  };

  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));

  try {
    await app.listen({ port: config.port, host: config.host });
    app.log.info(
      { service: SERVICE_NAME, version: SERVICE_VERSION, port: config.port },
      "LifeCost API listening",
    );
  } catch (error) {
    app.log.error({ err: error }, "Failed to start API");
    process.exit(1);
  }
}

void main();
