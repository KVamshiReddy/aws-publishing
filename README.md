# Workshop Assets (S3-synced, gitignored)

This directory is synced to S3 and downloaded onto participant EC2 instances during bootstrap.

## Layout

```
assets/
  taskflow/              ← clean starting state (no CLAUDE.md, no .claude/)
  snapshots/
    clean/               ← same as taskflow/ — bare starting point
    after-fundamentals/  ← includes CLAUDE.md, .claude/ with agents/skills/hooks/rules, src/app.js split, first Jest test
    after-sdlc3/         ← end-of-Phase-3: requirements, architecture, ADR, task-comments implemented with tests
```

## Syncing to S3

From the workshop repo root:

```bash
# Upload to S3
aws s3 sync ./assets s3://ws-assets-us-east-1/23f491af-bf9c-4d3c-bfb4-bab78434f598 --delete

# Download from S3
aws s3 sync s3://ws-assets-us-east-1/23f491af-bf9c-4d3c-bfb4-bab78434f598 ./assets --delete
```

## Participant Usage

On the EC2 instance, assets are at `/workshop/`. Participants run:

```bash
# Start fresh
cp -R /workshop/taskflow ~/taskflow
cd ~/taskflow
npm install

# Catch up to a specific phase
cp -R /workshop/snapshots/after-fundamentals ~/taskflow
cd ~/taskflow
npm install
```

## No node_modules

Snapshots do not include `node_modules/`. Participants run `npm install` after copying.
