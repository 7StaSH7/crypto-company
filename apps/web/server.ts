import { fileURLToPath } from "node:url";
import { isAbsolute, relative, resolve } from "node:path";

type FetchHandler = (request: Request) => Response | Promise<Response>;

export function createFetchHandler(clientDirectory: string, ssr: FetchHandler) {
	const clientRoot = resolve(clientDirectory);

	return async (request: Request) => {
		let pathname: string;
		try {
			pathname = decodeURIComponent(new URL(request.url).pathname);
		} catch {
			return ssr(request);
		}

		const filePath = resolve(clientRoot, `.${pathname}`);
		const pathFromRoot = relative(clientRoot, filePath);
		if (
			pathname.includes("\0") ||
			pathFromRoot.startsWith("..") ||
			isAbsolute(pathFromRoot)
		) {
			return ssr(request);
		}

		// ponytail: serve on demand; add optimization/preloading only after profiling.
		const file = Bun.file(filePath);
		return (await file.exists()) ? new Response(file) : ssr(request);
	};
}

function port() {
	const value = process.env.PORT;
	if (value === undefined) return 3000;

	const result = Number(value);
	if (!Number.isInteger(result) || result < 1 || result > 65_535) {
		throw new Error("PORT must be an integer between 1 and 65535");
	}
	return result;
}

if (import.meta.main) {
	const module = await import(
		new URL("./dist/server/server.js", import.meta.url).href
	);
	const fetch = module.default.fetch as FetchHandler;
	Bun.serve({
		fetch: createFetchHandler(
			fileURLToPath(new URL("./dist/client", import.meta.url)),
			fetch,
		),
		port: port(),
	});
}
