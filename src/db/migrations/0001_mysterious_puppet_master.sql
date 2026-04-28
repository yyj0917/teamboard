CREATE TABLE "google_sync_tokens" (
	"user_id" uuid NOT NULL,
	"calendar_id" text DEFAULT 'primary' NOT NULL,
	"sync_token" text,
	"channel_id" text,
	"resource_id" text,
	"expires_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "google_sync_tokens_user_id_calendar_id_pk" PRIMARY KEY("user_id","calendar_id")
);
--> statement-breakpoint
ALTER TABLE "google_sync_tokens" ADD CONSTRAINT "google_sync_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "google_sync_tokens_resource_idx" ON "google_sync_tokens" USING btree ("resource_id");--> statement-breakpoint
CREATE INDEX "google_sync_tokens_channel_idx" ON "google_sync_tokens" USING btree ("channel_id");