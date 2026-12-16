CREATE TYPE "public"."installation_sector" AS ENUM('domestic', 'commercial', 'industrial');--> statement-breakpoint
ALTER TABLE "coc_requests" ADD COLUMN "sector" "installation_sector";--> statement-breakpoint
ALTER TABLE "coc_requests" ADD COLUMN "refrigerant_code" text;--> statement-breakpoint
ALTER TABLE "coc_requests" ADD COLUMN "refrigerant_id" integer;--> statement-breakpoint
ALTER TABLE "coc_requests" ADD COLUMN "charge_kg" numeric(8, 2);--> statement-breakpoint
ALTER TABLE "installations" ADD COLUMN "sector" "installation_sector";