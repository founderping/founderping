# FounderPing API (`/api/v1`)

The gate every agent and the `founderping` CLI talk to. One base URL, one auth header,
one predictable envelope. All calls below are shown as `founderping request`, but the
CLI is just a thin forwarder — the HTTP contract is identical if you call it
directly.

- **Base URL:** `https://founderping.app/api/v1` (override with `FOUNDERPING_API_URL`).
- **Auth:** `Authorization: Bearer <access-key>` on every call. The CLI attaches
it for you; you never pass it by hand.
- **Content type:** requests and responses are JSON.

## Response envelope

- **Success** → the resource itself, no wrapper. `200` for reads/updates, `201`
for creates, `{ "deleted": true }` for deletes.
- **Error** → `{ "error": { "code": "...", "message": "..." } }` with a non-2xx
status. `founderping request` prints this and exits non-zero.


| Status | `code`                        | Meaning                                          |
| ------ | ----------------------------- | ------------------------------------------------ |
| 400    | `invalid_request`             | Bad/missing fields in the body or query          |
| 401    | `unauthorized`                | Missing or invalid access key                    |
| 403    | `forbidden`                   | Authenticated, but not a member of that org      |
| 404    | `not_found`                   | Project / topic / … doesn't exist or isn't yours |
| 402/*  | `billing_`*                   | Org can't run (see `verify` → `billing_reason`)  |
| 500    | `db_error` / `internal_error` | Something broke server-side                      |




## Conventions

- Everything except `/me`, project creation, and the auth endpoints is
**project-scoped** under `/projects/{projectId}/…`. Get `projectId` from
`GET /me` — and if the org has none yet, create one first (see *Create a
project*).
- A wrong or inaccessible `projectId` (or `topicId` / `touchpointId`) always
returns `404 not_found` — never a `200` with empty or zeroed data. So zeros in
a `status` / list response mean "no activity yet", not "bad id". If you get a
`not_found`, re-check the id against `GET /me`.
- Basic config (product doc, tag tree, attention list) is **read + modify only** —
every project is created with these, so there is no create/delete for them.
- Widget branding — the bot avatar, the accent color, and the **light / dark
theme** — is **Dashboard-only** and has no endpoint here. It's picked against a
live preview, so it's a step to hand back to the user rather than script: send
them to the **Settings** page's **“Meet users as”** card. (The theme matches the
site the widget is embedded in; it's a per-project choice, not the visitor's
system setting.)
- CSV query params take comma-separated values, e.g. `?sentiment=positive,neutral`.



## Endpoint index


| Method & path                                      | Purpose                                               |
| -------------------------------------------------- | ----------------------------------------------------- |
| `GET /me`                                          | List orgs/projects you can act on                     |
| `POST /orgs/{orgId}/projects`                      | Create a project (choose the widget identity mode)    |
| `GET /projects/{id}`                               | Read a project (name, allow-lists, metadata, doc)     |
| `PATCH /projects/{id}`                             | Update name / allow-lists / metadata                  |
| `GET·PATCH /projects/{id}/doc`                     | Read/replace the product doc (plain text)             |
| `GET·PATCH /projects/{id}/tag-tree`                | Read/replace the tag tree (≤3 levels deep)            |
| `GET·PATCH /projects/{id}/attention-list`          | Read/replace the attention list (≤5)                  |
| `GET·PATCH /projects/{id}/identity`                | Read/change the widget identity (mode + founder name) |
| `GET·POST·DELETE /projects/{id}/keys`              | List / mint / revoke widget keys (`pk_`)              |
| `GET·POST /projects/{id}/topics`                   | List / create topics                                  |
| `PATCH·DELETE /projects/{id}/topics/{topicId}`     | Update / delete a topic                               |
| `GET·POST /projects/{id}/touchpoints`              | List / create touchpoints                             |
| `PATCH·DELETE /projects/{id}/touchpoints/{tpId}`   | Update / delete a touchpoint                          |
| `GET /projects/{id}/conversations`                 | Search summarized and Direct Chat conversations       |
| `GET /projects/{id}/users`                         | List end-users with structured sessions               |
| `GET /projects/{id}/status`                        | Overview metrics for a time window                    |
| `GET /projects/{id}/verify`                        | Config + billing health check                         |


---



## Identity





Your first call after login. Returns the orgs and projects you can act on.

```bash
founderping request GET /me
```

```json
{
  "user": { "id": "uuid" },
  "orgs": [
    {
      "id": "org-uuid",
      "name": "alice's Organization",
      "role": "owner",
      "projects": [{ "id": "proj-uuid", "name": "alice's Project" }]
    }
  ]
}
```

A freshly-provisioned account has an **org but no project** yet
(`"projects": []`) — first login and `founderping login` provision only the org.
Create the project yourself before any project-scoped call (next).

---



## Create a project

Your first setup step. Pick the **widget identity mode** *with the user*, then
everything else (product doc, topics, touchpoints, extra keys) hangs off the
project this returns.

### `POST /orgs/{orgId}/projects`

Create a project under an org you own (`orgId` comes from `GET /me`).


| Field         | Type                | Notes                                                                                                                                              |
| ------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`        | string              | **Required.** The project / app name; also the name the widget uses for the product.                                                               |
| `mode`        | `brand` | `founder` | Widget identity — who the AI speaks *as* (see below). Defaults to `founder` when omitted (so `founderName` is then required); an unknown value is rejected. |
| `founderName` | string              | **Required when** `mode` **is** `founder` — the name the AI presents itself as. Ignored otherwise.                                                 |
| `doc`         | string              | Optional product doc (plain text; same content as `PATCH /projects/{id}/doc`). Grounds every conversation — worth seeding now, and editable later. |


**Choosing the mode — ask the user which voice fits their product:**

- `founder` — the widget talks as the **founder's AI stand-in** ("I'm *Alice*'s AI"). Warmer and more personal, so users feel they're talking almost directly to the founder — which tends to draw more candid feedback. Requires `founderName`. Pick this for founder-led / early-stage products.
- `brand` — the widget talks as an **AI feedback assistant for the product team** ("I'm the AI assistant for *App*; the team reads every chat"). Neutral and safe for any product; needs only `name`. Pick this when there's no single public founder or the team prefers a product voice.

> **Looks aren't set here.** Every project starts with a **default avatar** and the **light** theme, and `founderName` only changes how the AI refers to itself in conversation — it uploads nothing. Avatar, accent color, and theme are Dashboard-only (see *Conventions*); the user sets them on the **Settings** page's **“Meet users as”** card.

```bash
founderping request POST /orgs/ORG_ID/projects '{"name":"Acme","mode":"brand","doc":"# Acme\n\nAcme helps teams …"}'
founderping request POST /orgs/ORG_ID/projects '{"name":"Acme","mode":"founder","founderName":"Alice"}'
```

→ `201` with the created project (`{ id, name, organization_id, metadata, … }`).
It already has a **Default Project Key**, the default reactive topic plus example
proactive topics, and the widget introduction seeded for the mode you chose —
all editable afterward (switch the voice or rename the founder later via
`PATCH /projects/{id}/identity`). Use the returned `id` for every project-scoped
call below.

---



## Project & basic config



### `GET /projects/{id}`

```bash
founderping request GET /projects/PROJECT_ID
```

Returns `{ id, name, organization_id, metadata, client_auth, doc, created_at }`.
`client_auth` holds the allow-lists (`domains` for the web, `android_apps` for
Android, `ios_apps` for iOS) and widget keys; `metadata` holds the tag tree
and attention list (edit those via their dedicated endpoints below); `doc` is the
product doc as **plain text** (the server stores it base64-encoded, but you never
deal with base64).

### `PATCH /projects/{id}`

Update any of `name`, `domains` (the web widget's allow-list, ≤ 50 entries),
`android_apps` (the Android library's allow-list of `applicationId`s, ≤ 5
entries), `ios_apps` (the iOS package's allow-list of bundle IDs, ≤ 5 entries),
or `metadata` (free-form extras, shallow-merged). At least one field
is required, and an allow-list you send replaces the old one whole.
`tag_tree` and `attention_list` are **not** accepted here — they're validated, so
set them through their dedicated endpoints below.

```bash
founderping request PATCH /projects/PROJECT_ID '{"domains":["example.com","app.example.com"]}'
founderping request PATCH /projects/PROJECT_ID '{"android_apps":["com.example.app","com.example.app.debug"]}'
founderping request PATCH /projects/PROJECT_ID '{"ios_apps":["com.example.app"]}'
```



### `GET·PATCH /projects/{id}/doc`

The **product doc** that grounds every conversation. Send and receive
**plain text** — the server handles base64 for storage. Max 20,000 characters.

```bash
founderping request GET   /projects/PROJECT_ID/doc
founderping request PATCH /projects/PROJECT_ID/doc '{"doc":"# My Product\n\nWhat it does, who it is for, current status…"}'
```

Both return `{ "doc": "..." }` (plain text).

### `GET·PATCH /projects/{id}/tag-tree`

The taxonomy conversations get tagged against. `tag_tree` is an array of nodes:

```jsonc
{ "label": "usability", "description": "…", "color": "#14b8a6",
  "children": [ { "label": "onboarding", "description": "…" } ] }
```

Rules (rejected with `invalid_request` otherwise): nesting **≤ 3 levels** deep,
every node needs a non-empty `label` (≤ 60 chars); `description` ≤ 500 chars;
`color` optional. `PATCH` replaces the whole tree.

```bash
founderping request PATCH /projects/PROJECT_ID/tag-tree @tag-tree.json
```

Returns `{ "tag_tree": ... }`.

### `GET·PATCH /projects/{id}/attention-list`

`attention_list` is up to **5** short strings (≤ 300 chars each) the AI should
keep an ear out for. `PATCH` replaces the whole list; blank entries are dropped.

```bash
founderping request PATCH /projects/PROJECT_ID/attention-list '{"attention_list":["pricing confusion","mobile bugs"]}'
```

Returns `{ "attention_list": [...] }`.

### `GET·PATCH /projects/{id}/identity`

Who the widget speaks **as** — the same Founder/Brand choice you made at
creation (see *Create a project*), editable any time. `GET` returns the stored
identity; `PATCH` changes it and **regenerates the self-introductions** from the
resulting names, so the openers never drift from the name the AI presents.


| Field         | Type                | Notes                                                                                             |
| ------------- | ------------------- | ------------------------------------------------------------------------------------------------- |
| `mode`        | `brand` | `founder` | Switch the voice. Omit to keep the current mode.                                                  |
| `founderName` | string              | The name the AI speaks as in **founder** mode. Required whenever the resulting mode is `founder`. |


Brand mode speaks as the **product**, so its name always tracks the project name
— change that with `PATCH /projects/{id}` (`name`), not here. An empty body just
refreshes the introductions from the current names.

```bash
founderping request GET   /projects/PROJECT_ID/identity
founderping request PATCH /projects/PROJECT_ID/identity '{"mode":"founder","founderName":"Alice"}'
founderping request PATCH /projects/PROJECT_ID/identity '{"mode":"brand"}'
```

Returns `{ "identity": { "mode", "founder": { "display_name", "introductions" }, "brand": {…} } }`.

---



## Widget keys (`pk_`)

Publishable keys embedded in front-end code — safe to expose, unlike your access
key.

```bash
founderping request GET    /projects/PROJECT_ID/keys
founderping request POST   /projects/PROJECT_ID/keys '{"name":"web"}'       # → 201, { key, name, ... }
founderping request DELETE "/projects/PROJECT_ID/keys?key=pk_live_xxx"      # → { deleted: true }
```

---



## Topics

A **topic** is one thing you want to learn from users.

**Fields you can send** (create/patch). Anything else is rejected with
`invalid_request`:


| Field                 | Type                     | Notes                                                                                                                                                                       |
| --------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                | string                   | Required on create. Display name (≤ 80 chars).                                                                                                                              |
| `type`                | `reactive` | `proactive` | Required on create. `reactive` = waits for the user; `proactive` = the AI opens.                                                                                            |
| `hint`                | object                   | The design brief — **exactly these four keys**, all optional strings (≤ 4,000 chars each): `context`, `goal`, `requirements`, `plan`. Unknown keys are rejected. See below. |
| `openings`            | string[]                 | Opener lines (≤ 500 chars each); the AI uses one per conversation. Blank entries are dropped; **max 10**.                                                                   |
| `status`              | `active` | `archived`    | Patch only. `archived` is how a topic goes quiet: the Widget stops receiving it, so every Touchpoint bound to it has nothing to open.                                        |
| `direct_link_enabled` | boolean                  | Turns on the shareable direct link.                                                                                                                                                                                      |
**The** `hint` **brief** is not a free sentence — it's a structured object with four
fixed sections:


| Key            | What goes here                                              |
| -------------- | ----------------------------------------------------------- |
| `context`      | The product moment / situation the topic stays grounded in. |
| `goal`         | What you want to learn from the user.                       |
| `requirements` | Constraints or must-dos for the conversation.               |
| `plan`         | The interview path / follow-up sequence to prioritize.      |


Reactive topics really only use `requirements` (the rest stays open-ended);
proactive topics use all four.

### `GET·POST /projects/{id}/topics`

`GET` returns rows shaped `{ id, created_at, hint, openings, metadata, status }`
(`hint` is the JSON string above; `metadata` carries `name`, `type`,
`direct_link_enabled`).

```bash
founderping request POST /projects/PROJECT_ID/topics @topic.json
```

```json
{
  "name": "Onboarding friction",
  "type": "proactive",
  "hint": {
    "context": "First session, right after signup.",
    "goal": "Find where new users get stuck.",
    "requirements": "Keep it short and specific; don't lead the user.",
    "plan": "1. Ask how setup went. 2. Dig into any friction. 3. Thank them."
  },
  "openings": [
    "Looks like you've just finished setting things up — got a minute? What you tell me here decides what I smooth out next.\n\nWhere did it slow you down the most?"
  ]
}
```



### `PATCH·DELETE /projects/{id}/topics/{topicId}`

Patch any subset of the fields in the table above (at least one required).

```bash
founderping request PATCH  /projects/PROJECT_ID/topics/TOPIC_ID '{"status":"archived"}'
founderping request PATCH  /projects/PROJECT_ID/topics/TOPIC_ID '{"hint":{"requirements":"Only ask on mobile."}}'
founderping request DELETE /projects/PROJECT_ID/topics/TOPIC_ID
```

**Direct link:** enable it, and the topic opens at `https://founderping.app/t/TOPIC_ID`:

```bash
founderping request PATCH /projects/PROJECT_ID/topics/TOPIC_ID '{"direct_link_enabled":true}'
```

---



## Touchpoints

A **touchpoint** is where/when topics are surfaced in your product. Rows are
`{ id, name, config, status }`.

A touchpoint has no kind of its own: whether it pops up by itself or waits for a
tap follows from the `type` of the topics bound to it. All of them must therefore
be the same type — mixing reactive and proactive on one touchpoint is rejected
server-side.

**Top-level fields:**


| Field    | Type                   | Notes                                                                                |
| -------- | ---------------------- | ------------------------------------------------------------------------------------ |
| `name`   | string                 | Required on create. A slug: `^[_a-z0-9][a-z0-9_-]*$`, ≤48 chars, unique per project. |
| `config` | object                 | The behaviour below. Unknown keys are rejected.                                      |
| `status` | `enabled` | `disabled` | Patch only.                                                                          |


`config` **fields** (all optional; anything else → `invalid_request`):


| Key           | Type                     | Notes                                                                                                   |
| ------------- | ------------------------ | ------------------------------------------------------------------------------------------------------- |
| `probability` | number `0`–`1`           | Mount-time sampling rate — the touchpoint only fires if a per-mount roll passes. Omitted = always fire. Paces **proactive** touchpoints only: one bound to a reactive topic opens the chat the user just asked for, so it is never sampled. |
| `y_position`  | number `0`–`1`           | Vertical placement of the widget button, as a fraction of viewport height (0 = top).                    |
| `delay_seconds` | number `0`–`600`       | How long the pop-up waits, once this touchpoint has won, before it shows. Omitted = at once. Anything that reaches the widget meanwhile (another pop-up, the user opening or closing it, `hide()`) drops it. **Proactive** touchpoints only: a reactive one opens the moment the user asks. |
| `topics`      | array                    | Topic **bindings** — which topics this touchpoint can surface (see below).                              |


**Each** `topics[]` **binding:**


| Key          | Type       | Notes                                                                                                                                             |
| ------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `topic_id`   | string     | Required. The topic to surface.                                                                                                                   |
| `weight`     | number ≥ 0 | Relative pick weight when several topics compete.                                                                                                 |
| `conditions` | array      | Gates on when the topic may fire — **proactive topics only**; the widget ignores them on a reactive binding, since the user opens that chat themselves. Each item needs a `type` of `time_range`, `weekdays`, or `cooldown`; its other params are passed through as-is. |


```bash
founderping request GET    /projects/PROJECT_ID/touchpoints
founderping request POST   /projects/PROJECT_ID/touchpoints @touchpoint.json
founderping request PATCH  /projects/PROJECT_ID/touchpoints/TP_ID '{"status":"disabled"}'
founderping request DELETE /projects/PROJECT_ID/touchpoints/TP_ID
```

```json
{
  "name": "post_checkout",
  "config": {
    "probability": 0.3,
    "topics": [
      { "topic_id": "TOPIC_ID", "weight": 1, "conditions": [{ "type": "cooldown", "minutes": 1440 }] }
    ]
  }
}
```

---



## Conversations



### `GET /projects/{id}/conversations`

Search conversations visible in the Dashboard, including summarized AI chats
and Direct Chat threads. All params are optional.


| Param                                            | Meaning                           |
| ------------------------------------------------ | --------------------------------- |
| `from`, `to`                                     | ISO date bounds                   |
| `q`                                              | full-text search                  |
| `sentiment`, `quality`, `topic`, `tag`           | CSV filters (`topic` = topic ids)  |
| `direct_chat`                                    | `true` keeps only founder-handled threads |
| `limit`                                          | default `100`                     |
| `offset`                                         | default `0`                       |


```bash
founderping request GET "/projects/PROJECT_ID/conversations?direct_chat=true&limit=20"
```

Each conversation row includes its `session_id`, `session_type`,
`session_user_identifier`, and a `direct_chat` boolean alongside the summary
fields. `direct_chat` is `false` for a plain AI conversation and `true` once a
founder has taken it over.

---



## End-users



### `GET /projects/{id}/users`

List end-users represented in conversation history. Params: `page` (1),
`page_size` (12), `query`/`q`, and `sort` (`time_desc`, `time_asc`,
`conversations_desc`, or `conversations_asc`).

```bash
founderping request GET "/projects/PROJECT_ID/users?page=1&page_size=20"
```

Sessions are structured objects rather than a flat list of ids:

```json
{
  "users": [
    {
      "user_key": "customer-42",
      "display_name": "customer-42",
      "contact": "customer-42",
      "device": "Mozilla/5.0 …",
      "unread_candidates": [
        {
          "id": "conversation-uuid",
          "last_summarized_to": "2026-08-27T10:30:00Z",
          "last_message_at": "2026-08-27T10:29:00Z"
        }
      ],
      "sessions": [
        {
          "id": "session-uuid",
          "type": "web_widget",
          "user_agent": "Mozilla/5.0 …",
          "created_at": "2026-08-27T10:00:00Z",
          "updated_at": "2026-08-27T10:30:00Z"
        }
      ],
      "session_count": 1,
      "conversation_count": 3,
      "first_seen": "2026-08-27T10:00:00Z",
      "last_active": "2026-08-27T10:30:00Z",
      "sentiment": { "positive": 1, "neutral": 1, "negative": 0 }
    }
  ],
  "total_users": 1,
  "total_conversations": 3,
  "page": 1,
  "page_size": 20
}
```

---



## Status & verify



### `GET /projects/{id}/status`

An Overview snapshot for a time `window` (`7d`, `2w`, `1m`, or a bare day
count; default `7d`).

```bash
founderping request GET "/projects/PROJECT_ID/status?window=7d"
```

→ `{ window_days, depth, users, top_tags, notifications, reminders }`.

`reminders` is a list of `{ code, message }` setup nudges worth relaying to the
user. Currently the only one is `avatar_missing` — the project still rides the
default avatar, so the widget reaches users with a generic image; prompt them to
upload a founder photo / brand logo in the Dashboard (**Settings → "Meet users
as"**), since avatar upload isn't available over the API. Empty once handled.

### `GET /projects/{id}/verify`

"Is the widget wired up and can it run?" Fix anything `false`, then re-run —
except the allow-list checks, which go one per platform: `domains_ok` for the
web, `android_apps_ok` for Android and `ios_apps_ok` for iOS. Only the ones for
platforms the product ships on need to be `true`.

```bash
founderping request GET /projects/PROJECT_ID/verify
```

```json
{
  "domains_ok": true,
  "android_apps_ok": false,
  "ios_apps_ok": false,
  "has_active_topic": true,
  "has_enabled_touchpoint": true,
  "has_project_key": true,
  "doc_sufficient": true,
  "billing_ok": true,
  "billing_reason": null,
  "ai_billing_ok": true,
  "ai_billing_reason": null,
  "live_billing_ok": true,
  "live_billing_reason": null
}
```

`ai_billing_ok` reflects credit balance (AI features), while `live_billing_ok` reflects an active Pro subscription (Live / Direct Chat).

That is a project ready to run on the web; it would need `android_apps_ok` or
`ios_apps_ok` only once the product ships an app on that platform too.

Every project is created with `localhost` and `127.0.0.1` already allowed, so the
widget runs on a dev machine out of the box. Those entries don't satisfy
`domains_ok` though — it stays `false` until the domain the product is actually
served from is on the list (**Settings → Project → Allowed Domains**, or
`PATCH /projects/{id}` with `domains`).

`android_apps_ok` turns `true` once `android_apps` lists at least one
`applicationId` (**Settings → Project → Allowed Android Apps**, or
`PATCH /projects/{id}` with `android_apps`); until then every request from the
app is refused. It only checks that the list isn't empty, so make sure the app's
own ids are on it, including the suffixed one each `applicationIdSuffix` build
type reports. `ios_apps_ok` is the same for `ios_apps` and the app's bundle IDs
(**Settings → Project → Allowed iOS Apps**).

---



## Auth (device flow) — handled by the CLI

You normally never call these; `founderping login` and the browser approval page do.
Documented for completeness.

- `POST /auth/device/start` → `{ device_code, user_code, verification_uri, verification_uri_complete, interval, expires_in }`. Unauthenticated.
- `POST /auth/device/token` body `{ device_code }` → `{ status: "pending", interval }` while waiting, or `{ access_key, token_type: "uak", user_id }` once approved. Unauthenticated; the key is returned exactly once.
- `POST /auth/device/approve` body `{ user_code }` → `{ approved: true }`. Requires a logged-in browser session; also provisions a default **organization** (no project — create one with *Create a project*).

