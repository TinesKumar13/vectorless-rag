import { Injectable } from '@nestjs/common';

export interface RawNode {
  title: string;
  depth: number;
  position: number;
  content: string;
  children: RawNode[];
}

@Injectable()
export class StructureService {
  buildTree(text: string): RawNode {
    const lines = text.split('\n');
    const headingLines = this.detectHeadings(lines);

    if (headingLines.length === 0) {
      return {
        title: 'Document',
        depth: 0,
        position: 0,
        content: text.trim(),
        children: [],
      };
    }

    return this.buildHierarchy(lines, headingLines);
  }

  private detectHeadings(
    lines: string[],
  ): Array<{ index: number; depth: number; text: string }> {
    const headings: Array<{ index: number; depth: number; text: string }> = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const mdMatch = line.match(/^(#{1,6})\s+(.+)/);
      if (mdMatch) {
        headings.push({
          index: i,
          depth: mdMatch[1].length,
          text: mdMatch[2].trim(),
        });
        continue;
      }

      if (
        line.length > 0 &&
        line.length <= 80 &&
        line === line.toUpperCase() &&
        /[A-Z]/.test(line)
      ) {
        headings.push({ index: i, depth: 1, text: line });
        continue;
      }

      const numberedMatch = line.match(/^(\d+(?:\.\d+)*)\s+([A-Z].{2,})/);
      if (numberedMatch) {
        const depth = numberedMatch[1].split('.').length;
        headings.push({ index: i, depth, text: line });
        continue;
      }
    }

    return headings;
  }

  private buildHierarchy(
    lines: string[],
    headings: Array<{ index: number; depth: number; text: string }>,
  ): RawNode {
    const root: RawNode = {
      title: 'Document',
      depth: 0,
      position: 0,
      content: '',
      children: [],
    };

    const contentBeforeFirst = lines
      .slice(0, headings[0].index)
      .join('\n')
      .trim();
    root.content = contentBeforeFirst;

    const stack: RawNode[] = [root];

    for (let h = 0; h < headings.length; h++) {
      const heading = headings[h];
      const nextHeadingIndex =
        h + 1 < headings.length ? headings[h + 1].index : lines.length;
      const contentLines = lines.slice(heading.index + 1, nextHeadingIndex);
      const content = contentLines.join('\n').trim();

      const node: RawNode = {
        title: heading.text,
        depth: heading.depth,
        position: 0,
        content,
        children: [],
      };

      while (
        stack.length > 1 &&
        stack[stack.length - 1].depth >= heading.depth
      ) {
        stack.pop();
      }

      const parent = stack[stack.length - 1];
      node.position = parent.children.length;
      parent.children.push(node);
      stack.push(node);
    }

    return root;
  }
}
