//CODIGO PARA REALIZAR LAS PRUEBAS DE INTEGRACION.

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { BooksController } from './books.controller';
import { BooksService } from './books.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Book } from './entities/book.entity'; 

// --- Datos de prueba ---
const mockBookStub = {
  id: 1,
  titulo: 'Clean Code',
  autor: 'Robert C. Martin',
  isbn: '9780132350884',
  anioPublicacion: 2008,
  categoria: 'tecnico', 
  stock: 5,
};

const mockCreateDto = {
  titulo: 'Nuevo Libro Integrado',
  autor: 'Autor Integrado',
  isbn: '9781234567890',
  anioPublicacion: 2021,
  categoria: 'ficcion', 
  stock: 10,
};

// --- Mocks para el Repositorio ---
// Al mockear createQueryBuilder, guardamos una referencia al mock de getOne
const mockGetOne = jest.fn(); // Referencia al mock de getOne
const mockBookRepository = {
  create: jest.fn().mockImplementation(dto => dto), 
  findOne: jest.fn(),
  save: jest.fn(),
  delete: jest.fn().mockResolvedValue({ affected: 1 }),
  
  createQueryBuilder: jest.fn(() => ({
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getOne: mockGetOne, // Usamos la referencia guardada
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  })),
};


describe('BooksController (Pruebas de Integración)', () => {
  let app: INestApplication;
  let service: BooksService; 

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [BooksController],
      providers: [
        BooksService,
        {
          provide: getRepositoryToken(Book),
          useValue: mockBookRepository,
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe()); 
    await app.init();

    service = moduleFixture.get<BooksService>(BooksService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    // Limpiamos los mocks antes de cada prueba
    jest.clearAllMocks(); 
  });

// 1.- PRUEBAS DE INTEGRACIÓN: Creación y Unicidad (POST)
  it('/POST books: Debe crear un libro y retornar 201', async () => {
    // se confirma que no tiene duplicidad.
    mockGetOne.mockResolvedValue(null);
    mockBookRepository.save.mockResolvedValue(mockBookStub);

    await request(app.getHttpServer())
      .post('/books')
      .send(mockCreateDto)
      .expect(201) 
      .expect((res) => {
        expect(res.body.titulo).toEqual(mockBookStub.titulo);
        expect(mockBookRepository.save).toHaveBeenCalledTimes(1);
      });
  });

// 2.- CONFLICTO EN DUPLICIDAD

  it('/POST books: Debe retornar 409 Conflict si el libro ya existe', async () => {
    const conflictDto = { ...mockCreateDto, titulo: 'Libro Duplicado', autor: 'Autor A' };
    
    // si encontro conflicto
    mockGetOne.mockResolvedValue({ id: 2, ...conflictDto });
    mockBookRepository.save.mockClear(); 

    await request(app.getHttpServer())
      .post('/books')
      .send(conflictDto)
      .expect(409) 
      .expect((res) => {
        expect(res.body.message).toEqual('Ya existe un libro con el mismo título y autor.');
        expect(mockBookRepository.save).not.toHaveBeenCalled();
      });
  });

// 3.-  PRUEBAS DE INTEGRACIÓN: Detalle (GET)

  it('/GET books/:id: Debe retornar un libro específico (200)', async () => {
    mockBookRepository.findOne.mockResolvedValue(mockBookStub);

    await request(app.getHttpServer())
      .get('/books/1')
      .expect(200)
      .expect((res) => {
        expect(res.body.id).toEqual(mockBookStub.id);
        expect(mockBookRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      });
  });

// 4.- ERROR DE DETALLE, NO EXISTE EL LIBRO.

  it('/GET books/:id: Debe retornar 404 Not Found si no existe', async () => {
    mockBookRepository.findOne.mockResolvedValue(null);

    await request(app.getHttpServer())
      .get('/books/999')
      .expect(404)
      .expect((res) => {
        expect(res.body.message).toEqual('Libro no encontrado.');
      });
  });
  

// 5.- PRUEBAS DE INTEGRACIÓN: Actualización (PATCH)


  it('/PATCH books/:id: Debe actualizar un libro y retornar 200', async () => {
    const updateDto = { stock: 15, categoria: 'academico' }; 
    const updatedStub = { ...mockBookStub, ...updateDto };

    mockBookRepository.findOne.mockResolvedValue(mockBookStub);
    
    // Configurar getOne para que no encuentre conflicto durante la actualización
    mockGetOne.mockResolvedValue(null); 
    
    mockBookRepository.save.mockResolvedValue(updatedStub);

    await request(app.getHttpServer())
      .patch('/books/1')
      .send(updateDto)
      .expect(200) 
      .expect((res) => {
        expect(res.body.stock).toEqual(15);
        expect(mockBookRepository.save).toHaveBeenCalledTimes(1);
      });
  });


// 6.- PRUEBAS DE INTEGRACIÓN: Eliminación (DELETE)


  it('/DELETE books/:id: Debe eliminar un libro y retornar 200', async () => {
    await request(app.getHttpServer())
      .delete('/books/1')
      .expect(200)
      .expect((res) => {
        expect(res.body).toEqual({}); 
        expect(mockBookRepository.delete).toHaveBeenCalledWith(1);
      });
  });
});