import { Test, TestingModule } from '@nestjs/testing';
import { BooksController } from './books.controller';
import { BooksService } from './books.service';

// Mock del Servicio (simula lo que hace el BooksService real)
const mockBooksService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('BooksController', () => {
  let controller: BooksController;
  let service: BooksService;

  const bookStub = { id: 1, titulo: 'Clean Code', autor: 'RCM', stock: 5 };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BooksController],
      providers: [ 
        {
          provide: BooksService,
          useValue: mockBooksService,
        },
      ],
    }).compile();

    controller = module.get<BooksController>(BooksController);
    service = module.get<BooksService>(BooksService);
    
    jest.clearAllMocks();
  });

  it('el controlador debe estar definido', () => {
    expect(controller).toBeDefined();
  });

// Pruebas del Método create (POST)
  describe('create', () => {
    it('debe llamar a service.create y retornar el libro', async () => {
      mockBooksService.create.mockResolvedValue(bookStub);
      const createDto = { titulo: 'Nuevo', autor: 'X', stock: 1 };
      
      const result = await controller.create(createDto);
      
      expect(service.create).toHaveBeenCalledWith(createDto);
      expect(result).toEqual(bookStub);
    });
  });

// Pruebas del Método findOne (GET Detalle)
  describe('findOne', () => {
    it('debe llamar a service.findOne con el ID convertido a número', async () => {
      mockBooksService.findOne.mockResolvedValue(bookStub);

      const result = await controller.findOne(1); 
      
      expect(service.findOne).toHaveBeenCalledWith(1);
      expect(result).toEqual(bookStub);
    });
  });

// Pruebas del Método update (PATCH)
  describe('update', () => {
    it('debe llamar a service.update con el ID y DTO correctos', async () => {
      mockBooksService.update.mockResolvedValue(bookStub);
      const updateDto = { stock: 12 };

      const result = await controller.update(1, updateDto);

      expect(service.update).toHaveBeenCalledWith(1, updateDto);
      expect(result).toEqual(bookStub);
    });
  });

// Pruebas del Metodo remove (DELETE)
  describe('remove', () => {
    it('debe llamar a service.remove con el ID correcto', async () => {
      mockBooksService.remove.mockResolvedValue(undefined);

      await controller.remove(1);
      
      expect(service.remove).toHaveBeenCalledWith(1);
    });
  });

// Pruebas del Método 'findAll' (GET Listar)
  describe('findAll', () => {
    it('debe llamar a service.findAll con los parámetros de consulta', async () => {
      const queryParams = { q: 'clean', page: 1, limit: 10, conStock: '1' };
      mockBooksService.findAll.mockResolvedValue({ data: [bookStub], total: 1, page: 1, limit: 10 });
      
      const result = await controller.findAll(queryParams); 
      
      expect(service.findAll).toHaveBeenCalledWith(queryParams);
      expect(result.total).toBe(1);
    });
  });
});