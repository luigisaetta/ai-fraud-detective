# Save your work (optional)

The modules you build in the labs are listed in `.gitignore`:

- `fraud_detective/tools.py` (Lab 1)
- `fraud_detective/agent.py` (Lab 2)
- `fraud_detective/report.py` and `fraud_detective/cli.py` (Lab 3)
- `fraud_detective/decisions.py` (Lab 4)

This is deliberate. The repository must never contain them: whoever clones
it would find the labs already done. So `git status` does not show them, and
`git add .` does not add them. To see them, run:

```bash
git status --ignored fraud_detective
```

## Commit your progress

If you want to keep each lab as a commit, work on a branch of your own and
add the modules with `-f`, which adds a file even when it is ignored:

```bash
git switch -c my-work
git add -f fraud_detective/tools.py
git commit -m "Lab 1: sandbox tools"
```

Do the same after each lab with its modules. To compare your code with the
reference solution, for example after Lab 2:

```bash
diff solutions/lab2/agent.py fraud_detective/agent.py
```

Your branch contains solutions to the labs: keep it in your own clone or
fork, and do not open a pull request with it to the workshop repository.

## Without Git

Copying the modules to a folder outside the repository is enough. Do it
before you copy a reference solution over your code, as in the *Stuck?*
sections of the labs or on the [easy path](easy-path.md).
