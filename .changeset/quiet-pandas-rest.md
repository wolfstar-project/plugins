---
"@wolfstar/plugin-gateway": patch
---

Make `GatewayClient#rest` a getter, so it type-checks with `@wolfstar/http-framework` 7.1 and later, where the base `Client` declares `rest` as an accessor.
