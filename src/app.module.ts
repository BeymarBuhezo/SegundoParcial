import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BooksModule } from './books/books.module';
import { Book } from './books/entities/book.entity';

@Module({
  imports: [
    // Carga .env automáticamente y hace disponibles las variables en todo el proyecto
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // Configuración de TypeORM + MySQL
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT ?? 3306),
      username: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
      entities: [Book], // Registramos la entidad Book
      synchronize: true, // SOLO en desarrollo (crea/actualiza tablas automáticamente)
      charset: 'utf8mb4_unicode_ci',
    }),

    // Módulo de libros
    BooksModule,
  ],
})
export class AppModule {}
