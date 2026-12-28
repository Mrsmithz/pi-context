# Checkout automation

| Repository | Entry point | What to check |
| --- | --- | --- |
| `robot-automation` | `suites/checkout/retry.robot` | Retry the request after a simulated lost response and assert a single authorization. |
| `browser-tests` | `tests/checkout/retry.spec.ts` | Retry from the UI and check the customer sees one order confirmation. |

The browser check cannot establish the number of payment authorizations. Inspect both suites before claiming coverage of the [checkout flow](../flows/checkout.md). Run instructions and fixtures belong in each test repository.
