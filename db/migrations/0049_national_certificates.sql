CREATE TYPE "public"."national_certificate_kind" AS ENUM('certificate', 'id_card');--> statement-breakpoint
CREATE TABLE "national_certificates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "national_certificate_kind" NOT NULL,
	"technician_id" uuid NOT NULL,
	"certificate_number" text NOT NULL,
	"verification_token" text NOT NULL,
	"holder_name" text NOT NULL,
	"registration_number" text NOT NULL,
	"scope" text DEFAULT '' NOT NULL,
	"licence_classes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"issued_by" text NOT NULL,
	"revoked_at" timestamp with time zone,
	"revoked_reason" text,
	"revoked_by" text,
	"superseded_at" timestamp with time zone,
	"superseded_by" uuid,
	CONSTRAINT "national_certificates_certificate_number_unique" UNIQUE("certificate_number"),
	CONSTRAINT "national_certificates_verification_token_unique" UNIQUE("verification_token")
);
--> statement-breakpoint
ALTER TABLE "national_certificates" ADD CONSTRAINT "national_certificates_technician_id_technicians_id_fk" FOREIGN KEY ("technician_id") REFERENCES "public"."technicians"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "national_certificates_technician_idx" ON "national_certificates" USING btree ("technician_id","kind");--> statement-breakpoint
CREATE UNIQUE INDEX "national_certificates_current_idx" ON "national_certificates" USING btree ("technician_id","kind") WHERE "national_certificates"."superseded_at" is null;