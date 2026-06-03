import { Test, TestingModule } from '@nestjs/testing';
import { FinanceDocumentTypesService } from './finance-document-types.service';

describe('FinanceDocumentTypesService', () => {
  let service: FinanceDocumentTypesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FinanceDocumentTypesService],
    }).compile();

    service = module.get<FinanceDocumentTypesService>(FinanceDocumentTypesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
