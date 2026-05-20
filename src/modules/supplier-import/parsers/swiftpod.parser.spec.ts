import { SwiftpodParser } from './swiftpod.parser';

describe('SwiftpodParser', () => {
  it('exposes supplier identity', () => {
    const parser = new SwiftpodParser();

    expect(parser.supplierCode).toBe('swiftpod');
    expect(parser.supplierName).toBe('SwiftPOD');
  });
});
