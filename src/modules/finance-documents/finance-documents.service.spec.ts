import { Test, TestingModule } from '@nestjs/testing';
import { FinanceDocumentsService } from './finance-documents.service';

describe('FinanceDocumentsService', () => {
  let service: FinanceDocumentsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FinanceDocumentsService],
    }).compile();

    service = module.get<FinanceDocumentsService>(FinanceDocumentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
