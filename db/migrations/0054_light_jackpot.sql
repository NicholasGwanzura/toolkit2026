ALTER TABLE "equipment_records" ALTER COLUMN "refrigerant_type" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "equipment_records" ALTER COLUMN "ashrae_safety_class" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "equipment_records" ADD COLUMN "charge_kg" double precision;--> statement-breakpoint
ALTER TABLE "equipment_records" ADD COLUMN "rated_power_kw" double precision;--> statement-breakpoint
ALTER TABLE "equipment_records" ADD COLUMN "voltage_v" double precision;--> statement-breakpoint
ALTER TABLE "equipment_records" ADD COLUMN "phase" text;--> statement-breakpoint
ALTER TABLE "equipment_records" ADD COLUMN "cooling_capacity_kw" double precision;