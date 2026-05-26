import { Department } from './department.entity';

describe('Department Entity', () => {
  it('should be defined', () => {
    expect(new Department()).toBeDefined();
  });
});
