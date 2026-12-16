# Application architecture and data persistence

Linear tracking is optional; [linear.md](linear.md) lists this plan's issues and the linking convention.

Published to `main` December 16, 2026. Source examples were inspected on the
DOE-83 checkout; its demo implementation is preserved separately on
[`DOE-83Spike_Implement_1st_Algorithm_answer`](https://github.com/doesitscript/museboard/tree/0cd29140187fbdf41c4f25c6dca3c9f31c44593a).
Those examples do not establish which demo capabilities are present on `main`.

Created December 15, 2026. **Research and discussion only; implementation is not approved by this packet.**

Purpose: understand MuseBoard's existing structure, translate developer feedback,
and decide whether growing storage needs justify additional database tooling.

- Start with [DISCUSSION.md](DISCUSSION.md) for concise answers and a reply you can share.
- Follow [PLAN.md](PLAN.md) for the research steps and decision criteria.
- Read the [participant follow-up](discussion_red_line.md) and
  [exploratory database/search discussion](discussion_red_line_exploratory.md) for next-use-case ideas.
- Use the [100-point evaluation rubric](evaluation_rubric.md) for DOE-99.
- The [second-pass SQL spike](sql_spike_second_pass.md) preserves the smaller
  proposal; DOE-100 is canceled and retained as history.
- Find tracked work in the [Linear issue key](linear.md).

Linear descriptions and comments are also archived here:
[DOE-99](linear-snapshots/DOE-99.md),
[DOE-100](linear-snapshots/DOE-100.md) and
[DOE-101](linear-snapshots/DOE-101.md).
These include the evaluation worksheets, AI starter prompt, ingestion-requirements
placeholder and laptop/file-storage note. DOE-100 is now canceled in Linear;
its second-pass brief is retained as history. DOE-99 is the active evaluation.

This packet describes inspected source in the DOE-83 checkout, including existing
uncommitted work. It does not establish the state of another checkout or a running
dashboard. No personal database contents or recordings were inspected.
