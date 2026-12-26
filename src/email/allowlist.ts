import PostalMime from 'postal-mime';
import { domainOf, normalizeAddress } from './address';

/**
 * Per-inbox inbound sender allow-list, read from an inbox's `metadata`:
 *   { "allowed_senders": ["a@b.com", ...], "allowed_domains": ["example.com", ...] }
 * A mail is accepted when its envelope-from OR its From-header address matches an
 * allowed sender exactly, or its domain is in allowed_domains. An inbox with neither
 * list configured is not filtered (every sender is accepted), preserving default behavior.
 */
export interface SenderAllowlist {
	senders: Set<string>;
	domains: Set<string>;
}

/** Returns the allow-list, or null when the inbox defines none (→ accept all). */
export function parseSenderAllowlist(metadataJson: string | null | undefined): SenderAllowlist | null {
	let meta: unknown;
	try {
		meta = JSON.parse(metadataJson || '{}');
	} catch {
		return null;
	}
	const m = (meta ?? {}) as Record<string, unknown>;
	const rawSenders = Array.isArray(m.allowed_senders) ? m.allowed_senders : [];
	const rawDomains = Array.isArray(m.allowed_domains) ? m.allowed_domains : [];
	const senders = new Set<string>(rawSenders.map((x) => normalizeAddress(String(x))).filter(Boolean));
	const domains = new Set<string>(rawDomains.map((x) => String(x).trim().toLowerCase()).filter(Boolean));
	if (senders.size === 0 && domains.size === 0) return null;
	return { senders, domains };
}

function matches(addr: string | null | undefined, list: SenderAllowlist): boolean {
	if (!addr) return false;
	const a = normalizeAddress(addr);
	if (!a) return false;
	return list.senders.has(a) || list.domains.has(domainOf(a));
}

/** True when either the envelope sender or the From-header author is allowed. */
export function isSenderAllowed(list: SenderAllowlist, envelopeFrom: string, headerFrom: string | null): boolean {
	return matches(envelopeFrom, list) || matches(headerFrom, list);
}

/** Extract the normalized From-header address from a raw message (null if unparseable). */
export async function firstFromAddress(raw: ArrayBuffer): Promise<string | null> {
	try {
		const parsed = await PostalMime.parse(raw);
		return parsed.from?.address ? normalizeAddress(parsed.from.address) : null;
	} catch {
		return null;
	}
}
