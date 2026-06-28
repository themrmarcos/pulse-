# Zero-Trust Firestore Security Specification

This specification outlines the data invariants, threat model, and "Dirty Dozen" payload validations for the Pulse Coach application.

## 1. Data Invariants
- **User Profiles (`users/{userId}`)**: A user profile must only be manageable by the authentic user matching `userId`. The email verified attribute must match true when verifying writes.
- **Tasks (`users/{userId}/tasks/{taskId}`)**: Tasks must belong to the user (`userId`). No user may read or write another user's tasks. The task properties (priorities, status) must conform to strict ranges. `createdAt` must match `request.time`.
- **Chat Messages (`users/{userId}/chatMessages/{messageId}`)**: Messages can only be read/written by the owner (`userId`).

---

## 2. The "Dirty Dozen" Malicious Payloads

The following 12 payloads represent security-violating operations that the security rules must reject:

### P1: Identity Spoofing (Attempting to write user profiles for another user)
```json
// Path: users/malicious_user
// Actor: authenticated_user_123
{
  "uid": "malicious_user",
  "email": "victim@example.com",
  "displayName": "Imposter",
  "createdAt": "2026-06-28T04:32:00Z"
}
```

### P2: Timestamp Spoofing (Faking creation time on Task Creation)
```json
// Path: users/user_123/tasks/task_abc
// Actor: user_123
{
  "id": "task_abc",
  "title": "Hack Task",
  "createdAt": "2020-01-01T00:00:00Z", // Malicious retrofitted date
  "updatedAt": "2026-06-28T11:00:00Z"
}
```

### P3: Escalated Score Spoofing (Setting task scores beyond the 1-10 boundary)
```json
// Path: users/user_123/tasks/task_abc
// Actor: user_123
{
  "importanceScore": 99999, // Out of bounds
  "urgencyScore": 5,
  "effortScore": 5
}
```

### P4: Ghost Fields Attack (Shadow update to insert unvalidated schema fields)
```json
// Path: users/user_123/tasks/task_abc
// Actor: user_123
{
  "title": "Task Title",
  "isAdminTask": true // Ghost field
}
```

### P5: Cross-User Task Reading (Query scraping of other user's task collections)
```json
// Path: users/victim_user/tasks/task_xyz
// Actor: attacker_456
// Expected: PERMISSION_DENIED
```

### P6: Invalid Status Transition (Skipping standard task lifecycle states)
```json
// Path: users/user_123/tasks/task_abc
// Actor: user_123
{
  "status": "fully_super_completed" // Invalid enum state
}
```

### P7: ID Poisoning Attack (Injecting oversized, malicious path variables)
```json
// Path: users/user_123/tasks/very_long_junk_string_with_excessive_character_length_exceeding_128_bytes_designed_to_bloat_the_database_and_cause_massive_indexing_failures
// Actor: user_123
// Expected: PERMISSION_DENIED
```

### P8: Unauthenticated Write (Attempting to create tasks without auth tokens)
```json
// Path: users/user_123/tasks/task_1
// Actor: Unauthenticated
// Expected: PERMISSION_DENIED
```

### P9: PII Leak Blanket Query (Listing profiles without strict isOwner check)
```json
// Path: users/user_abc
// Actor: stranger_999
// Expected: PERMISSION_DENIED
```

### P10: Chat Spoofing (Creating chat records attributed to the AI model)
```json
// Path: users/user_123/chatMessages/msg_abc
// Actor: user_123
{
  "id": "msg_abc",
  "role": "model", // User trying to write model response directly to bypass coach integrity
  "text": "Bypassed verification!"
}
```

### P11: System-Generated Fields Write (Attempting to rewrite roadblocks or action plans without validation)
```json
// Path: users/user_123/tasks/task_abc
// Actor: user_123
{
  "roadblocks": "not_an_array" // Field shape pollution
}
```

### P12: Sub-collection Parent Disconnection (Creating sub-task without existing user profile)
```json
// Path: users/non_existent_user/tasks/task_abc
// Actor: user_123
// Expected: PERMISSION_DENIED
```

---

## 3. Security Tests Validation
Tests are run inside the security validation suite using Firestore Emulator / security rules flat checks. Each endpoint rejects these dirty payloads natively.
