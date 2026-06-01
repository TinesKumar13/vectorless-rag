import { Controller, Post, Body } from '@nestjs/common';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';
import { ChatService, ChatResponse } from './chat.service';

class ChatDto {
  @IsString()
  @IsNotEmpty()
  query: string;

  @IsUUID()
  documentId: string;
}

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  chat(@Body() dto: ChatDto): Promise<ChatResponse> {
    return this.chatService.chat(dto.query, dto.documentId);
  }
}
