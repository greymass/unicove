<script lang="ts">
	import { getContext } from 'svelte';
	import { Button, Card, Stack } from '@wharfkit/svelte-components';
	import { page } from '$app/state';
	import { formatDateTime } from '$lib/utils/intl';
	import type { UnicoveContext } from '$lib/state/client.svelte';
	import VpStatusChip from '$lib/components/vp/VpStatusChip.svelte';
	import { vpCardText } from '$lib/vp/card';
	import { parseVpDate } from '$lib/vp/dates';
	import { countVpFilters, filterVps, parseVpFilter, VP_DEFAULT_FILTER } from '$lib/vp/filter';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	const { data }: Props = $props();
	const context = getContext<UnicoveContext>('state');
	const { urlPath } = context;

	const locale = $derived(page.params.locale ?? 'en');
	const formatDate = (value: string) =>
		formatDateTime(parseVpDate(value), locale, { dateStyle: 'medium', timeStyle: undefined });

	const filter = $derived(parseVpFilter(page.url.searchParams.get('status')));
	const counts = $derived(countVpFilters(data.proposals));
	const visible = $derived(filterVps(data.proposals, filter));
	const filterHref = (value: string) =>
		value === VP_DEFAULT_FILTER ? page.url.pathname : `${page.url.pathname}?status=${value}`;
	const filterOptions = $derived(
		[
			{ value: 'all', text: `All (${counts.all})` },
			{ value: 'open', text: `In progress (${counts.open})` },
			{ value: 'executed', text: `Executed (${counts.executed})` },
			{ value: 'closed', text: `Closed (${counts.closed})` }
		].filter(
			(o) => o.value === 'all' || o.value === filter || counts[o.value as keyof typeof counts]
		)
	);
</script>

<Stack>
	{#if data.error}
		<Card>
			<Stack class="items-start gap-2">
				<h2 class="text-title">Proposal list unavailable</h2>
				<p class="text-muted">{data.error}</p>
				<a class="text-primary hover:underline" href={page.url.pathname} data-sveltekit-reload>
					Try again
				</a>
			</Stack>
		</Card>
	{:else if data.proposals.length === 0}
		<Card>
			<Stack class="gap-2">
				<h2 class="text-title">No published proposals</h2>
				<p class="text-muted">
					Proposals appear here once they are published for public review in the proposals
					repository.
				</p>
			</Stack>
		</Card>
	{:else}
		<menu aria-label="Filter proposals by status" class="flex flex-wrap gap-2">
			{#each filterOptions as option (option.value)}
				<li>
					<Button
						variant="pill"
						aria-current={filter === option.value ? 'page' : undefined}
						href={filterHref(option.value)}
						data-sveltekit-noscroll
						data-sveltekit-replacestate
					>
						{option.text}
					</Button>
				</li>
			{/each}
		</menu>
		{#if visible.length === 0}
			<Card>
				<p class="text-muted">No proposals have this status.</p>
			</Card>
		{/if}
		{#each visible as proposal (proposal.vp)}
			{@const card = vpCardText(proposal, locale)}
			<a class="group block" href={urlPath(`/proposals/${proposal.vp.toLowerCase()}`)}>
				<Card class="group-hover:bg-surface-container transition-colors">
					<Stack class="gap-2">
						<div class="flex flex-wrap items-center gap-3">
							<span class="text-label-sm text-muted">{proposal.vp}</span>
							<VpStatusChip status={proposal.status} />
							<span class="text-muted ml-auto text-sm">
								{#if proposal.updated}
									Updated {formatDate(proposal.updated)}
								{:else}
									Created {formatDate(proposal.created)}
								{/if}
							</span>
						</div>
						<span class="text-title group-hover:underline">{card.title}</span>
						{#if card.excerpt}
							<p class="text-muted line-clamp-2 max-w-[60ch] text-sm">{card.excerpt}</p>
						{/if}
					</Stack>
				</Card>
			</a>
		{/each}
	{/if}
</Stack>
