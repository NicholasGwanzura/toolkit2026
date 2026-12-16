CREATE TYPE "public"."site_visit_outcome" AS ENUM('satisfactory', 'issues-found', 'failed');--> statement-breakpoint
CREATE TABLE "supplier_site_visits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"supplier_application_id" uuid NOT NULL,
	"visit_date" date NOT NULL,
	"officer_name" text NOT NULL,
	"recorded_by_id" uuid,
	"recorded_by" text NOT NULL,
	"outcome" "site_visit_outcome" NOT NULL,
	"notes" text NOT NULL,
	"files" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "application_documents" ADD COLUMN "doc_type" text;--> statement-breakpoint
ALTER TABLE "supplier_site_visits" ADD CONSTRAINT "supplier_site_visits_supplier_application_id_supplier_applications_id_fk" FOREIGN KEY ("supplier_application_id") REFERENCES "public"."supplier_applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "supplier_site_visits_application_idx" ON "supplier_site_visits" USING btree ("supplier_application_id");