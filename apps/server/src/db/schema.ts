import { sql } from "drizzle-orm";
import {
	bigint,
	check,
	customType,
	pgTable,
	text,
	timestamp,
	unique,
	uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Uint8Array }>({
	dataType() {
		return "bytea";
	},
});

const timestamps = {
	createdAt: timestamp("created_at", { withTimezone: true })
		.defaultNow()
		.notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.defaultNow()
		.notNull(),
};

export const users = pgTable(
	"users",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		ownerAddress: bytea("owner_address").notNull(),
		...timestamps,
	},
	(table) => [
		unique("users_owner_address_unique").on(table.ownerAddress),
		check(
			"users_owner_address_length",
			sql`octet_length(${table.ownerAddress}) = 20`,
		),
	],
);

export const webSessions = pgTable(
	"web_sessions",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		sessionHash: bytea("session_hash").notNull(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
	},
	(table) => [
		unique("web_sessions_session_hash_unique").on(table.sessionHash),
		check(
			"web_sessions_session_hash_length",
			sql`octet_length(${table.sessionHash}) = 32`,
		),
		check(
			"web_sessions_expires_at_after_created_at",
			sql`${table.expiresAt} > ${table.createdAt}`,
		),
	],
);

export const companies = pgTable(
	"companies",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		safeAddress: bytea("safe_address").notNull(),
		chainId: bigint("chain_id", { mode: "bigint" }).notNull(),
		mode: text("mode").notNull(),
		status: text("status").notNull(),
		...timestamps,
	},
	(table) => [
		unique("companies_user_id_unique").on(table.userId),
		unique("companies_chain_id_safe_address_unique").on(
			table.chainId,
			table.safeAddress,
		),
		check(
			"companies_safe_address_length",
			sql`octet_length(${table.safeAddress}) = 20`,
		),
		check("companies_chain_id_positive", sql`${table.chainId} > 0`),
		check("companies_mode", sql`${table.mode} in ('confirm', 'yolo')`),
		check(
			"companies_status",
			sql`${table.status} in ('active', 'paused', 'closed')`,
		),
	],
);
