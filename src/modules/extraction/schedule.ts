import { after } from "next/server";
import { memory } from "../../infrastructure/memory/runtime";
import { runQueue } from "./process";
// Best effort by design: both queued data and work disappear on a process restart.
export function scheduleProcessing() {
  after(async () => {
    const runtime = memory();
    const job = runtime.queue.catch(() => {}).then(() => runQueue());
    runtime.queue = job;
    await job;
  });
}
