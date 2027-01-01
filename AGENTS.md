# AGENTS.md

This repository follows `docs/SPEC.md` as the single source of truth.

## Rules for AI coding agents

1. Follow `docs/SPEC.md`. If something is missing or contradictory, ask before inventing it.
2. TypeScript strict mode everywhere. No `any`.
3. Every request body, query and param is validated with a Zod schema from `packages/shared`. Web and API import the same schema.
4. Money is always an integer in cents (USD). Never use floats.
5. Authorization is enforced in the API. Hiding a button in the UI is not security.
6. Never trust `price`, `role`, `sellerId` or `userId` sent by the client.
7. Business logic lives in services, not in route handlers.
8. Every list endpoint is paginated.
9. Every phase ends with passing `pnpm lint`, `pnpm typecheck` and `pnpm test`.
10. Do not add dependencies outside section 2 without asking.
