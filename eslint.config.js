const tseslint = require('typescript-eslint');
const globals = require("globals");

module.exports = tseslint.config(
    {
        files: ['**/*.{ts,tsx}'],
        extends: [
            tseslint.configs.recommended,
        ],
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
            },
            parserOptions: {
                project: true,
                tsconfigRootDir: __dirname,
            },
        },
        rules: {
            '@typescript-eslint/no-unused-vars': 'warn',
            '@typescript-eslint/no-explicit-any': 'warn',
            '@typescript-eslint/no-require-imports': 'off',
        },
    },
    {
        files: ['*.js'],
        languageOptions: {
            globals: {
                ...globals.node,
            },
        },
    }
);
