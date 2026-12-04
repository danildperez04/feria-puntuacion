/** Conventional Commits with a mandatory scope (ADR-0009, playbook docs/05 §2). */
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'build',
        'ci',
        'chore',
        'revert',
      ],
    ],
    'scope-enum': [
      2,
      'always',
      [
        // Domain of this project: one scope per module (kebab-case). Add here.
        'vote',
        'admin',
        // Cross-cutting: do not remove.
        'api',
        'web',
        'db',
        'deps',
        // Dependabot uses `deps-dev` for development dependencies.
        'deps-dev',
        'docs',
        'cicd',
        'repo',
      ],
    ],
    // Scope is mandatory: it orders the CHANGELOG and the history.
    'scope-empty': [2, 'never'],
    'scope-case': [2, 'always', 'kebab-case'],
    'subject-case': [2, 'always', 'lower-case'],
    'header-max-length': [2, 'always', 100],
    'body-max-line-length': [2, 'always', 100],
  },
};
