# Security Specification — Studio Games Store

## Data Invariants
1. Only verified admins (`request.auth.token.email_verified == true` and email `saskamods@gmail.com` or UID in `/admins/{uid}`) may create, update, or delete `/config/store`, `/categories/*`, `/products/*`, and `/paymentMethods/*`.
2. A `/products/{productId}` cannot be created unless its `categoryId` exists in `/categories/{categoryId}`.
3. Customers may create `/orders/{orderId}` only with `status == 'pending_wa'`, `createdAt == request.time`, `updatedAt == request.time`, an existing active product, and authoritative `unitPrice` + `totalAmount` matching `/products/{productId}`.
4. Customer PII in `/orders/{orderId}` (`customerWhatsapp`, `accountNumber`, `accountName`, `gameId`, `nickname`, `notes`) is readable, updatable, and deletable exclusively by admins.
5. Public `/orderStatuses/{orderCode}` exposes zero PII, disables `list` queries, requires exact `orderCode` match (`^PA-[0-9]{6}-[0-9]{4}$`), and must be created atomically alongside `/orders/{orderId}` (enforced with `existsAfter`/`getAfter`).
6. No client can create, modify, or delete `/admins/{uid}` documents or self-assign admin roles.
7. Every write validates strict keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), types, string/list size bounds, and valid document IDs (`isValidId`).

## Dirty Dozen Adversarial Payloads
1. Unauthenticated write to `/config/store` (`PERMISSION_DENIED`).
2. Authenticated non-admin write to `/products/prod-rd-1b-topup` (`PERMISSION_DENIED`).
3. Admin email spoofing with `email_verified: false` attempting `/config/store` update (`PERMISSION_DENIED`).
4. Shadow field injection (`isVerified: true`) on `/orders/{orderId}` create (`PERMISSION_DENIED`).
5. Price tampering (`unitPrice: 1, totalAmount: 1`) on `/orders/{orderId}` create (`PERMISSION_DENIED`).
6. Forged initial order status (`status: 'completed'`) on `/orders/{orderId}` create (`PERMISSION_DENIED`).
7. Non-admin `get` or `list` on `/orders` containing customer PII (`PERMISSION_DENIED`).
8. Public `list` scraping query on `/orderStatuses` (`PERMISSION_DENIED`).
9. Orphaned `/orderStatuses/{orderCode}` create without paired atomic `/orders/{orderId}` write (`PERMISSION_DENIED`).
10. Client-forged timestamp (`createdAt: '2020-01-01'`) on `/orders/{orderId}` create (`PERMISSION_DENIED`).
11. Oversized ID / junk-character poisoning (`id: 'bad/id!'`) on `/products/{productId}` (`PERMISSION_DENIED`).
12. Value poisoning (`price: 'free'` or `price: -500`) on `/products/{productId}` update (`PERMISSION_DENIED`).
