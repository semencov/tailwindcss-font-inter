const assert = require("node:assert/strict");
const test = require("node:test");
const { compile } = require("tailwindcss");
const inter = require("../src");

const theme = `
	@theme {
		--breakpoint-md: 48rem;
		--text-sm: 0.875rem;
		--text-lg: 1.125rem;
		--spacing: 0.25rem;
	}
	@tailwind utilities;
`;

test("Inter leaves responsive sizes to Tailwind 4", { skip: !compile }, async () => {
	const native = await compile(theme);
	const withInter = await compile(
		`@plugin "inter" { importFontFace: false; } ${theme}`,
		{ loadModule: async () => ({ module: inter, base: "." }) },
	);
	const candidates = ["font-inter", "text-sm", "md:text-[21px]", "md:text-lg/6"];
	const css = withInter.build(candidates);
	assert.match(css, /font-family: Inter/);
	assert.match(css, /font-size: 21px/);
	assert.match(css, /font-size: var\(--text-lg\)/);
	// No extra declarations scoped to .font-inter or its descendants.
	const sizes = /font-size:\s*[^;]+;/g;
	assert.deepEqual(css.match(sizes), native.build(candidates).match(sizes));
});
