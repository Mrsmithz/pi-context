# Rust

Use the repository's toolchain and feature flags. In a workspace, start with the affected crate's tests and include consumers when a public API changes.

Represent expected failures with `Result`. If callers must distinguish a timeout from invalid input, expose that distinction in the error type rather than requiring them to parse a message.
