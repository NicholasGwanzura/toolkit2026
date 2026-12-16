CREATE TYPE "public"."event_host" AS ENUM('hevacraz', 'nou', 'partner');--> statement-breakpoint
CREATE TYPE "public"."training_type" AS ENUM('course', 'practical', 'online', 'exam', 'awareness');--> statement-breakpoint
ALTER TABLE "training_sessions" ADD COLUMN "training_type" "training_type" DEFAULT 'course' NOT NULL;--> statement-breakpoint
ALTER TABLE "training_sessions" ADD COLUMN "host" "event_host" DEFAULT 'hevacraz' NOT NULL;