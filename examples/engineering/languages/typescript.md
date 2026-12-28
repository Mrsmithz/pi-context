# TypeScript

Use the project's package manager, compiler settings and test scripts. Type-check separately when the runtime only strips types.

Treat external data as `unknown` until validated. For example, check that a retry count is a nonnegative integer within the supported range. A type assertion cannot validate a server response.
