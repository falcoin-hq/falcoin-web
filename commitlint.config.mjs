const commitlintConfig = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      2,
      "always",
      [
        "auth",
        "users",
        "dashboard",
        "accounts",
        "ui",
        "config",
        "types",
        "deps",
        "deps-dev",
        "deploy",
        "i18n",
        "docs",
      ],
    ],
    "subject-case": [2, "always", "lower-case"],
    "header-max-length": [2, "always", 72],
  },
};

export default commitlintConfig;
