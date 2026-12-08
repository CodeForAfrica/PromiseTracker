import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "areas" ADD COLUMN "image_id" uuid;
  ALTER TABLE "areas" ADD COLUMN "image_credit" varchar;
  ALTER TABLE "_areas_v" ADD COLUMN "version_image_id" uuid;
  ALTER TABLE "_areas_v" ADD COLUMN "version_image_credit" varchar;
  ALTER TABLE "areas" ADD CONSTRAINT "areas_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_areas_v" ADD CONSTRAINT "_areas_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "areas_image_idx" ON "areas" USING btree ("image_id");
  CREATE INDEX "_areas_v_version_version_image_idx" ON "_areas_v" USING btree ("version_image_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "areas" DROP CONSTRAINT "areas_image_id_media_id_fk";
  
  ALTER TABLE "_areas_v" DROP CONSTRAINT "_areas_v_version_image_id_media_id_fk";
  
  DROP INDEX "areas_image_idx";
  DROP INDEX "_areas_v_version_version_image_idx";
  ALTER TABLE "areas" DROP COLUMN "image_id";
  ALTER TABLE "areas" DROP COLUMN "image_credit";
  ALTER TABLE "_areas_v" DROP COLUMN "version_image_id";
  ALTER TABLE "_areas_v" DROP COLUMN "version_image_credit";`)
}
