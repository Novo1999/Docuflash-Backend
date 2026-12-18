import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm'

@Entity()
export class NoteEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ type: 'varchar', nullable: true })
  title!: string | null

  @Column({ type: 'text', default: '' })
  content!: string

  @Column({ type: 'text', nullable: true })
  richContent!: string | null

  @Index()
  @Column('uuid')
  ownerId!: string

  @CreateDateColumn()
  createdAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date
}
