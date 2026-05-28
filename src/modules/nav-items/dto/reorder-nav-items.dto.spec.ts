import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { ReorderNavItemsDto } from './reorder-nav-items.dto';

describe('ReorderNavItemsDto', () => {
  it('should pass validation with valid data', async () => {
    const dto = plainToInstance(ReorderNavItemsDto, {
      ids: [1, 2, 3],
    });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should fail validation if ids is not an array', async () => {
    const dto = plainToInstance(ReorderNavItemsDto, {
      ids: 'not-an-array',
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should fail validation if ids contains non-integer values', async () => {
    const dto = plainToInstance(ReorderNavItemsDto, {
      ids: [1, 2.5, 3],
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
