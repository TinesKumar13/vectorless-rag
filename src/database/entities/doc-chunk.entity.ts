import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { DocNode } from './doc-node.entity';

@Entity('doc_chunks')
export class DocChunk {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => DocNode, (node) => node.chunks)
  node: DocNode;

  @Column()
  nodeId: string;

  @Column({ type: 'text' })
  chunkText: string;

  @Column({ type: 'int' })
  position: number;
}
