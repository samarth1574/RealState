# Authentication Flow

How Nestara authenticates users, how that identity reaches the database, and the
rules that keep it safe.

Two systems are involved:

| System       | Owns                                                          |
| ------------ | ------------------------------------------------------------- |
| **Clerk**    | Credentials, email verification, MFA, sessions, JWT issuance   |
| **Supabase** | Data, and the RLS policies that decide what a given JWT may do |

Supabase Auth is **not** used. Its GoTrue client is deliberately kept dormant
(`lib/supabase.ts`) so it never starts a refresh timer or writes a phantom
session. Clerk is the only identity provider.

---

## 1. The pieces

| File                                | Role                                                                    |
| ----------------------------------- | ----------------------------------------------------------------------- |
| `app/_layout.tsx`                   | Mounts `ClerkProvider` with the secure-store token cache                 |
| `components/ClerkSupabaseBridge.tsx`| Hands the current session's `getToken` to the Supabase client            |
| `app/index.tsx`                     | Entry redirect — signed in → tabs, signed out → sign-in                  |
| `app/(auth)/_layout.tsx`            | Bounces already-signed-in users out of the auth group                    |
| `app/(auth)/sign-in.tsx`            | Password sign-in, MFA / device-trust verification                        |
| `app/(auth)/sign-up.tsx`            | Registration, email OTP verification, bot protection                     |
| `app/(root)/_layout.tsx`            | Route guard for everything behind sign-in; provisions the user row       |
| `hooks/queries/useCurrentUser.ts`   | Reads/creates the `users` row, exposes `is_admin`                        |
| `lib/authErrors.ts`                 | Safe error messages and log redaction                                    |
| `lib/supabase.ts`                   | Anon client + single authenticated client                                |

---

## 2. Sign-up

```mermaid
sequenceDiagram
    actor U as User
    participant S as sign-up.tsx
    participant C as Clerk
    participant DB as Supabase

    U->>S: name, email, password
    S->>S: normalise email, check length ≥ 8
    S->>C: signUp.password({...}) + CAPTCHA
    C-->>S: status = missing_requirements
    S->>C: verifications.sendEmailCode()
    C-->>U: 6-digit code by email
    U->>S: enters code
    S->>C: verifications.verifyEmailCode({ code })
    C-->>S: status = complete
    S->>C: signUp.finalize()
    C-->>S: session created, JWT cached in SecureStore
    S->>S: router.replace("/")
    Note over S,DB: (root)/_layout mounts → useCurrentUser()
    S->>DB: select users where clerk_id = sub
    DB-->>S: no row
    S->>DB: insert { clerk_id, email, names, avatar }
    DB-->>S: { is_admin: false }
```

The `<View nativeID="clerk-captcha" />` node at the bottom of the sign-up form
is load-bearing. Clerk mounts its bot-protection widget into that node; delete
it and sign-up runs without a challenge.

## 3. Sign-in

```mermaid
sequenceDiagram
    actor U as User
    participant S as sign-in.tsx
    participant C as Clerk

    U->>S: email + password
    S->>C: signIn.password({ emailAddress, password })

    alt complete
        C-->>S: status = complete
        S->>C: finalize() → replace("/")
    else needs_second_factor / needs_client_trust
        C-->>S: status
        S->>C: sendEmailCode() (or phone, if that is the supported factor)
        U->>S: enters code
        S->>C: mfa.verifyEmailCode({ code })
        C-->>S: complete → finalize()
    else error
        C-->>S: attempt error
        S->>U: neutral message ("Incorrect email or password.")
    end
```

Resending a code is rate-limited client-side by a 30-second cooldown
(`hooks/useResendCooldown.ts`).

## 4. How identity reaches Postgres

```
Clerk session ──getToken()──► ClerkSupabaseBridge ──► lib/supabase.ts
                                                          │
                                          supabaseAuthed.accessToken()
                                                          │
                                   Authorization: Bearer <Clerk JWT>
                                                          │
                                                    Postgres RLS
                                             auth.jwt() ->> 'sub' = clerk_id
```

Two clients exist, and the distinction is the access-control boundary:

- **`supabase`** — anon, no token. Public reads only: property listings, search,
  detail pages. Everything it touches is readable by the world.
- **`supabaseAuthed`** — carries the Clerk JWT. Anything user-scoped: the
  `users` row, saved properties, admin writes.

Both are **module-level singletons**. Never call `createClient` inside a
component — a client per render is a client per list row.

## 5. Route protection

| Route group | Guard                                                              |
| ----------- | ------------------------------------------------------------------ |
| `(auth)`    | `isSignedIn` → redirect to `/`                                     |
| `(root)`    | `!isSignedIn` → redirect to `/sign-in`                             |
| `(tabs)/create` | `is_admin` from `useCurrentUser()`, else redirect to tabs      |

All three render `null` until Clerk reports `isLoaded`, so the UI never flashes
the wrong state during session restore.

**Client guards are UX, not security.** Route guards can be bypassed with a deep
link and the admin tab can be forced open. The only real enforcement is RLS —
see below.

## 6. Sign-out

`handleSignOut` in `app/(root)/(tabs)/profile.tsx` runs in this order, and the
order is deliberate:

1. `clearQueryCache()` — cancels in-flight queries, empties the in-memory cache,
   deletes the persisted AsyncStorage snapshot.
2. `setClerkTokenGetter(null)` — the Supabase singleton can no longer mint a
   token for the outgoing user.
3. `signOut()` — Clerk destroys the session and clears SecureStore.
4. `router.replace("/sign-in")`.

Skipping step 1 means the next person to sign in on the device rehydrates the
previous user's saved properties and admin flag from disk.

