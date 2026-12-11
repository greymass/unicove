import { describe, expect, test } from 'bun:test';
import { countVpFilters, filterVps, parseVpFilter, vpStatusGroup } from './filter';
import type { VpStatus, VpSummary } from './types';

const make = (vp: string, status: VpStatus): VpSummary => ({
	vp,
	title: vp,
	standard: 'VPS-1',
	status,
	authors: [],
	created: '2026-08-10',
	accounts: [],
	msigs: [],
	sentiment: [],
	requires: [],
	slug: vp.toLowerCase(),
	path: `proposals/${vp.toLowerCase()}/proposal.md`,
	updated: null,
	translations: [],
	documents: []
});

const proposals = [
	make('VP-0001', 'Proposed'),
	make('VP-0002', 'Draft'),
	make('VP-0003', 'Executed'),
	make('VP-0004', 'Withdrawn')
];

describe('vp filter', () => {
	test('groups every status', () => {
		expect(vpStatusGroup('Review')).toBe('open');
		expect(vpStatusGroup('Executed')).toBe('executed');
		expect(vpStatusGroup('Superseded')).toBe('closed');
	});

	test('falls back to all for a missing or unknown value', () => {
		expect(parseVpFilter(null)).toBe('all');
		expect(parseVpFilter('bogus')).toBe('all');
		expect(parseVpFilter('Executed')).toBe('executed');
	});

	test('filters and counts by group', () => {
		expect(filterVps(proposals, 'open').map((p) => p.vp)).toEqual(['VP-0001', 'VP-0002']);
		expect(filterVps(proposals, 'all')).toHaveLength(4);
		expect(countVpFilters(proposals)).toEqual({ all: 4, open: 2, executed: 1, closed: 1 });
	});
});
