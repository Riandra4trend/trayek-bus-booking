import { useEffect, useState } from "react";
import { formatCountdown } from "../../../../lib/format";

const TICK_MS = 1_000;
const URGENT_MS = 2 * 60_000;

export type TCountdown = {
	remainingMs: number;
	label: string;
	urgent: boolean;
	expired: boolean;
	progress: number;
};

export const countdownAt = (expiresAt: number, now: number, totalMs: number): TCountdown => {
	const remainingMs = Math.max(0, expiresAt - now);
	return {
		remainingMs,
		label: formatCountdown(remainingMs),
		urgent: remainingMs > 0 && remainingMs <= URGENT_MS,
		expired: remainingMs === 0,
		progress: totalMs <= 0 ? 0 : Math.min(1, remainingMs / totalMs),
	};
};

export const useCountdown = (expiresAt: number, totalMs: number): TCountdown => {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);
		return () => window.clearInterval(timer);
	}, []);
	return countdownAt(expiresAt, now, totalMs);
};
