import shaunburdick from 'eslint-config-shaunburdick';
import globals from 'globals';

export default [
    ...shaunburdick.config.js,
    {
        // ESLint 9 did not lint .d.ts files; index.d.ts is hand-written
        // declarations with no TS project, so exclude it explicitly.
        // coverage/ is nyc output, not source.
        ignores: ['index.d.ts', 'coverage/**'],
    },
    {
        files: ['**/*.js'],
        languageOptions: {
            sourceType: 'commonjs',
            globals: {
                ...globals.node,
            },
        },
        rules: {
            // CommonJS by design: no "type": "module" in package.json and
            // the entry point is consumed with require().
            'unicorn/prefer-module': 'off',
        },
    },
    {
        files: ['index.js'],
        rules: {
            // The conversion chains predate the replaceAll style rules.
            // Rewriting them is not a dependency-update change.
            'unicorn/prefer-string-replace-all': 'off',
            'unicorn/new-for-builtins': 'off',
            'unicorn/no-negated-condition': 'off',
        },
    },
    {
        files: ['test.js'],
        rules: {
            // Tape fixtures repeat literals/URLs and keep each case in one
            // callback; test.js sits at the repo root, outside the config's
            // test-file patterns.
            'sonarjs/no-duplicate-string': 'off',
            'unicorn/prefer-https': 'off',
            'llm-core/max-function-length': 'off',
            'llm-core/no-magic-numbers': 'off',
        },
    },
];
