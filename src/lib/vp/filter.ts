import type { VpStatus, VpSummary } from './types';

export const VP_FILTERS = ['all', 'open', 'executed', 'closed'] as const;
export type VpFilter = (typeof VP_FILTERS)[number];

export const VP_DEFAULT_FILTER: VpFilter = 'all';

const GROUPS: Record<VpStatus, Exclude<VpFilter, 'all'>> = {
	Draft: 'open',
	Review: 'open',
	Proposed: 'open',
	Executed: 'executed',
	Rejected: 'closed',
	Withdrawn: 'closed',
	Superseded: 'closed'
};

export function vpStatusGroup(status: VpStatus): Exclude<VpFilter, 'all'> {
	return GROUPS[status];
}

export function parseVpFilter(value: string | null): VpFilter {
	const lowered = value?.toLowerCase() ?? '';
	return (VP_FILTERS as readonly string[]).includes(lowered)
		? (lowered as VpFilter)
		: VP_DEFAULT_FILTER;
}

export function filterVps(proposals: VpSummary[], filter: VpFilter): VpSummary[] {
	if (filter === 'all') return proposals;
	return proposals.filter((p) => vpStatusGroup(p.status) === filter);
}

export function countVpFilters(proposals: VpSummary[]): Record<VpFilter, number> {
	const counts: Record<VpFilter, number> = {
		all: proposals.length,
		open: 0,
		executed: 0,
		closed: 0
	};
	for (const p of proposals) counts[vpStatusGroup(p.status)] += 1;
	return counts;
}
