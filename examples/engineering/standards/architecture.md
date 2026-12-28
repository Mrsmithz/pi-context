# Architecture

Identify which component owns each state change. Before moving a responsibility, trace one success path and one failure path through the callers.

For example, if both a client and a queue retry a failed delivery, the attempts can multiply. Establish which layer owns retries and how callers know whether a request already took effect.

Record consequential trade-offs in the project's decision records. Separate observed behavior from documented rationale. Don't infer approval from code alone.
