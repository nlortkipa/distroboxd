CREATE TYPE "public"."release_model" AS ENUM('rolling', 'fixed');--> statement-breakpoint
CREATE TABLE "distros" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"logo" text NOT NULL,
	"description" text NOT NULL,
	"base" text NOT NULL,
	"desktop_environments" text[] NOT NULL,
	"release_model" "release_model" NOT NULL,
	"website" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "distros_slug_unique" UNIQUE("slug")
);
