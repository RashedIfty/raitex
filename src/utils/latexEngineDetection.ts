// src/utils/latexEngineDetection.ts
// Picks a LaTeX engine a document needs, so uploads compile without anyone
// choosing an engine by hand. Only used when the project has no explicit
// engine of its own.
import type { LaTeXEngine } from '../types/latex';

export type EngineNeed = 'xetex' | 'luatex' | null;

const PACKAGE = String.raw`\\(?:usepackage|RequirePackage)\s*(?:\[[^\]]*\])?\s*\{[^}]*`;

const LUA_PATTERNS = [
	/\\directlua\b/,
	new RegExp(
		`${PACKAGE}\\b(?:luacode|luatexja|luaotfload|luatextra|luamplib|lua-ul|luatexbase)\\b`,
	),
	/\\documentclass\s*(?:\[[^\]]*\])?\s*\{\s*ltj[a-z]*\s*\}/,
];

const XETEX_PATTERNS = [
	new RegExp(
		`${PACKAGE}\\b(?:fontspec|unicode-math|polyglossia|xeCJK|xltxtra|xunicode|mathspec|ctex)\\b`,
	),
	/\\documentclass\s*(?:\[[^\]]*\])?\s*\{\s*ctex[a-z]*\s*\}/,
	/\\set(?:main|sans|mono|math)font\b/,
	/\\newfontfamily\b/,
];

/** Removes LaTeX comments (an unescaped % to the end of the line). */
export const stripLatexComments = (source: string): string =>
	source
		.split('\n')
		.map((line) => line.replace(/(^|[^\\])%.*$/, '$1'))
		.join('\n');

/** Which engine family the source needs, or null when any engine will do. */
export const detectEngineNeed = (source: string): EngineNeed => {
	const code = stripLatexComments(source);
	if (LUA_PATTERNS.some((pattern) => pattern.test(code))) return 'luatex';
	if (XETEX_PATTERNS.some((pattern) => pattern.test(code))) return 'xetex';
	return null;
};

/**
 * Upgrades the default engine only when the document needs it, staying on
 * the same TeX Live release where possible. LuaTeX exists only in BusyTeX.
 */
export const resolveEngineForNeed = (
	base: LaTeXEngine,
	need: EngineNeed,
): LaTeXEngine => {
	if (!need) return base;
	if (need === 'luatex') return 'busytex-luatex';
	// fontspec and friends also work under LuaTeX
	if (base === 'busytex-luatex' || base === 'busytex-xetex' || base === 'xetex')
		return base;
	return base.startsWith('busytex-') ? 'busytex-xetex' : 'xetex';
};

/** Files pulled in with \input or \include, as paths relative to the source. */
export const findIncludedTexFiles = (source: string): string[] => {
	const code = stripLatexComments(source);
	const found = new Set<string>();
	for (const match of code.matchAll(
		/\\(?:input|include)\s*\{\s*([^}\s]+)\s*\}/g,
	)) {
		const name = match[1];
		found.add(name.endsWith('.tex') ? name : `${name}.tex`);
	}
	return [...found];
};
