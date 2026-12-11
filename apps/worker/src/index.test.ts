import { describe, expect, it } from "vitest";
import {
  createDefaultRegistry,
  loadWorkerConfig,
  WorkerRegistry,
} from "./index.js";

describe("Worker", () => {
  it("loads default config in once mode", () => {
    const config = loadWorkerConfig({ NODE_ENV: "test" });
    expect(config.mode).toBe("once");
    expect(config.intervalMs).toBe(60_000);
  });

  it("isolates job failures so unrelated jobs still run", async () => {
    const registry = new WorkerRegistry();
    let secondRan = false;

    registry.register({
      id: "failing-job",
      name: "Failing Job",
      async run() {
        throw new Error("Simulated failure");
      },
    });

    registry.register({
      id: "healthy-job",
      name: "Healthy Job",
      async run() {
        secondRan = true;
      },
    });

    const summary = await registry.runAllOnce(() => {});
    expect(secondRan).toBe(true);
    expect(summary.completed).toBe(1);
    expect(summary.failed).toBe(1);
  });

  it("runs default heartbeat registry cleanly", async () => {
    const registry = createDefaultRegistry();
    const summary = await registry.runAllOnce(() => {});
    expect(summary.completed).toBe(1);
    expect(summary.failed).toBe(0);
  });
});
