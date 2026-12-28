# Checkout

The storefront submits an order to `order-service` (`api/orders.yaml`). That service requests authorization from `payment-service` (`api/authorizations.yaml`). The order ID stays the same across retries. Payment authorization has a separate idempotency key.

When changing retry behavior, compare the caller's key generation in `order-service:src/checkout.ts` with the duplicate handling in `payment-service:src/authorize.ts`. If authorization succeeds but the response is lost, a retry must not create a second charge.

See [automated checks](../testing/checkout.md). Confirm the current behavior in the services; do not infer it from a browser assertion alone.
