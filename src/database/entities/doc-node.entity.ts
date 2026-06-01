import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Document } from './document.entity';
import { DocChunk } from './doc-chunk.entity';

@Entity('doc_nodes')
export class DocNode {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Document, (doc) => doc.nodes)
  document: Document;

  @Column()
  documentId: string;

  @ManyToOne(() => DocNode, (node) => node.children, { nullable: true })
  @JoinColumn({ name: 'parent_id' })
  parent: DocNode;

  @Column({ nullable: true })
  parentId: string;

  @OneToMany(() => DocNode, (node) => node.parent)
  children: DocNode[];

  @Column({ nullable: true })
  title: string;

  @Column({ type: 'text', nullable: true })
  summary: string;

  @Column({ type: 'int' })
  depth: number;

  @Column({ type: 'int' })
  position: number;

  @OneToMany(() => DocChunk, (chunk) => chunk.node)
  chunks: DocChunk[];
}
