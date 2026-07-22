import { Elysia } from "elysia";

export const app = new Elysia().get("/health/live", () => ({ status: "ok" }));
