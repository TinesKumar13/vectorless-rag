import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocNode } from '../database/entities/doc-node.entity';
import { TreeMapService } from './tree-map.service';
import { Pass1Service } from './pass1.service';
import { Pass2Service } from './pass2.service';
import { RetrievalService } from './retrieval.service';

@Module({
  imports: [TypeOrmModule.forFeature([DocNode])],
  providers: [TreeMapService, Pass1Service, Pass2Service, RetrievalService],
  exports: [RetrievalService],
})
export class RetrievalModule {}
