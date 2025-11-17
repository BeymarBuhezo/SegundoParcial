import { Test, TestingModule } from '@nestjs/testing';
import { BooksService } from './books.service';
import { getRepositoryToken } from '@nestjs/typeorm'; 
import { Book } from './entities/book.entity'; 
import { NotFoundException, ConflictException } from '@nestjs/common'; 

// Valor inicial del QueryBuilder que se usará para todas las pruebas
const mockQueryBuilder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    
    getOne: jest.fn(), 
    getManyAndCount: jest.fn(),
};

const mockBookRepository = {
  create: jest.fn(dto => dto), 
  save: jest.fn(book => Promise.resolve({ ...book, id: 99 })), 
  find: jest.fn(), 
  update: jest.fn(),
  delete: jest.fn(() => Promise.resolve({ affected: 1 })), 
  findOne: jest.fn(), 
  
  createQueryBuilder: jest.fn(() => mockQueryBuilder),
};


describe('BooksService', () => {
  let service: BooksService; 

  const bookStub = { id: 1, titulo: 'Clean Code', autor: 'RCM', stock: 5 };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BooksService,
        {
          provide: getRepositoryToken(Book), 
          useValue: mockBookRepository,
        },
      ],
    }).compile();

    service = module.get<BooksService>(BooksService);
    jest.clearAllMocks();
  });

  it('el servicio debe estar definido', () => {
    expect(service).toBeDefined();
  });

// Pruebas del Método create (POST)
  describe('create', () => {
    const createDto = { titulo: 'Nuevo', autor: 'X', stock: 1 };
    
    it('debe crear un nuevo libro si no hay duplicados', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(null);
      mockBookRepository.save.mockResolvedValue({ ...bookStub, ...createDto, id: 99 });
      
      const result = await service.create(createDto);
      
      expect(mockBookRepository.save).toHaveBeenCalled();
    });
    
    it('debe lanzar un error si el libro ya existe (validaUnicidad)', async () => {
        mockQueryBuilder.getOne.mockResolvedValue(bookStub);
        
        await expect(service.create(bookStub)).rejects.toThrow(ConflictException);
        
        expect(mockBookRepository.save).not.toHaveBeenCalled();
    });
  });

// Pruebas del Método findOne (GET Detalle)
  describe('findOne', () => {
    it('debe retornar un libro existente llamando a repository.findOne', async () => {
      mockBookRepository.findOne.mockResolvedValue(bookStub); 

      const result = await service.findOne(1); 
      
      expect(mockBookRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result).toEqual(bookStub);
    });
    
    it('debe lanzar NotFoundException si el libro no existe', async () => {
        mockBookRepository.findOne.mockResolvedValue(null);
        
        await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

// Pruebas del Método update (PATCH)
  describe('update', () => {
    const updateDto = { stock: 12 };
    
    it('debe llamar a repository.findOne y save para actualizar el libro', async () => {
      mockBookRepository.findOne.mockResolvedValue(bookStub); 
      mockBookRepository.save.mockResolvedValue({ ...bookStub, ...updateDto }); 
      
      const result = await service.update(1, updateDto);

      expect(mockBookRepository.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(mockBookRepository.save).toHaveBeenCalled();
    });
    
    it('debe lanzar NotFoundException si el libro a actualizar no existe', async () => {
        mockBookRepository.findOne.mockResolvedValue(null);
        await expect(service.update(999, updateDto)).rejects.toThrow(NotFoundException);
    });
  });

// Pruebas del Método remove (DELETE)
  describe('remove', () => {
    
    it('debe eliminar el libro llamando a repository.delete', async () => {
      
      mockBookRepository.delete.mockResolvedValue({ affected: 1 });
      
      await service.remove(1);
      
      expect(mockBookRepository.delete).toHaveBeenCalledWith(1);
    });
    
    it('debe lanzar NotFoundException si el libro a eliminar no existe', async () => {
        
        mockBookRepository.delete.mockResolvedValue({ affected: 0 }); 
        
        await expect(service.remove(999)).rejects.toThrow(NotFoundException);
        
        expect(mockBookRepository.delete).toHaveBeenCalledWith(999);
    });
  });

// Pruebas del Método findAll (GET Listar)
  describe('findAll', () => {
    it('debe llamar a createQueryBuilder y retornar el resultado de paginación', async () => {
      const queryParams = { q: 'clean', page: 1, limit: 10, conStock: '1' };
      const expectedData = [bookStub];
      const expectedTotal = 1;
      
      mockQueryBuilder.getManyAndCount.mockResolvedValue([expectedData, expectedTotal]);
      
      const result = await service.findAll(queryParams); 
      
      expect(mockBookRepository.createQueryBuilder).toHaveBeenCalled();
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith((queryParams.page - 1) * queryParams.limit); 
      expect(result.total).toBe(expectedTotal);
      expect(result.data).toEqual(expectedData);
    });
  });
});