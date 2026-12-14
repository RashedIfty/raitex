// scripts/patch-busytex.cjs
// RaiTEX patch for the downloaded BusyTeX pipeline: when the caller disables
// reruns, run the single *final* TeX pass (which writes the PDF) instead of
// the draft-mode first pass that writes nothing. This is what makes the
// one-pass "quick compile" possible. Idempotent; fails loudly if BusyTeX
// changes the code it targets.
const fs = require('fs-extra');
const path = require('node:path');

const PIPELINE = path.resolve(
	__dirname,
	'../public/core/busytex/busytex_pipeline.js',
);
const MARKER = '/* raitex-quick-pass */';
const ORIGINAL =
	'({ exit_code, log: last_log } = run(initial, this.error_messages_fatal));';
const PATCHED = `${MARKER} ({ exit_code, log: last_log } = run(rerun === false ? final_cmd : initial, rerun === false ? this.error_messages_all : this.error_messages_fatal));`;

async function patchBusyTeX() {
	if (!(await fs.pathExists(PIPELINE))) {
		console.log('• BusyTeX pipeline not present, skipping quick-pass patch');
		return;
	}
	const source = await fs.readFile(PIPELINE, 'utf8');
	if (source.includes(MARKER)) {
		console.log('✓ BusyTeX quick-pass patch already applied');
		return;
	}
	const count = source.split(ORIGINAL).length - 1;
	if (count !== 1) {
		throw new Error(
			`BusyTeX quick-pass patch: expected the first-pass line once, found ${count}. Update scripts/patch-busytex.cjs for this BusyTeX version.`,
		);
	}
	await fs.writeFile(PIPELINE, source.replace(ORIGINAL, PATCHED));
	console.log('✓ BusyTeX quick-pass patch applied');
}

module.exports = { patchBusyTeX };

if (require.main === module) {
	patchBusyTeX().catch((err) => {
		console.error(err);
		process.exit(1);
	});
}
