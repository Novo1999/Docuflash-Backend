import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddRichNoteContent20260719000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "note_entity" ADD COLUMN IF NOT EXISTS "richContent" text')
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "note_entity" DROP COLUMN "richContent"')
  }
}
