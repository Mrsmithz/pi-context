# Testing

For a bug, reproduce the failure with a focused test before changing production code. Assert the externally visible result, then rerun the test and the relevant project checks.

For a delivery retry, simulate a timeout after the first write. Retry with the same identifier and verify that only one delivery is recorded. Also verify that a new identifier still works. Use a fake clock or controlled responses instead of sleeping.
