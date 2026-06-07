import { inngest } from "../client";

export const logResponse = inngest.createFunction(
  { id: "log-response", retries: 0, triggers: [{ event: "response.created" }] },
  async ({ event, step }) => {
    await step.run("log-payload", () => {
      console.log("[inngest] response.created received", event.data);
      return { ok: true };
    });
  },
);
