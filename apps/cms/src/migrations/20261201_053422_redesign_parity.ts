import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_footer_social_platform" AS ENUM('facebook', 'whatsapp', 'x', 'instagram', 'linkedin', 'youtube', 'tiktok');
  CREATE TYPE "public"."enum__site_v_version_footer_social_platform" AS ENUM('facebook', 'whatsapp', 'x', 'instagram', 'linkedin', 'youtube', 'tiktok');
  CREATE TABLE "site_footer_legal" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "site_footer_legal_locales" (
  	"label" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "site_footer_social" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" "enum_site_footer_social_platform" NOT NULL,
  	"url" varchar NOT NULL
  );
  
  CREATE TABLE "site_footer_badge_lines" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "_site_v_version_footer_legal" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"url" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_v_version_footer_legal_locales" (
  	"label" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" uuid NOT NULL
  );
  
  CREATE TABLE "_site_v_version_footer_social" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"platform" "enum__site_v_version_footer_social_platform" NOT NULL,
  	"url" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_v_version_footer_badge_lines" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"text" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  ALTER TABLE "countries" ADD COLUMN "image_id" uuid;
  ALTER TABLE "countries" ADD COLUMN "image_credit" varchar;
  ALTER TABLE "_countries_v" ADD COLUMN "version_image_id" uuid;
  ALTER TABLE "_countries_v" ADD COLUMN "version_image_credit" varchar;
  ALTER TABLE "areas" ADD COLUMN "image_id" uuid;
  ALTER TABLE "areas" ADD COLUMN "image_credit" varchar;
  ALTER TABLE "areas_locales" ADD COLUMN "description" varchar;
  ALTER TABLE "_areas_v" ADD COLUMN "version_image_id" uuid;
  ALTER TABLE "_areas_v" ADD COLUMN "version_image_credit" varchar;
  ALTER TABLE "_areas_v_locales" ADD COLUMN "version_description" varchar;
  ALTER TABLE "topics" ADD COLUMN "image_id" uuid;
  ALTER TABLE "topics" ADD COLUMN "image_credit" varchar;
  ALTER TABLE "_topics_v" ADD COLUMN "version_image_id" uuid;
  ALTER TABLE "_topics_v" ADD COLUMN "version_image_credit" varchar;
  ALTER TABLE "rating_scales_ratings_locales" ADD COLUMN "requirement" varchar;
  ALTER TABLE "_rating_scales_v_version_ratings_locales" ADD COLUMN "requirement" varchar;
  ALTER TABLE "site" ADD COLUMN "footer_badge_url" varchar;
  ALTER TABLE "_site_v" ADD COLUMN "version_footer_badge_url" varchar;
  ALTER TABLE "site_footer_legal" ADD CONSTRAINT "site_footer_legal_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_footer_legal_locales" ADD CONSTRAINT "site_footer_legal_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_footer_legal"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_footer_social" ADD CONSTRAINT "site_footer_social_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_footer_badge_lines" ADD CONSTRAINT "site_footer_badge_lines_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_v_version_footer_legal" ADD CONSTRAINT "_site_v_version_footer_legal_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_v_version_footer_legal_locales" ADD CONSTRAINT "_site_v_version_footer_legal_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_v_version_footer_legal"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_v_version_footer_social" ADD CONSTRAINT "_site_v_version_footer_social_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_v_version_footer_badge_lines" ADD CONSTRAINT "_site_v_version_footer_badge_lines_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "site_footer_legal_order_idx" ON "site_footer_legal" USING btree ("_order");
  CREATE INDEX "site_footer_legal_parent_id_idx" ON "site_footer_legal" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "site_footer_legal_locales_parent_id_locale_unique" ON "site_footer_legal_locales" USING btree ("_parent_id","_locale");
  CREATE INDEX "site_footer_social_order_idx" ON "site_footer_social" USING btree ("_order");
  CREATE INDEX "site_footer_social_parent_id_idx" ON "site_footer_social" USING btree ("_parent_id");
  CREATE INDEX "site_footer_badge_lines_order_idx" ON "site_footer_badge_lines" USING btree ("_order");
  CREATE INDEX "site_footer_badge_lines_parent_id_idx" ON "site_footer_badge_lines" USING btree ("_parent_id");
  CREATE INDEX "_site_v_version_footer_legal_order_idx" ON "_site_v_version_footer_legal" USING btree ("_order");
  CREATE INDEX "_site_v_version_footer_legal_parent_id_idx" ON "_site_v_version_footer_legal" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_site_v_version_footer_legal_locales_parent_id_locale_unique" ON "_site_v_version_footer_legal_locales" USING btree ("_parent_id","_locale");
  CREATE INDEX "_site_v_version_footer_social_order_idx" ON "_site_v_version_footer_social" USING btree ("_order");
  CREATE INDEX "_site_v_version_footer_social_parent_id_idx" ON "_site_v_version_footer_social" USING btree ("_parent_id");
  CREATE INDEX "_site_v_version_footer_badge_lines_order_idx" ON "_site_v_version_footer_badge_lines" USING btree ("_order");
  CREATE INDEX "_site_v_version_footer_badge_lines_parent_id_idx" ON "_site_v_version_footer_badge_lines" USING btree ("_parent_id");
  ALTER TABLE "countries" ADD CONSTRAINT "countries_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_countries_v" ADD CONSTRAINT "_countries_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "areas" ADD CONSTRAINT "areas_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_areas_v" ADD CONSTRAINT "_areas_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "topics" ADD CONSTRAINT "topics_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_topics_v" ADD CONSTRAINT "_topics_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "countries_image_idx" ON "countries" USING btree ("image_id");
  CREATE INDEX "_countries_v_version_version_image_idx" ON "_countries_v" USING btree ("version_image_id");
  CREATE INDEX "areas_image_idx" ON "areas" USING btree ("image_id");
  CREATE INDEX "_areas_v_version_version_image_idx" ON "_areas_v" USING btree ("version_image_id");
  CREATE INDEX "topics_image_idx" ON "topics" USING btree ("image_id");
  CREATE INDEX "_topics_v_version_version_image_idx" ON "_topics_v" USING btree ("version_image_id");`)

  // What each default rating requires, for the methodology page. A scale made
  // before this field existed gets the defaults; one an editor wrote keeps it.
  await db.execute(sql`
  UPDATE "rating_scales_ratings_locales" AS l
  SET "requirement" = v.requirement
  FROM "rating_scales_ratings" AS r,
    (VALUES
      ('completed', 'en', 'Evidence of delivery'),
      ('completed', 'fr', 'Preuve de livraison'),
      ('in-progress', 'en', 'Evidence of activity'),
      ('in-progress', 'fr', 'Preuve d''activité'),
      ('unstarted', 'en', 'The default. No deadline needed'),
      ('unstarted', 'fr', 'Par défaut. Aucune échéance requise'),
      ('inconclusive', 'en', 'Partial delivery'),
      ('inconclusive', 'fr', 'Livraison partielle'),
      ('behind-schedule', 'en', 'Deadline required'),
      ('behind-schedule', 'fr', 'Échéance requise'),
      ('stalled', 'en', 'Deadline required'),
      ('stalled', 'fr', 'Échéance requise')
    ) AS v(slug, locale, requirement)
  WHERE l."_parent_id" = r."id" AND r."slug" = v.slug AND l."_locale"::text = v.locale
    AND l."requirement" IS NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "site_footer_legal" CASCADE;
  DROP TABLE IF EXISTS "site_footer_legal_locales" CASCADE;
  DROP TABLE IF EXISTS "site_footer_social" CASCADE;
  DROP TABLE IF EXISTS "site_footer_badge_lines" CASCADE;
  DROP TABLE IF EXISTS "_site_v_version_footer_legal" CASCADE;
  DROP TABLE IF EXISTS "_site_v_version_footer_legal_locales" CASCADE;
  DROP TABLE IF EXISTS "_site_v_version_footer_social" CASCADE;
  DROP TABLE IF EXISTS "_site_v_version_footer_badge_lines" CASCADE;
  ALTER TABLE "countries" DROP CONSTRAINT IF EXISTS "countries_image_id_media_id_fk";
  ALTER TABLE "_countries_v" DROP CONSTRAINT IF EXISTS "_countries_v_version_image_id_media_id_fk";
  ALTER TABLE "areas" DROP CONSTRAINT IF EXISTS "areas_image_id_media_id_fk";
  ALTER TABLE "_areas_v" DROP CONSTRAINT IF EXISTS "_areas_v_version_image_id_media_id_fk";
  ALTER TABLE "topics" DROP CONSTRAINT IF EXISTS "topics_image_id_media_id_fk";
  ALTER TABLE "_topics_v" DROP CONSTRAINT IF EXISTS "_topics_v_version_image_id_media_id_fk";
  DROP INDEX IF EXISTS "countries_image_idx";
  DROP INDEX IF EXISTS "_countries_v_version_version_image_idx";
  DROP INDEX IF EXISTS "areas_image_idx";
  DROP INDEX IF EXISTS "_areas_v_version_version_image_idx";
  DROP INDEX IF EXISTS "topics_image_idx";
  DROP INDEX IF EXISTS "_topics_v_version_version_image_idx";
  ALTER TABLE "countries" DROP COLUMN IF EXISTS "image_id";
  ALTER TABLE "countries" DROP COLUMN IF EXISTS "image_credit";
  ALTER TABLE "_countries_v" DROP COLUMN IF EXISTS "version_image_id";
  ALTER TABLE "_countries_v" DROP COLUMN IF EXISTS "version_image_credit";
  ALTER TABLE "areas" DROP COLUMN IF EXISTS "image_id";
  ALTER TABLE "areas" DROP COLUMN IF EXISTS "image_credit";
  ALTER TABLE "areas_locales" DROP COLUMN IF EXISTS "description";
  ALTER TABLE "_areas_v" DROP COLUMN IF EXISTS "version_image_id";
  ALTER TABLE "_areas_v" DROP COLUMN IF EXISTS "version_image_credit";
  ALTER TABLE "_areas_v_locales" DROP COLUMN IF EXISTS "version_description";
  ALTER TABLE "topics" DROP COLUMN IF EXISTS "image_id";
  ALTER TABLE "topics" DROP COLUMN IF EXISTS "image_credit";
  ALTER TABLE "_topics_v" DROP COLUMN IF EXISTS "version_image_id";
  ALTER TABLE "_topics_v" DROP COLUMN IF EXISTS "version_image_credit";
  ALTER TABLE "rating_scales_ratings_locales" DROP COLUMN IF EXISTS "requirement";
  ALTER TABLE "_rating_scales_v_version_ratings_locales" DROP COLUMN IF EXISTS "requirement";
  ALTER TABLE "site" DROP COLUMN IF EXISTS "footer_badge_url";
  ALTER TABLE "_site_v" DROP COLUMN IF EXISTS "version_footer_badge_url";
  DROP TYPE IF EXISTS "public"."enum_site_footer_social_platform";
  DROP TYPE IF EXISTS "public"."enum__site_v_version_footer_social_platform";`)
}
