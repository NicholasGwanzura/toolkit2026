ALTER TYPE "public"."training_session_status" ADD VALUE 'pending_approval';--> statement-breakpoint
ALTER TYPE "public"."training_session_status" ADD VALUE 'rejected';--> statement-breakpoint
ALTER TYPE "public"."training_session_status" ADD VALUE 'cancelled';--> statement-breakpoint
ALTER TABLE "training_sessions" ADD COLUMN "created_by" uuid;--> statement-breakpoint
ALTER TABLE "training_sessions" ADD COLUMN "submitted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "training_sessions" ADD COLUMN "reviewed_by" text;--> statement-breakpoint
ALTER TABLE "training_sessions" ADD COLUMN "reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "training_sessions" ADD COLUMN "review_note" text;--> statement-breakpoint
ALTER TABLE "training_sessions" ADD COLUMN "edited_after_approval" boolean DEFAULT false NOT NULL;