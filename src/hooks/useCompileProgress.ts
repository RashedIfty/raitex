// src/hooks/useCompileProgress.ts
// An estimated percentage for a running compile. TeX does not report its own
// progress, so the estimate comes from how long the same kind of compile took
// last time for this project, held below 100% until the compile finishes.
import { useEffect, useRef, useState } from 'react';

export type CompileMode = 'quick' | 'full';

const DEFAULT_MS: Record<CompileMode, number> = { quick: 12000, full: 45000 };
const storageKey = (scope: string, mode: CompileMode) =>
	`raitex-compile-durations:${scope}:${mode}`;

const readRecent = (scope: string, mode: CompileMode): number[] => {
	try {
		const parsed = JSON.parse(
			localStorage.getItem(storageKey(scope, mode)) ?? '[]',
		);
		return Array.isArray(parsed)
			? parsed.filter((ms) => Number.isFinite(ms) && ms > 500)
			: [];
	} catch {
		return [];
	}
};

/** The fastest of the last three runs, so one slow first run (downloads) does not stick. */
const readExpected = (scope: string, mode: CompileMode): number => {
	const recent = readRecent(scope, mode);
	return recent.length ? Math.min(...recent) : DEFAULT_MS[mode];
};

const recordDuration = (scope: string, mode: CompileMode, ms: number) => {
	const recent = [...readRecent(scope, mode), ms].slice(-3);
	localStorage.setItem(storageKey(scope, mode), JSON.stringify(recent));
};

/** 0-90% across the expected time, then creeping towards 99%. */
export const estimatePercent = (
	elapsedMs: number,
	expectedMs: number,
): number => {
	if (expectedMs <= 0) return 0;
	const ratio = elapsedMs / expectedMs;
	const value = ratio <= 1 ? 90 * ratio : 90 + 9 * (1 - Math.exp(-(ratio - 1)));
	return Math.max(0, Math.min(99, Math.floor(value)));
};

/**
 * Returns the estimated percent while `isCompiling` is true, otherwise null.
 * `scope` identifies the project and engine; `modeRef` says what kind of
 * compile is starting (quick auto-compile or a full build).
 */
export const useCompileProgress = (
	isCompiling: boolean,
	scope: string,
	modeRef: { current: CompileMode },
): number | null => {
	const [percent, setPercent] = useState<number | null>(null);
	const run = useRef<{ start: number; mode: CompileMode } | null>(null);

	useEffect(() => {
		if (!isCompiling) {
			const finished = run.current;
			if (finished) {
				const took = Date.now() - finished.start;
				if (took > 500) recordDuration(scope, finished.mode, took);
				run.current = null;
			}
			setPercent(null);
			return;
		}

		const mode = modeRef.current;
		const start = Date.now();
		const expected = readExpected(scope, mode);
		run.current = { start, mode };
		setPercent(0);
		const timer = window.setInterval(() => {
			setPercent(estimatePercent(Date.now() - start, expected));
		}, 250);
		return () => window.clearInterval(timer);
	}, [isCompiling, scope, modeRef]);

	return percent;
};
