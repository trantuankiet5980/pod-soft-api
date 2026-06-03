import { Test, TestingModule } from '@nestjs/testing';
import { FinanceDocumentTypesController } from './finance-document-types.controller';

describe('FinanceDocumentTypesController', () => {
  let controller: FinanceDocumentTypesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FinanceDocumentTypesController],
    }).compile();

    controller = module.get<FinanceDocumentTypesController>(FinanceDocumentTypesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
