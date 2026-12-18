import dotenv from 'dotenv'
import { extname, join } from 'node:path'
import 'reflect-metadata'
import { DataSource, EntityTarget, ObjectLiteral, Repository } from 'typeorm'
import { BlockedSenderEntity } from './entity/blocked-sender.entity'
import { FileEntity } from './entity/file.entity'
import { FolderEntity } from './entity/folder.entity'
import { NoteEntity } from './entity/note.entity'
import { ReportEntity } from './entity/report.entity'
import { UserEntity } from './entity/user.entity'

dotenv.config()

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.PGSQL_HOST || 'localhost',
  port: parseInt(process.env.PGSQL_PORT || '5432'),
  username: process.env.PGSQL_USERNAME || 'postgres',
  password: process.env.PGSQL_PASSWORD || 'postgres',
  database: process.env.PGSQL_DATABASE || 'postgres',
  synchronize: process.env.NODE_ENV === 'development',
  logging: process.env.NODE_ENV === 'development',
  entities: [BlockedSenderEntity, FileEntity, FolderEntity, NoteEntity, ReportEntity, UserEntity],
  migrations: [join(__dirname, 'migration', `*${extname(__filename)}`)],
  subscribers: [],
})

export function useTypeORM<T extends ObjectLiteral>(entity: EntityTarget<T>): Repository<T> {
  if (!AppDataSource || !AppDataSource.isInitialized) {
    throw new Error('TypeORM has not been initialized!')
  }

  return AppDataSource.getRepository(entity)
}
