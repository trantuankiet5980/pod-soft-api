import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImportHistory } from '../import-history/entities/import-history.entity';
import { SuppliersModule } from '../suppliers/suppliers.module';
import { SupplierImportController } from './supplier-import.controller';
import { SupplierImportService } from './supplier-import.service';

@Module({
  imports: [TypeOrmModule.forFeature([ImportHistory]), SuppliersModule],
  controllers: [SupplierImportController],
  providers: [SupplierImportService],
})
export class SupplierImportModule {}
