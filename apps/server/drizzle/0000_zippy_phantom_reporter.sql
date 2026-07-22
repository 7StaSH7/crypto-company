CREATE TABLE "companies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"safe_address" "bytea" NOT NULL,
	"chain_id" bigint NOT NULL,
	"mode" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "companies_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "companies_chain_id_safe_address_unique" UNIQUE("chain_id","safe_address"),
	CONSTRAINT "companies_safe_address_length" CHECK (octet_length("companies"."safe_address") = 20),
	CONSTRAINT "companies_chain_id_positive" CHECK ("companies"."chain_id" > 0),
	CONSTRAINT "companies_mode" CHECK ("companies"."mode" in ('confirm', 'yolo')),
	CONSTRAINT "companies_status" CHECK ("companies"."status" in ('active', 'paused', 'closed'))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_address" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_owner_address_unique" UNIQUE("owner_address"),
	CONSTRAINT "users_owner_address_length" CHECK (octet_length("users"."owner_address") = 20)
);
--> statement-breakpoint
CREATE TABLE "web_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"session_hash" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "web_sessions_session_hash_unique" UNIQUE("session_hash"),
	CONSTRAINT "web_sessions_session_hash_length" CHECK (octet_length("web_sessions"."session_hash") = 32),
	CONSTRAINT "web_sessions_expires_at_after_created_at" CHECK ("web_sessions"."expires_at" > "web_sessions"."created_at")
);
--> statement-breakpoint
ALTER TABLE "companies" ADD CONSTRAINT "companies_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "web_sessions" ADD CONSTRAINT "web_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;