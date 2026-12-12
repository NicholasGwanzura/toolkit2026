ALTER TYPE "public"."verification_result" ADD VALUE 'not_verified';--> statement-breakpoint
ALTER TABLE "trainer_certificate_requests" ADD COLUMN "expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "trainer_certificate_requests" ADD COLUMN "revoked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "trainer_certificate_requests" ADD COLUMN "revoked_reason" text;--> statement-breakpoint
ALTER TABLE "trainer_certificate_requests" ADD COLUMN "revoked_by" text;--> statement-breakpoint
UPDATE "trainer_certificate_requests" SET "expires_at" = (("issued_at" AT TIME ZONE 'UTC') + interval '2 years') AT TIME ZONE 'UTC' WHERE "issued_at" IS NOT NULL AND "expires_at" IS NULL;
