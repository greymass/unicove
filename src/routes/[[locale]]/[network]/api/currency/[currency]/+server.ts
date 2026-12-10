import { json } from '@sveltejs/kit';

import { getCacheHeaders } from '$lib/utils';
import { TokenDataSources, TokenPair } from '$lib/types/token';
import { Asset, TimePointSec } from '@wharfkit/session';
import { Currencies, SupportedCurrencies } from '$lib/types/currencies';
import type { RequestEvent } from './$types';

interface FiatRates {
	date: string;
	rates: Record<string, number>;
}

// Tried in order, both return the same response shape
const RATE_SOURCES = [
	'https://api.frankfurter.dev/v1/latest',
	'https://allratestoday.com/api/compat/frankfurter/latest'
];

async function fetchRates(
	fetch: RequestEvent['fetch'],
	base: string
): Promise<FiatRates | undefined> {
	for (const source of RATE_SOURCES) {
		try {
			const response = await fetch(`${source}?base=${base}`, {
				signal: AbortSignal.timeout(5000)
			});
			if (!response.ok) {
				throw new Error(`HTTP ${response.status}`);
			}
			const data = (await response.json()) as FiatRates;
			if (!data.rates || !data.date) {
				throw new Error('Unexpected response');
			}
			return data;
		} catch (error) {
			console.error(`Error fetching exchange rates from ${source}:`, error);
		}
	}
}

export async function GET({ fetch, params }: RequestEvent) {
	const currency = params.currency.toUpperCase() as SupportedCurrencies;
	if (!params.currency || Currencies[currency] === undefined) {
		return json({
			code: 404,
			message: 'Currency not found'
		});
	}
	const data = await fetchRates(fetch, params.currency);
	if (!data) {
		return json(
			{
				code: 502,
				message: 'Exchange rates unavailable'
			},
			{ status: 502 }
		);
	}
	const pairs = Object.keys(data.rates).map((rate) => {
		return TokenPair.from({
			base: {
				id: {
					symbol: '4,USD'
				}
			},
			quote: {
				id: {
					symbol: `4,${rate}`
				}
			},
			price: Asset.fromFloat(data.rates[rate], `4,${rate}`),
			updated: TimePointSec.from(new Date(data.date))
		});
	});
	return json(
		TokenDataSources.from({
			ts: new Date(),
			pairs
		}),
		{
			headers: getCacheHeaders(300)
		}
	);
}
