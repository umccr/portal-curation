import { generateMockLims, type MockLimsData } from '../data/mock/generate';

/**
 * The mock "warehouse": generated once per page load from a fixed seed. The real API replaces this
 * module (and `lims.api.ts`) without the pages noticing.
 */
let data: MockLimsData | null = null;

export function getMockLimsData(): MockLimsData {
  data ??= generateMockLims();
  return data;
}

/** Tests only: swap in a dataset (or clear it so the next call regenerates). */
export function setMockLimsData(next: MockLimsData | null): void {
  data = next;
}

/** Simulated network latency, so loading states show as they will against the real API. */
export const MOCK_LATENCY_MS = import.meta.env.MODE === 'test' ? 0 : 250;
