# Mzizi plugin

Mzizi for coding agents. Install it and Claude Code or Codex knows how to build with [Mzizi](https://mzizi.dev), the open design system, component registry and programming language of the Bundu Foundation: which component to use, what it looks like in Rust, Astro or React, and which sizes and colours keep a screen readable. It is free and needs no account.

## Install

**Claude Code**, in a session:

```text
/plugin marketplace add mzizi-dev/mzizi-plugin
/plugin install mzizi@mzizi
```

**Codex**, in a terminal:

```sh
codex plugin marketplace add mzizi-dev/mzizi-plugin
codex plugin add mzizi@mzizi
```

If you already installed Mzizi from `mzizi-dev/mzizi-registry`, you have nothing to do: that marketplace now points here. To move over yourself, run `/plugin marketplace remove mzizi`, then the two lines above. Removing a marketplace also removes its plugins, so the second line is needed too.

## What you get

| Plugin                             | For                            | What is in it                                                                                                                                                    |
| ---------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`mzizi`](./plugins/mzizi)         | Anyone building with Mzizi     | Seven skills, `/mzizi:component`, `/mzizi:scaffold`, the fundi agent and the [Mzizi MCP](https://docs.mzizi.dev/toolchain/mcp). It runs nothing on your machine. |
| [`mzizi-dev`](./plugins/mzizi-dev) | People working on Mzizi itself | Five workflow skills with their shell scripts, and the house-rules hooks. Claude Code only.                                                                      |

They are two plugins so that the one most people want stays free of scripts.

## How it stays current

The skills are written in one place and published to npm as [`@nyuchi/mzizi-skills`](https://www.npmjs.com/package/@nyuchi/mzizi-skills). When a new version is published, [a workflow](./.github/workflows/follow-skills.yml) here copies it in, raises both plugins' versions, adds the changelog entry and opens a pull request that merges once every check passes. Component data is not copied at all: the plugin asks the Mzizi MCP, which reads [the registry](https://github.com/mzizi-dev/mzizi-registry).

## Contributing

[CONTRIBUTING.md](./CONTRIBUTING.md) says where each part is edited. Report a security problem to <security@nyuchi.com>, not in an issue ([SECURITY.md](./SECURITY.md)).

Apache-2.0. Copyright 2026 Bundu Foundation.
