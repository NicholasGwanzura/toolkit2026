ALTER TABLE "field_image_records" ALTER COLUMN "image_data_url" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "installations" ADD COLUMN "image_keys" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "field_image_records" ADD COLUMN "object_key" text;