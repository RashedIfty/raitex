import {
	detectEngineNeed,
	findIncludedTexFiles,
	resolveEngineForNeed,
	stripLatexComments,
} from '../../../src/utils/latexEngineDetection';

describe('detectEngineNeed', () => {
	it('needs nothing special for a plain pdfLaTeX document', () => {
		expect(
			detectEngineNeed(
				'\\documentclass{article}\n\\usepackage{pgfplots}\n\\pgfplotsset{compat=1.17}\n',
			),
		).toBeNull();
	});

	it('needs XeTeX for fontspec, unicode-math and font commands', () => {
		expect(detectEngineNeed('\\usepackage{fontspec}')).toBe('xetex');
		expect(detectEngineNeed('\\usepackage[math-style=ISO]{unicode-math}')).toBe('xetex');
		expect(detectEngineNeed('\\usepackage{amsmath, polyglossia}')).toBe('xetex');
		expect(detectEngineNeed('\\setmainfont{Times New Roman}')).toBe('xetex');
		expect(detectEngineNeed('\\documentclass[UTF8]{ctexart}')).toBe('xetex');
	});

	it('needs LuaTeX for Lua code, even when fontspec is also loaded', () => {
		expect(detectEngineNeed('\\directlua{tex.print("hi")}')).toBe('luatex');
		expect(detectEngineNeed('\\usepackage{fontspec}\n\\usepackage{luacode}')).toBe('luatex');
	});

	it('ignores commented-out packages but not escaped percent signs', () => {
		expect(detectEngineNeed('% \\usepackage{fontspec}\n')).toBeNull();
		expect(detectEngineNeed('50\\% done \\usepackage{fontspec}')).toBe('xetex');
		expect(stripLatexComments('a % b\nc\\% d % e')).toBe('a \nc\\% d ');
	});

	it('does not confuse similar package names', () => {
		expect(detectEngineNeed('\\usepackage{fontspecial}')).toBeNull();
	});
});

describe('resolveEngineForNeed', () => {
	it('keeps the default engine when nothing special is needed', () => {
		expect(resolveEngineForNeed('busytex-pdftex', null)).toBe('busytex-pdftex');
		expect(resolveEngineForNeed('pdftex', null)).toBe('pdftex');
	});

	it('stays on the same TeX Live release for XeTeX', () => {
		expect(resolveEngineForNeed('busytex-pdftex', 'xetex')).toBe('busytex-xetex');
		expect(resolveEngineForNeed('pdftex', 'xetex')).toBe('xetex');
		expect(resolveEngineForNeed('busytex-luatex', 'xetex')).toBe('busytex-luatex');
	});

	it('uses BusyTeX LuaTeX whenever Lua is needed', () => {
		expect(resolveEngineForNeed('pdftex', 'luatex')).toBe('busytex-luatex');
		expect(resolveEngineForNeed('busytex-xetex', 'luatex')).toBe('busytex-luatex');
	});
});

describe('findIncludedTexFiles', () => {
	it('lists input and include targets with a .tex extension, skipping comments', () => {
		expect(
			findIncludedTexFiles('\\input{preamble}\n\\include{chapters/intro.tex}\n% \\input{old}'),
		).toEqual(['preamble.tex', 'chapters/intro.tex']);
	});
});
