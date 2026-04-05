import * as pdfjsLib from 'pdfjs-dist';
import { Textbook, TextbookChunk } from '@/types';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

const CHUNK_SIZE = 500;
const CHUNK_OVERLAP = 50;

export class PDFParserService {
  async parsePDF(file: File): Promise<Textbook> {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    
    const chunks: TextbookChunk[] = [];
    let fullText = '';

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .filter((item): item is pdfjsLib.TextItem => 'str' in item)
        .map(item => item.str)
        .join(' ');
      
      fullText += pageText + '\n\n';
      
      const pageChunks = this.splitIntoChunks(pageText, pageNum);
      chunks.push(...pageChunks);
    }

    const textbook: Textbook = {
      id: this.generateId(),
      name: file.name.replace('.pdf', ''),
      fileName: file.name,
      content: chunks,
      uploadedAt: new Date().toISOString(),
    };

    return textbook;
  }

  private splitIntoChunks(text: string, pageNumber: number): TextbookChunk[] {
    const chunks: TextbookChunk[] = [];
    
    if (text.length <= CHUNK_SIZE) {
      chunks.push({
        id: this.generateId(),
        content: text,
        pageNumber,
      });
      return chunks;
    }

    let startIndex = 0;
    while (startIndex < text.length) {
      const endIndex = Math.min(startIndex + CHUNK_SIZE, text.length);
      
      let actualEndIndex = endIndex;
      if (endIndex < text.length) {
        const lastPeriod = text.lastIndexOf('.', endIndex);
        const lastNewline = text.lastIndexOf('\n', endIndex);
        actualEndIndex = Math.max(lastPeriod, lastNewline, startIndex + CHUNK_SIZE / 2);
        if (actualEndIndex === startIndex + CHUNK_SIZE / 2) {
          actualEndIndex = endIndex;
        }
      }

      const chunkContent = text.slice(startIndex, actualEndIndex).trim();
      
      if (chunkContent.length > 0) {
        chunks.push({
          id: this.generateId(),
          content: chunkContent,
          pageNumber,
        });
      }

      startIndex = actualEndIndex - CHUNK_OVERLAP;
      if (startIndex < 0) startIndex = 0;
      if (actualEndIndex >= text.length) break;
    }

    return chunks;
  }

  private generateId(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  searchInTextbook(textbook: Textbook, query: string): TextbookChunk[] {
    const lowerQuery = query.toLowerCase();
    return textbook.content.filter(chunk => 
      chunk.content.toLowerCase().includes(lowerQuery)
    );
  }

  getRelevantChunks(textbooks: Textbook[], keywords: string[], maxChunks: number = 5): TextbookChunk[] {
    const allChunks: (TextbookChunk & { relevance: number })[] = [];

    for (const textbook of textbooks) {
      for (const chunk of textbook.content) {
        let relevance = 0;
        const lowerContent = chunk.content.toLowerCase();
        
        for (const keyword of keywords) {
          const lowerKeyword = keyword.toLowerCase();
          const regex = new RegExp(lowerKeyword, 'gi');
          const matches = lowerContent.match(regex);
          if (matches) {
            relevance += matches.length;
          }
        }

        if (relevance > 0) {
          allChunks.push({ ...chunk, relevance });
        }
      }
    }

    allChunks.sort((a, b) => b.relevance - a.relevance);
    return allChunks.slice(0, maxChunks);
  }
}

export const pdfParserService = new PDFParserService();
