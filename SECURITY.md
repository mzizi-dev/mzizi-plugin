# Security policy

Report a vulnerability to **<security@nyuchi.com>**. Do not open a public issue for it.

- **`mzizi`** is Markdown, images and one connection, to `https://mcp.mzizi.dev/mcp`. It ships no script and no hook, and a test keeps it that way.
- **`mzizi-dev`** ships shell scripts and a hooks module that run on your machine. Its README says what each one does.
- The skills are copied from one npm package at a pinned version and sha512 hash (`skills.json`). CI fails if any byte differs.
