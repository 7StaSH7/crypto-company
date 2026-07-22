import { expect, test } from "bun:test";

import { app } from "./app";
import { parsePort } from "./index";

test("GET /health/live returns the fixed live status", async () => {
	const response = await app.handle(
		new Request("http://localhost/health/live"),
	);

	expect(response.status).toBe(200);
	expect(response.headers.get("content-type")).toContain("application/json");
	expect(await response.json()).toEqual({ status: "ok" });
});

test("parsePort defaults only when PORT is undefined", () => {
	expect(parsePort(undefined)).toBe(3001);
	expect(parsePort("3002")).toBe(3002);
});

test.each([
	"3001.5",
	"0",
	"65536",
	"not-a-number",
])("parsePort rejects invalid PORT %s", (value) => {
	expect(() => parsePort(value)).toThrow();
});
