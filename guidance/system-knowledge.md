## System knowledge authoring guide

Start from a business flow. Show which repositories participate, what passes between them, what must stay true on failure and which tests verify it. Keep local implementation details in the owning repository.

Use `INDEX.md` to route questions to relevant pages. Possible destinations:

- `GLOSSARY.md` — terms shared across services and meanings that differ.
- `services/` — responsibilities, dependencies and repository references.
- `flows/` — business steps, invariants, failure paths and related checks.
- `integrations/` — producers, consumers and links to authoritative API or event contracts, not copies of schemas.
- `testing/` — map flows to actual Robot Framework or Playwright suites and what each asserts. Missing evidence is not missing coverage.
- `incidents/` — recurring failures, reported causes and verified remedies, clearly distinguished.
- `adr/` — cross-service decisions, consequences and status. Never infer approval from code.

On update, trace changed relationships through callers, owners and tests. Repair affected links, retain incident history and link superseded decisions to their successors when known.
