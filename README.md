# Research Connection Engine

Research Connection Engine is a small, dependency-free browser prototype for finding adjacent research collaborators across fields.

It helps a reviewer paste or load researcher profile material, extract concepts and methods, and rank possible collaborators by bridge potential: enough shared ground to make a conversation useful, plus enough methodological or data difference to make the collaboration non-obvious.

This public repository is a clean demo snapshot. It contains only static app code and synthetic demo personas; active private research, planning notes, real profile datasets, and roadmap work are intentionally kept out of this repo.

## What it does

- Extracts concepts, methods, domains, and data assets from researcher text.
- Ranks collaboration candidates by shared concepts, complementary methods, field distance, and evidence quality.
- Separates likely known collaborations from novel discovery leads.
- Shows source-backed rationale and first-conversation prompts.
- Includes a validation loop for yes/maybe/no feedback, reason codes, confidence, and reviewer notes.
- Runs as static HTML, CSS, and JavaScript with no build step.

## Run locally

```sh
python3 -m http.server 5174
```

Then open:

```text
http://localhost:5174
```

The app ships with synthetic demo personas. To use your own data locally, add a reviewed dataset at:

```text
data/researcher-profiles.json
```

Generated datasets should be reviewed before publication. Do not commit private notes, credentials, non-public contact details, interview notes, or internal planning material.

## Project status

This is an experimental open-source prototype. The matching engine is intentionally auditable and conservative; it is meant to produce reviewable leads, not automated claims that two people should collaborate.

The public version is intentionally minimal: a browser UI, synthetic examples, and inspectable matching heuristics.

## Maintainers

- Theshan-eth
- clara-coderdev

## License

MIT
