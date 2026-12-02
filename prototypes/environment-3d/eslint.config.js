import tseslint from 'typescript-eslint';

const noComments = {
  rules: {
    'no-comments': {
      create: (context) => ({
        Program: () => {
          for (const comment of context.sourceCode.getAllComments()) {
            context.report({ loc: comment.loc, message: 'Los comentarios no están permitidos' });
          }
        },
      }),
    },
  },
};

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,js}'],
    plugins: { local: noComments },
    rules: { 'local/no-comments': 'error' },
  },
  {
    files: ['src/environment/**/*.ts'],
    ignores: ['src/environment/**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['**/player/**', '**/gateway/**', '**/hud/**', '**/fixtures/**'],
          message: 'El entorno no depende de otros módulos',
        }],
      }],
    },
  },
  {
    files: ['src/**/*.ts'],
    rules: {
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-function-return-type': ['error', { allowExpressions: true }],
    },
  },
);
