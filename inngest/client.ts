import { Inngest } from "inngest";

export type ResponseCreatedData = {
  response_id: string;
  form_id: string;
  form_version: number;
};

export type AggregateRequestedData = {
  form_id: string;
};

export const inngest = new Inngest({ id: "formflow" });
