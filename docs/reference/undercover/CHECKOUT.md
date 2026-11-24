```sh
# Set the shell's working directory so subsequent Git commands target this repository.
cd /Users/joshc/develop/undercover

# Define the branch name for shell expansion; export also passes it to child processes.
export COURSE_BRANCH="week1day5-end"

# Show the current branch and differences between HEAD, the index and the working tree.
git status

# Download objects from your fork and update local origin/* remote-tracking references.
# This does not check out a branch or merge changes into your working tree.
git fetch origin

# Download objects from Ed's repository and update local upstream/* references.
git fetch upstream

# Create and check out a local branch at origin/$COURSE_BRANCH, tracking that remote branch.
# The -b option requires that this local branch name does not already exist.
git checkout -b "$COURSE_BRANCH" --track "origin/$COURSE_BRANCH"

# Integrate Ed's branch only if no merge commit is needed: fast-forward the current
# branch to that commit, or report it already includes those commits; reject divergence.
git merge --ff-only "upstream/$COURSE_BRANCH"

# Merge local main into the current lesson branch using a merge commit even when
# a fast-forward is possible; update the index and files, but pause before committing.
git merge --no-ff --no-commit main

# Inspect the pending merge, including staged changes and any unmerged paths.
git status

# Resolve any conflicts before continuing.

# Stage modifications and deletions of tracked files, including resolved conflicts.
# New untracked files are not added by -u.
git add -u

# Check the staged diff for introduced conflict markers and whitespace errors;
# a nonzero exit status means the reported problems need correction.
git diff --cached --check

# Continue only after the check passes and the merged changes are reviewed.

# Commit the staged snapshot and advance the current branch; a pending merge records
# both parent commits. The shell substitutes COURSE_BRANCH into the commit message.
git commit -m "Merge local adaptations into $COURSE_BRANCH"

# Publish the named branch and its required objects to your fork; -u configures
# origin/$COURSE_BRANCH as its upstream for later git push and git pull commands.
git push -u origin "$COURSE_BRANCH"
```
