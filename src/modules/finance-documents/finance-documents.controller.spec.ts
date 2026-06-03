import { Test, TestingModule } from '@nestjs/testing';
import { FinanceDocumentsController } from './finance-documents.controller';

describe('FinanceDocumentsController', () => {
  let controller: FinanceDocumentsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FinanceDocumentsController],
    }).compile();

    controller = module.get<FinanceDocumentsController>(FinanceDocumentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
