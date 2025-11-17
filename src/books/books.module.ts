import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { BooksController } from './books.controller';
import { BooksService } from './books.service';
import { Book } from './entities/book.entity';

@Module({
  imports: [
    // Expone Repository<Book> vía @InjectRepository(Book) dentro de este módulo
    TypeOrmModule.forFeature([Book]),
  ],
  controllers: [BooksController],
  providers: [BooksService],
  exports: [
    // Exporta el service (y el repositorio implícitamente al reexportar el módulo TypeOrm si lo necesitas)
    BooksService,
    TypeOrmModule,
  ],
})
export class BooksModule {}
