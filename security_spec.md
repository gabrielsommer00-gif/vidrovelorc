# Security Specification — Vidrovel Comercial & Orçamentos

## 1. Data Invariants
1. **Open Commercial Operation with Validated Operator Attribution**: The platform operates without user login or password barriers. Before accessing the workspace, the operator identifies as one of the authorized estimators (`caroline-oliveira` or `natalia-de-jesus`), and every new document (`createdBy`, `updatedBy`, `responsibleUid`, `actorUid`) is validated against these operator identifiers.
2. **Legacy Credential Isolation**: Any legacy `/users/{userId}` documents are permanently locked down (`allow read, write: if false`) so historical staff emails or profile metadata are never exposed.
3. **Quote Integrity & Preserved History**:
   - A `QuoteItem` in `/quotes/{quoteId}/items/{itemId}` cannot exist without a valid parent `/quotes/{quoteId}` document (`exists(...)` / `existsAfter(...)`).
   - A `QuoteHistory` entry in `/quotes/{quoteId}/history/{historyId}` cannot be updated (`allow update: if false`), and can only be deleted atomically when the parent quote itself is deleted.
   - `createdAt`, `createdBy`, `responsibleUid`, `quoteNumber`, and `version` remain immutable on updates.
4. **Temporal, Structural & ID Integrity**: All `create` operations enforce `createdAt == request.time && updatedAt == request.time`, `isValidId()` on all single-doc path variables, and strict key/type/size constraints (`keys().hasOnly(...)`, `affectedKeys().hasOnly(...)`) on every field.

## 2. Attack Payloads Blocked (All Return PERMISSION_DENIED)
1. **Reading or Scraping Legacy `/users` Collection**: Any read or write on `/users/{userId}` is denied unconditionally.
2. **Unknown Operator Spoofing on Create**: Creating a quote or catalog record with an unrecognized `createdBy` or `actorUid` outside `['caroline-oliveira', 'natalia-de-jesus']`.
3. **Shadow Field Injection on Client**: Creating `/clients/c1` with `{ ...validClient, extraAdminField: true }`.
4. **ID Poisoning**: Creating `/products/` with a 200-char ID or invalid characters `bad/id$1`.
5. **Writing Non-Official Company Settings Document**: Attempting to create `/companies/other_id` instead of `/companies/vidrovel`.
6. **Orphaned Quote Item**: Creating `/quotes/nonexistent_q/items/i1` when parent `/quotes/nonexistent_q` does not exist.
7. **Forged Timestamp**: Creating `/products/p1` with `createdAt` set to a past date instead of `request.time`.
8. **Mutating Immutable `createdBy` or `responsibleUid`**: Updating `/quotes/q1` while altering `createdBy` or `responsibleUid`.
9. **Altering Audit History**: Attempting `update` on `/quotes/q1/history/h1` or deleting history while the parent quote still exists.
