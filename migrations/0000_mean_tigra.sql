CREATE TABLE "bookings" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"meeting_time" timestamp NOT NULL,
	"booking_time" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE INDEX "meeting_time_idx" ON "bookings" USING btree ("meeting_time");--> statement-breakpoint
CREATE INDEX "email_idx" ON "bookings" USING btree ("email");--> statement-breakpoint
CREATE INDEX "booking_time_idx" ON "bookings" USING btree ("booking_time");