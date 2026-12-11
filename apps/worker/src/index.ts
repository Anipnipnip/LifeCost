import { randomUUID } from "node:crypto";
import { z } from "zod";

const workerEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  WORKER_MODE: z.enum(["once", "daemon"]).default("once"),
  WORKER_INTERVAL_MS: z.coerce.number().int().min(1000).default(60_000),
});

export interface WorkerConfig {
  environment: "development" | "test" | "production";
  mode: "once" | "daemon";
  intervalMs: number;
}

export function loadWorkerConfig(
  env: NodeJS.ProcessEnv = process.env,
): WorkerConfig {
  const parsed = workerEnvSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid worker configuration: ${issues}`);
  }
  return {
    environment: parsed.data.NODE_ENV,
    mode: parsed.data.WORKER_MODE,
    intervalMs: parsed.data.WORKER_INTERVAL_MS,
  };
}

export interface WorkerJob {
  id: string;
  name: string;
  run(runId: string): Promise<void>;
}

export interface WorkerRunSummary {
  runId: string;
  completed: number;
  failed: number;
}

export class WorkerRegistry {
  private jobs: WorkerJob[] = [];

  register(job: WorkerJob): void {
    this.jobs.push(job);
  }

  async runAllOnce(
    log: (event: Record<string, unknown>) => void = (event) =>
      console.log(JSON.stringify(event)),
  ): Promise<WorkerRunSummary> {
    const runId = randomUUID();
    let completed = 0;
    let failed = 0;

    log({
      level: "info",
      service: "lifecost-worker",
      runId,
      msg: "Worker run started",
      jobCount: this.jobs.length,
    });

    for (const job of this.jobs) {
      try {
        await job.run(runId);
        completed += 1;
        log({
          level: "info",
          service: "lifecost-worker",
          runId,
          jobId: job.id,
          msg: "Job completed",
        });
      } catch (error) {
        failed += 1;
        log({
          level: "error",
          service: "lifecost-worker",
          runId,
          jobId: job.id,
          msg: "Job failed",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    log({
      level: "info",
      service: "lifecost-worker",
      runId,
      completed,
      failed,
      msg: "Worker run finished",
    });
    return { runId, completed, failed };
  }
}

export function createDefaultRegistry(): WorkerRegistry {
  const registry = new WorkerRegistry();
  registry.register({
    id: "sample-ingestion",
    name: "Sample Data Ingestion",
    async run(runId: string) {
      console.log(
        JSON.stringify({
          level: "info",
          service: "lifecost-worker",
          runId,
          msg: "Sample ingestion started: validating sample observations...",
        }),
      );
      // Simulate validation + staging push
      await new Promise((resolve) => setTimeout(resolve, 500));
      console.log(
        JSON.stringify({
          level: "info",
          service: "lifecost-worker",
          runId,
          msg: "Sample ingestion complete: 0 observations published (missing data)",
        }),
      );
    },
  });
  return registry;
}

async function main(): Promise<void> {
  const config = loadWorkerConfig();
  const registry = createDefaultRegistry();

  if (config.mode === "once") {
    const summary = await registry.runAllOnce();
    process.exit(summary.failed > 0 ? 1 : 0);
  }

  let stopping = false;
  const shutdown = (signal: NodeJS.Signals) => {
    if (stopping) return;
    stopping = true;
    clearInterval(timer);
    console.log(
      JSON.stringify({
        level: "info",
        service: "lifecost-worker",
        signal,
        msg: "Worker shutting down",
      }),
    );
    process.exit(0);
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));

  await registry.runAllOnce();
  const timer = setInterval(() => {
    if (!stopping) {
      void registry.runAllOnce();
    }
  }, config.intervalMs);
}

if (process.env.NODE_ENV !== "test") {
  void main();
}
