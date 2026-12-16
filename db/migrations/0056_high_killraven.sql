ALTER TABLE "refrigerants" ADD COLUMN "components" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "refrigerants" ADD COLUMN "montreal_controls" text;--> statement-breakpoint
ALTER TABLE "refrigerants" ADD COLUMN "main_usage" text;--> statement-breakpoint
ALTER TABLE "refrigerants" ADD COLUMN "temperature_range" text;--> statement-breakpoint
ALTER TABLE "refrigerants" ADD COLUMN "temperature_glide" text;--> statement-breakpoint
ALTER TABLE "refrigerants" ADD COLUMN "dangers" text;--> statement-breakpoint
ALTER TABLE "refrigerants" ADD COLUMN "gascard_logos" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "refrigerants" ADD COLUMN "gascard_synced_at" timestamp with time zone;