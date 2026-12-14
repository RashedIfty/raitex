import { estimatePercent } from '../../../src/hooks/useCompileProgress';

describe('estimatePercent', () => {
	it('starts at 0 and reaches 90% at the expected time', () => {
		expect(estimatePercent(0, 10000)).toBe(0);
		expect(estimatePercent(5000, 10000)).toBe(45);
		expect(estimatePercent(10000, 10000)).toBe(90);
	});

	it('keeps rising slowly past the expected time but never reaches 100%', () => {
		const late = estimatePercent(20000, 10000);
		expect(late).toBeGreaterThan(90);
		expect(estimatePercent(1e9, 10000)).toBe(99);
	});

	it('handles a missing estimate', () => {
		expect(estimatePercent(5000, 0)).toBe(0);
	});
});
