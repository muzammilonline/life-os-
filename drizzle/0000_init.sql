CREATE TYPE "public"."appointment_kind" AS ENUM('job', 'personal');--> statement-breakpoint
CREATE TYPE "public"."appointment_status" AS ENUM('scheduled', 'done', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."meal_type" AS ENUM('breakfast', 'lunch', 'dinner', 'snack');--> statement-breakpoint
CREATE TYPE "public"."notification_source" AS ENUM('food', 'medicine_dose', 'appointment');--> statement-breakpoint
CREATE TYPE "public"."notification_status" AS ENUM('pending', 'sent', 'failed');--> statement-breakpoint
CREATE TYPE "public"."notify_channel" AS ENUM('email', 'sms');--> statement-breakpoint
CREATE TYPE "public"."todo_priority" AS ENUM('low', 'med', 'high');--> statement-breakpoint
CREATE TYPE "public"."vacation_status" AS ENUM('idea', 'planned', 'booked', 'done');--> statement-breakpoint
CREATE TABLE "appointments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "appointment_kind" NOT NULL,
	"title" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"location" text,
	"url" text,
	"notes" text,
	"status" "appointment_status" DEFAULT 'scheduled' NOT NULL,
	"remind_minutes_before" integer DEFAULT 60 NOT NULL,
	"channels" "notify_channel"[] DEFAULT '{}'::notify_channel[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "appointments_ends_after_start" CHECK (ends_at IS NULL OR ends_at >= starts_at),
	CONSTRAINT "appointments_remind_range" CHECK (remind_minutes_before BETWEEN 0 AND 10080)
);
--> statement-breakpoint
CREATE TABLE "food_routines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"meal" "meal_type" NOT NULL,
	"time_of_day" time NOT NULL,
	"days_of_week" smallint[] DEFAULT '{0,1,2,3,4,5,6}'::smallint[] NOT NULL,
	"notes" text,
	"channels" "notify_channel"[] DEFAULT '{}'::notify_channel[] NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "food_routines_days_valid" CHECK (days_of_week <@ '{0,1,2,3,4,5,6}'::smallint[] AND cardinality(days_of_week) > 0)
);
--> statement-breakpoint
CREATE TABLE "medicine_doses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"medicine_id" uuid NOT NULL,
	"time_of_day" time NOT NULL,
	"days_of_week" smallint[] DEFAULT '{0,1,2,3,4,5,6}'::smallint[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "medicine_doses_days_valid" CHECK (days_of_week <@ '{0,1,2,3,4,5,6}'::smallint[] AND cardinality(days_of_week) > 0)
);
--> statement-breakpoint
CREATE TABLE "medicines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"dosage" text NOT NULL,
	"instructions" text,
	"start_date" date DEFAULT now() NOT NULL,
	"end_date" date,
	"channels" "notify_channel"[] DEFAULT '{}'::notify_channel[] NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "medicines_dates_valid" CHECK (end_date IS NULL OR end_date >= start_date)
);
--> statement-breakpoint
CREATE TABLE "notification_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_type" "notification_source" NOT NULL,
	"source_id" uuid NOT NULL,
	"occurrence_at" timestamp with time zone NOT NULL,
	"channel" "notify_channel" NOT NULL,
	"status" "notification_status" DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"error" text,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "todos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"notes" text,
	"due_date" date,
	"priority" "todo_priority" DEFAULT 'med' NOT NULL,
	"done" boolean DEFAULT false NOT NULL,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "todos_completed_consistent" CHECK ((done AND completed_at IS NOT NULL) OR (NOT done AND completed_at IS NULL))
);
--> statement-breakpoint
CREATE TABLE "vacations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"destination" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"budget_cents" integer,
	"notes" text,
	"unsplash_photo_id" text,
	"status" "vacation_status" DEFAULT 'idea' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vacations_dates_valid" CHECK (end_date >= start_date),
	CONSTRAINT "vacations_budget_non_negative" CHECK (budget_cents IS NULL OR budget_cents >= 0)
);
--> statement-breakpoint
ALTER TABLE "medicine_doses" ADD CONSTRAINT "medicine_doses_medicine_id_medicines_id_fk" FOREIGN KEY ("medicine_id") REFERENCES "public"."medicines"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "appointments_kind_starts_idx" ON "appointments" USING btree ("kind","starts_at");--> statement-breakpoint
CREATE INDEX "food_routines_time_idx" ON "food_routines" USING btree ("time_of_day");--> statement-breakpoint
CREATE INDEX "medicine_doses_medicine_idx" ON "medicine_doses" USING btree ("medicine_id");--> statement-breakpoint
CREATE UNIQUE INDEX "notification_log_occurrence_uq" ON "notification_log" USING btree ("source_type","source_id","occurrence_at","channel");--> statement-breakpoint
CREATE INDEX "notification_log_status_idx" ON "notification_log" USING btree ("status");--> statement-breakpoint
CREATE INDEX "todos_done_due_idx" ON "todos" USING btree ("done","due_date");--> statement-breakpoint
CREATE INDEX "vacations_start_idx" ON "vacations" USING btree ("start_date");