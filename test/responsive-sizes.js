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

test("Inter supports dotted feature names in Tailwind 4", { skip: !compile }, async () => {
	const config = { theme: { extend: { interFontFeatures: { "v1.2": ["tnum"] } } } };
	const compiler = await compile(
		`@config "config"; @plugin "inter" { importFontFace: false; }
		.price { @apply font-feature-v1.2; }
		${theme}`,
		{ loadModule: async (id) => ({ module: id === "config" ? config : inter, base: "." }) },
	);
	const css = compiler.build(["font-feature-v1.2", "md:font-feature-v1.2"]);
	assert.ok(css.includes(".font-feature-v1\\.2"));
	assert.ok(css.includes(".md\\:font-feature-v1\\.2"));
	assert.ok(css.includes(".price"));
	assert.equal(css.match(/font-feature-settings: "tnum" 1;/g).length, 3);
});

test("Inter scopes prefixed features in Tailwind 4", { skip: !compile }, async () => {
	const compiler = await compile(
		`@plugin "inter" { importFontFace: false; }
		${theme.replace("@theme", "@theme prefix(tw)")}`,
		{ loadModule: async () => ({ module: inter, base: "." }) },
	);
	const css = compiler.build(["tw:font-feature-default", "tw:md:font-feature-normal"]);
	assert.match(css, /\.tw\\:font-feature-default/);
	assert.match(css, /\.tw\\:md\\:font-feature-normal/);
	// Tailwind may either flatten the scopes or retain the nested & selector.
	assert.match(css, /(?:&|\.tw\\:font-feature-default)\.tw\\:font-inter/);
	assert.match(css, /\.tw\\:font-inter (?:&|\.tw\\:font-feature-default)/);
	assert.doesNotMatch(css, /\.font-inter\b/);
});

test("Inter keeps scoped features in Tailwind 3", { skip: !!compile }, async () => {
	const postcss = require("postcss");
	const tailwind = require("tailwindcss");
	const { css } = await postcss([
		tailwind({
			content: [{ raw: "font-inter font-feature-default" }],
			plugins: [inter({ importFontFace: false })],
		}),
	]).process("@tailwind utilities;", { from: undefined });
	assert.match(css, /\.font-inter \.font-feature-default/);
	assert.match(css, /\.font-inter\.font-feature-default/);
});
