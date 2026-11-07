# Decision 02: Database & Repository Architecture

## Context
The application needs to store content sets, subjects, topics, questions, user attempts, and topic analytics.
We need an architecture that supports:
1. Zero AWS credentials required for day-one local development and automated testing.
2. Production deployment capability (DynamoDB serverless on AWS).
3. Complex queries: random question sampling per topic, filtering out questions seen in the last $N$ quizzes.

## Decision
We implement a strict **Repository Pattern** (`ICseRepository`):
1. **Local Development / Offline Store:** `MemoryCseRepository`, which reads and writes to `.data/cse-db.json`. Any team member or AI agent can run the full app locally immediately with `npm run dev` and `npm run test` without AWS credentials or Docker.
2. **Production Store:** `DynamoDbCseRepository` leveraging AWS SDK v3 (`@aws-sdk/lib-dynamodb`). To enable efficient random sampling without scanning, we maintain indexed question ID sets partitioned by `Subject#Topic#Level`.
3. Switchable via environment variable: `DATA_STORE=memory` (default) or `DATA_STORE=dynamo`.

## Consequences
- Clean separation between storage concerns and business logic.
- Blazing-fast unit and integration testing without mock servers.
- Seamless upgrade path if migrating to serverless Postgres (Supabase/Neon) in the future.

