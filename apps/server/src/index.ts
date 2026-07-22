import { app } from "./app";

export function parsePort(value: string | undefined) {
	if (value === undefined) return 3001;

	const port = Number(value);
	if (!Number.isInteger(port) || port < 1 || port > 65_535) {
		throw new Error("PORT must be an integer between 1 and 65535");
	}
	return port;
}

if (import.meta.main) {
	app.listen(parsePort(process.env.PORT));
}
