import { DreamshipParser } from './dreamship.parser';

describe('DreamshipParser', () => {
  it('exposes supplier identity', () => {
    const parser = new DreamshipParser();

    expect(parser.supplierCode).toBe('dreamship');
    expect(parser.supplierName).toBe('Dreamship');
  });
});