---

## 7. Security rules

### Rule 1 — never log an auth object

```ts
console.error("Sign-in attempt not complete:", signIn);  // ✗ leaks identifier,
console.error(JSON.stringify(error, null, 2));           //   attempt id, metadata
logAuthEvent(`sign-in incomplete: ${signIn.status}`);     // ✓ status only, __DEV__ only
```

Device logs are readable by other processes on older Android and are swept up
wholesale by crash reporters.

### Rule 2 — never surface an account-enumeration signal

`lib/authErrors.ts` maps `form_identifier_not_found` and
`form_password_incorrect` to the same string. Distinguishing them tells an
attacker which emails have accounts.

### Rule 3 — `is_admin` is never written by the client

The app reads the flag. It never sends it. The database is the only place it can
be granted — enforce that with the SQL in the next section.

### Rule 4 — only public data is persisted to disk

AsyncStorage is not encrypted and survives sign-out. `lib/queryClient.ts`
persists the public `properties` shelves and nothing else; `saved` and
`currentUser` are memory-only, and search results are excluded so that a user's
query history never reaches disk either.

### Rule 5 — `EXPO_PUBLIC_*` is public

Anything with that prefix is compiled into the JS bundle and extractable from a
shipped `.ipa`/`.apk`. The Clerk publishable key and the Supabase **anon** key
belong there. The Clerk secret key and the Supabase **service_role** key never
do — a leaked `service_role` key bypasses every RLS policy in this document.

---

## 8. Required database hardening

The policies in the project README leave two privilege-escalation paths open.
Both are exploitable by any signed-in user with a copied JWT and `curl` — no app
changes can close them, because the client is not a trusted enforcement point.

### 8.1 Privilege escalation via `users` INSERT — **critical**

The provisioning policy checks only who the row belongs to:

```sql
create policy "Users can insert own row"
on users for insert
with check (clerk_id = auth.jwt()->>'sub');
```

Nothing constrains `is_admin`. A user who signs up and issues their own insert
with `is_admin: true` satisfies the policy, and the admin property policies then
grant them insert, update and delete on every listing.

### 8.2 Privilege escalation via `users` UPDATE — **critical**

```sql
create policy "Users can update own row"
on users for update
using (clerk_id = auth.jwt()->>'sub');
```

Same gap, and worse: an existing user can flip their own `is_admin` at any time.
There is no `with check`, so the row can also be re-pointed at another
`clerk_id`.

### Fix — run this once

```sql
-- 1. Column privileges: the client role cannot write is_admin at all.
revoke insert (is_admin), update (is_admin) on public.users from authenticated;
revoke insert (is_admin), update (is_admin) on public.users from anon;

-- 2. Defence in depth — a trigger, in case a future GRANT re-opens the column.
create or replace function public.enforce_admin_flag()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.is_admin := false;
  elsif tg_op = 'UPDATE' then
    new.is_admin := old.is_admin;   -- only a superuser/service_role may change it
    new.clerk_id := old.clerk_id;   -- and the row can never be re-pointed
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_admin_flag on public.users;
create trigger enforce_admin_flag
before insert or update on public.users
for each row execute function public.enforce_admin_flag();

-- 3. Close the missing WITH CHECK on the update policy.
drop policy if exists "Users can update own row" on public.users;
create policy "Users can update own row"
on public.users for update
using (clerk_id = auth.jwt()->>'sub')
with check (clerk_id = auth.jwt()->>'sub');
```

Grant admin from the Supabase SQL editor, which runs as a privileged role and so
bypasses the trigger's `security definer` path only when you say so:

```sql
alter table public.users disable trigger enforce_admin_flag;
update public.users set is_admin = true where email = 'you@example.com';
alter table public.users enable trigger enforce_admin_flag;
```

### 8.3 Storage — orphaned uploads

`property-images` grants admins insert but has no delete policy and no link
between an object and the property that uses it. Images uploaded during an
abandoned "Add Property" session stay in the bucket forever, publicly readable.
Add a delete policy for admins and prune on a schedule:

```sql
create policy "Admin can delete property images"
on storage.objects for delete
using (
  bucket_id = 'property-images'
  and exists (
    select 1 from public.users
    where clerk_id = auth.jwt()->>'sub' and is_admin = true
  )
);
```

### 8.4 Verify

After applying the fix, confirm escalation actually fails. With any non-admin
user's JWT:

```bash
curl -X PATCH "$SUPABASE_URL/rest/v1/users?clerk_id=eq.$MY_CLERK_ID" \
  -H "apikey: $ANON_KEY" \
  -H "Authorization: Bearer $CLERK_JWT" \
  -H "Content-Type: application/json" \
  -d '{"is_admin": true}'

# then re-read the row — is_admin must still be false
curl "$SUPABASE_URL/rest/v1/users?select=is_admin&clerk_id=eq.$MY_CLERK_ID" \
  -H "apikey: $ANON_KEY" -H "Authorization: Bearer $CLERK_JWT"
```

The PATCH may return `200` — the trigger silently discards the change rather
than erroring. The second call is the one that matters: it must report
`is_admin: false`.

---

## 9. Adding an authenticated screen

1. Put it under `app/(root)/` — the group guard covers it.
2. Read data with a hook in `hooks/queries/`, keyed via `lib/queryKeys.ts`.
3. Use `supabaseAuthed` for anything user-scoped, `supabase` for public reads.
4. Scope the query key by `userId` and leave it out of `PERSISTABLE_PREFIXES`.
5. Paginate anything unbounded with `useInfiniteQuery` and `.range()` — never
   `select("*")` against a table that grows.
6. Write an RLS policy first. Assume the client is hostile.
