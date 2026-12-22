# Contributing

Open a pull request into `main`. Name an issue in the description (`Closes #n`, `Refs #n`, or `No issue: <reason>`).

| To change                                          | Edit                                                                                                                                 |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| A command, the fundi agent, a manifest or a README | The files in `plugins/`                                                                                                              |
| The house-rules hooks                              | `plugins/mzizi-dev/hooks/`                                                                                                           |
| A skill                                            | Not here. `plugins/*/skills/` is a copy of `@nyuchi/mzizi-skills`; open an issue saying what is wrong and it is fixed in the package |
| A component or a token                             | [`mzizi-dev/mzizi-registry`](https://github.com/mzizi-dev/mzizi-registry)                                                            |

A change to a plugin raises its `version` and adds a section to `CHANGELOG.md`. People who have it installed receive a change only when the version moves.

Before you push:

```sh
node --test "tests/*.test.mjs"
node scripts/sync-skills.mjs --check
claude plugin validate .
claude plugin validate plugins/mzizi
claude plugin validate plugins/mzizi-dev
claude plugin test plugins/mzizi-dev
```
