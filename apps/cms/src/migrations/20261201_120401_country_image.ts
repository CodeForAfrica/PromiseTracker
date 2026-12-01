import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "countries" ADD COLUMN "image_id" uuid;
  ALTER TABLE "countries" ADD COLUMN "image_credit" varchar;
  ALTER TABLE "_countries_v" ADD COLUMN "version_image_id" uuid;
  ALTER TABLE "_countries_v" ADD COLUMN "version_image_credit" varchar;
  ALTER TABLE "countries" ADD CONSTRAINT "countries_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_countries_v" ADD CONSTRAINT "_countries_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "countries_image_idx" ON "countries" USING btree ("image_id");
  CREATE INDEX "_countries_v_version_version_image_idx" ON "_countries_v" USING btree ("version_image_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "countries" DROP CONSTRAINT "countries_image_id_media_id_fk";
  
  ALTER TABLE "_countries_v" DROP CONSTRAINT "_countries_v_version_image_id_media_id_fk";
  
  DROP INDEX "countries_image_idx";
  DROP INDEX "_countries_v_version_version_image_idx";
  ALTER TABLE "countries" DROP COLUMN "image_id";
  ALTER TABLE "countries" DROP COLUMN "image_credit";
  ALTER TABLE "_countries_v" DROP COLUMN "version_image_id";
  ALTER TABLE "_countries_v" DROP COLUMN "version_image_credit";`)
}
