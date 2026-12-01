<script lang="ts">
	import { getContext } from 'svelte';
	import { CircleCheck, CircleSlash } from '@lucide/svelte';
	import { page } from '$app/state';
	import type { UnicoveContext } from '$lib/state/client.svelte';
	import { formatDateTime } from '$lib/utils/intl';
	import { parseMsigApprovals, vpMsigSteps } from '$lib/vp/onchain';
	import type { VpSummary } from '$lib/vp/types';

	interface Props {
		summary: VpSummary;
		basePath: string;
	}

	const { summary, basePath }: Props = $props();
	const context = getContext<UnicoveContext>('state');

	const locale = $derived(context.settings.data.locale);
	const key = $derived(summary.status.toLowerCase());
	const executedSteps = $derived(
		vpMsigSteps(summary, locale).filter((s) => s.status === 'executed' && s.proposer && s.proposal)
	);
	const lastStep = $derived(executedSteps.at(-1) ?? null);
	const txid = $derived(summary.resolution ?? lastStep?.txPath?.split('/').pop() ?? null);
	const replacements = $derived(summary['superseded-by'] ?? []);
	const onMultisigs = $derived(page.url.pathname.startsWith(`${basePath}/multisigs`));

	let executedAt = $state<string | null>(null);
	let executedBy = $state<string | null>(null);

	$effect(() => {
		const step = key === 'executed' ? lastStep : null;
		if (!step) return;
		const controller = new AbortController();
		fetch(context.urlPath(`/api/msig/${step.proposer}/${step.proposal}`), {
			signal: controller.signal
		})
			.then((response) => response.json())
			.then((json) => {
				const msig = parseMsigApprovals(json);
				executedAt = msig?.executedAt ?? null;
				executedBy = msig?.executedBy ?? null;
			})
			.catch(() => {});
		return () => controller.abort();
	});

	// Chain timestamps arrive without a zone marker but are UTC.
	const formatChainDate = (value: string) =>
		formatDateTime(new Date(/[Zz+]/.test(value) ? value : `${value}Z`), locale, {
			dateStyle: 'medium',
			timeStyle: 'short'
		});
</script>

{#if key === 'executed'}
	<div
		class="bg-success-container text-on-success-container flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl px-4 py-3"
		role="status"
	>
		<CircleCheck class="size-5 shrink-0" aria-hidden="true" />
		<div class="min-w-0 flex-1">
			<p class="font-semibold">This proposal was executed on-chain.</p>
			{#if executedAt}
				<p class="text-sm">
					Executed {formatChainDate(executedAt)}
					{#if executedBy}by <a
							class="underline underline-offset-2"
							href={context.urlPath(`/account/${executedBy}`)}>{executedBy}</a
						>{/if}.
					{#if executedSteps.length > 1}
						All {executedSteps.length} multisigs ran.
					{/if}
				</p>
			{/if}
		</div>
		<div class="flex flex-wrap gap-3 text-sm font-semibold">
			{#if txid}
				<a class="underline underline-offset-2" href={context.urlPath(`/transaction/${txid}`)}>
					View the transaction
				</a>
			{/if}
			{#if summary.msigs.length && !onMultisigs}
				<a class="underline underline-offset-2" href="{basePath}/multisigs">View the multisigs</a>
			{/if}
		</div>
	</div>
{:else if key === 'rejected' || key === 'withdrawn' || key === 'superseded'}
	<div
		class="bg-surface-container-high text-on-surface flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl px-4 py-3"
		role="status"
	>
		<CircleSlash class="text-muted size-5 shrink-0" aria-hidden="true" />
		<p class="min-w-0 flex-1 font-semibold">
			{#if key === 'rejected'}
				This proposal was rejected and will not be enacted.
			{:else if key === 'withdrawn'}
				This proposal was withdrawn by its authors and will not be enacted.
			{:else}
				This proposal was superseded and will not be enacted.
			{/if}
		</p>
		{#if replacements.length}
			<div class="flex flex-wrap gap-3 text-sm font-semibold">
				{#each replacements as vp (vp)}
					<a
						class="text-primary hover:underline"
						href={context.urlPath(`/proposals/${vp.toLowerCase()}`)}
					>
						Read {vp}
					</a>
				{/each}
			</div>
		{/if}
	</div>
{/if}
