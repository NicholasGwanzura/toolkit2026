ALTER TYPE "public"."supplier_application_status" ADD VALUE IF NOT EXISTS 'pending-nou' BEFORE 'approved';--> statement-breakpoint
ALTER TYPE "public"."technician_application_status" ADD VALUE IF NOT EXISTS 'pending-nou' BEFORE 'approved';--> statement-breakpoint
ALTER TYPE "public"."registration_application_status" ADD VALUE IF NOT EXISTS 'pending-nou' BEFORE 'approved';--> statement-breakpoint
DROP INDEX "supplier_applications_active_email_idx";--> statement-breakpoint
DROP INDEX "technician_applications_active_email_idx";--> statement-breakpoint
ALTER TABLE "supplier_applications" ADD COLUMN "hevacraz_recommended_by_id" uuid;--> statement-breakpoint
ALTER TABLE "supplier_applications" ADD COLUMN "hevacraz_recommended_by" text;--> statement-breakpoint
ALTER TABLE "supplier_applications" ADD COLUMN "hevacraz_recommended_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "supplier_applications" ADD COLUMN "hevacraz_reason" text;--> statement-breakpoint
ALTER TABLE "supplier_applications" ADD COLUMN "nou_decided_by_id" uuid;--> statement-breakpoint
ALTER TABLE "supplier_applications" ADD COLUMN "nou_decided_by" text;--> statement-breakpoint
ALTER TABLE "supplier_applications" ADD COLUMN "nou_decided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "supplier_applications" ADD COLUMN "nou_decision_reason" text;--> statement-breakpoint
ALTER TABLE "supplier_applications" ADD COLUMN "nou_return_note" text;--> statement-breakpoint
ALTER TABLE "supplier_applications" ADD COLUMN "nou_returned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "technician_applications" ADD COLUMN "hevacraz_recommended_by_id" uuid;--> statement-breakpoint
ALTER TABLE "technician_applications" ADD COLUMN "hevacraz_recommended_by" text;--> statement-breakpoint
ALTER TABLE "technician_applications" ADD COLUMN "hevacraz_recommended_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "technician_applications" ADD COLUMN "hevacraz_reason" text;--> statement-breakpoint
ALTER TABLE "technician_applications" ADD COLUMN "hevacraz_link_to_existing" boolean;--> statement-breakpoint
ALTER TABLE "technician_applications" ADD COLUMN "nou_decided_by_id" uuid;--> statement-breakpoint
ALTER TABLE "technician_applications" ADD COLUMN "nou_decided_by" text;--> statement-breakpoint
ALTER TABLE "technician_applications" ADD COLUMN "nou_decided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "technician_applications" ADD COLUMN "nou_decision_reason" text;--> statement-breakpoint
ALTER TABLE "technician_applications" ADD COLUMN "nou_return_note" text;--> statement-breakpoint
ALTER TABLE "technician_applications" ADD COLUMN "nou_returned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "hevacraz_recommended_by_id" uuid;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "hevacraz_recommended_by" text;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "hevacraz_recommended_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "hevacraz_reason" text;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "nou_decided_by_id" uuid;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "nou_decided_by" text;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "nou_decided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "nou_decision_reason" text;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "nou_return_note" text;--> statement-breakpoint
ALTER TABLE "registration_applications" ADD COLUMN "nou_returned_at" timestamp with time zone;--> statement-breakpoint
CREATE UNIQUE INDEX "supplier_applications_active_email_idx" ON "supplier_applications" USING btree ("email") WHERE "supplier_applications"."status" not in ('approved', 'rejected');--> statement-breakpoint
CREATE UNIQUE INDEX "technician_applications_active_email_idx" ON "technician_applications" USING btree ("email") WHERE "technician_applications"."status" not in ('approved', 'rejected');