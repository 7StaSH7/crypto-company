import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createFetchHandler } from "./server";

let directory: string;
let clientDirectory: string;

beforeEach(async () => {
	directory = await mkdtemp(join(tmpdir(), "crypto-company-web-"));
	clientDirectory = join(directory, "client");
	await mkdir(join(clientDirectory, "assets"), { recursive: true });
	await writeFile(
		join(clientDirectory, "assets", "app.js"),
		"console.log('app')",
	);
	await writeFile(join(directory, "secret.txt"), "secret");
});

afterEach(async () => {
	await rm(directory, { force: true, recursive: true });
});

test("serves client assets and falls back safely to SSR", async () => {
	const fetch = createFetchHandler(
		clientDirectory,
		() => new Response("ssr", { status: 404 }),
	);

	const asset = await fetch(new Request("http://example.test/assets/app.js"));
	const traversal = await fetch(
		new Request("http://example.test/assets%2f..%2f..%2fsecret.txt"),
	);
	const route = await fetch(new Request("http://example.test/dashboard"));
	const traversalBody = await traversal.text();

	expect(await asset.text()).toBe("console.log('app')");
	expect(traversal.status).toBe(404);
	expect(traversalBody).toBe("ssr");
	expect(traversalBody).not.toContain("secret");
	expect(await route.text()).toBe("ssr");
});
