# Code review

Compare the diff with the requested behavior. Trace changed assumptions into callers and tests. For each finding, give a location, a concrete trigger and the impact. Separate correctness issues from optional improvements.

For example: “The retry creates a new delivery ID. If the first response is lost after storage succeeds, the second request creates a duplicate.” Point to the missing regression case in the [testing guide](../standards/testing.md).

Keep review-only tasks read-only. State which checks you ran and what remains unverified.
