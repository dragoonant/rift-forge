# Takedown Procedure

If a rights holder requests removal or modification of **Rift Forge**:

1. Disable GitHub Pages (if published) and archive or delete the repository:
   ```bash
   gh repo edit dragoonant/rift-forge --visibility private
   # or full deletion if requested:
   gh repo delete dragoonant/rift-forge --yes
   ```
2. Remove any local build artifacts (`dist/`) and gitignored source files (`docs/sources/`).
3. Contact: `evilgouki` via repository issue tracker.
