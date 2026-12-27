---
name: backlog-item
description: Record bugs, outdated dependencies, contract problems with chat-front and possible failures of chat-back as GitHub issues with gh. Use when the user asks to note down or record a problem, to open an issue, or to review the code and turn what is found into issues.
---

# Backlog item

GitHub issues are the only backlog of this repository. This skill records problems. It never fixes them, and it never commits, pushes or opens pull requests.

## Before you start
- Call `gh` by name, never by its full path: the permission rules of `.claude/settings.json` match on how the command starts. If `gh` is not found, or `gh auth status` fails, stop and tell the user.
- The repository is public, and so is everything in an issue: no secrets, tokens or personal data. Put every word that starts with `@` in backticks (`@types/express`), or GitHub may notify a user.

## 1. Find and check
If the user names a problem, check that one. If they ask for a review, look at these four areas:

| Area | What to look at |
|---|---|
| Errors | Wrong behavior you can reproduce or prove from the code |
| Dependencies | `npm outdated`, `npm audit`, and packages that neither `src/` nor the `package.json` scripts use |
| Contract with chat-front | Routes, socket events, models and error codes that don't match the client. `CLAUDE.md` lists the paired files |
| Possible failures | Client data used without validation, unhandled errors, sockets that are never answered, state never cleaned up, hardcoded values, missing tests |

- Check in the code what you are going to claim (files, functions, behavior), and say what you could not verify.
- One issue per problem. Dependencies that have to be updated together are one issue, not one per package.
- To check something that needs the server running, tell the user what to run and wait for the result. Don't start it.
- If the fix also needs a change in chat-front, say so in the issue. The change there is a separate issue in that repository: suggest it to the user, don't create it from here.
- Ask if something important is missing, such as the steps to reproduce or the expected behavior.

## 2. Look for duplicates
Run `gh issue list --state all --search "<keywords>"`, and `gh issue view <N>` for the likely matches. If an issue already covers it, tell the user and leave it out.

## 3. Pick one label
Check the existing ones with `gh label list`. Use the first of these that fits:

| Label | When |
|---|---|
| `bug` | Something behaves wrongly |
| `dependencies` | Updating, replacing or removing packages |
| `tech-debt` | Types, tests, tooling or refactors, with no change for the client |
| `enhancement` | New or better behavior |

If the label does not exist yet, propose it (name, color and description) and create it with `gh label create` only after the user approves it.

## 4. Show the draft and wait for approval
If there are several problems, first show a numbered list with the title and label of each one, and let the user choose. Then show the drafts in groups of five at most.

Write the issue in English. Show the user, in the chat:
- **Title**: short, with no final period
- **Label**
- **Body**, complete, exactly as it will be sent, with these sections (leave out the empty ones): `## Problem`, `## Proposal`, `## To decide`, `## Notes` (files, how it was checked, related issues as `#N`, or `antonio06/chat-front#N` for the client)

Then stop and wait for explicit approval. If the user changes anything, show that draft again. The permission prompt of `gh issue create` is not that approval: it does not show the body.

## 5. Create the issue
For each approved draft:

1. Write the body to a file in the scratchpad directory with the Write tool, not inside the repository.
2. Run `gh issue create --title "<title>" --label <label> --body-file "<path to the file>"`.
3. The output is the URL of the issue. Its last segment is the number `N`. Never guess it.

If the command fails, check `gh issue list --state all --limit 10` before retrying, so the issue is not created twice.

Finally, give the user the URL and label of each issue, and say which one you would do first and why.

## Working on an issue
It is not part of this skill. Follow "Ramas" in `CLAUDE.md`: one local branch per issue, created from a clean `master`.
