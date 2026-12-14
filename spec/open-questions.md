# Open questions

Decisions this specification took provisionally - where the
implementations allowed more than one reading, or where the reading the
reference implements has a cost. Each entry names the decision, the
alternatives, and what it touches.

**Revision 0.3: the maintainer decided all ten.** Each entry now opens with
the decision and its rationale; the alternatives that were on the table
stay below it for the record. A new provisional decision is added here as
"Current decision" until it is decided the same way - question 11
(revision 0.4) is; question 14 is resolved, and question 15 was decided
with protocol 3 (revision 0.6). Question 2 was decided again in revision
0.7: the unchanged timer tick is an exception to the new id. Question 16
(revision 0.8) is open. Questions 12 and 13 (revision 0.5) are closed
without a decision between their alternatives: the windowed tables they
were about were removed from the protocol with revision 0.11, and
question 15 has nothing left to apply to.

The first five came out of the backend suite (revision 0.1,
[../conformance/RESULTS.md](../conformance/RESULTS.md)); the others out of
the frontend suite (revision 0.2).

| # | Question | Decided (0.3) |
|---:|---|---|
| 1 | NEST slots in portable renderers | (c) + (b): renderers tolerate them, portable apps must not use them |
| 2 | a new draft id in every response | (c) as it was; revision 0.7: resolved - an unchanged timer tick (`S_FRONT.TIMER`) MAY answer the id it continued, every other event keeps the rule - new check `session.timer-tick` |
| 3 | the request URL in the error body | (a) a backend MUST NOT reflect unvalidated request data - new check `error.no-reflection` |
| 4 | boolean event arguments for non-ABAP backends | (a) as it was |
| 5 | the detail of an app's error | (c) as it was |
| 6 | the UI5 frontend and the portable tolerance rule | (a) as it was |
| 7 | message box details | (a) shown expanded - the UI5 frontend is fixed |
| 8 | one roundtrip at a time for programs | (a) the client queues |
| 9 | `sap-contextid` for frontends without a browser | (a) MUST keep it |
| 10 | navigation actions in the portable action list | `portable-v1.json` separates `actions.api` from `actions.wire` |
| 11 | bound arguments (`${/PATH}`) of queued follow-up actions | open - current decision: recorded as what the UI5 frontend does, no rule |
| 12 | windowed tables as a part of the core protocol | closed (0.11): the windowed tables are removed from the protocol - core from 0.5, an optional extension in 0.10 |
| 13 | windowed tables in frontends that are not the UI5 frontend | closed (0.11): the windowed tables are removed; `total` and `window` left snapshot v1 with them |
| 14 | tables behind a data reference in the backend suite | resolved: (b) a backend MUST read the `__delta` at `/<attr>/*` - app REF, check `model.reference-delta` |
| 15 | the app-driven window and the protocol number | decided (0.6): (b) protocol 3 - the number moved with the next breaking change of the wire; moot since 0.11, which removed the windowed tables |
| 16 | the repeating timer and `STOP_TIMER` in portable renderers | open - current decision: UI5 profile; portable v1 unchanged, a portable renderer runs a repeating timer once and skips `STOP_TIMER` |

## 1. The NEST slots in portable renderers

**Decided (revision 0.3): (c) + (b).** NEST and NEST2 stay outside
portable profile v1, and the two sides get separate rules
([../profiles/portable.md](../profiles/portable.md#2-documents-slots-and-namespaces)):

- a portable **renderer** tolerates them - it MAY show a placeholder for a
  NEST/NEST2 display, but MUST process the action without failing the
  roundtrip ([response.md](response.md#view-slots); frontend check
  `slots.nest-processed`, every frontend; `ui5.nest`, the UI5 profile
  renders them);
- a portable **app** MUST NOT use them: `nest_view_display` /
  `nest2_view_display` and their destroys are outside the portable client
  API, and the abap2UI5 linter's portable rule reports the calls.

*Rationale.* 6 of 247 core apps use them; mapping the anchor's insert
method (`addItem`, `addContent`, ...) per container is a cost every
renderer would pay for a handful of apps. Excluding them at authoring time
makes the limit visible where it is cheap to act on, and the renderer
tolerance keeps a stray NEST display from breaking a session.

**Alternatives considered.**
- (a) Put NEST/NEST2 into the portable profile: every portable renderer
  inserts the view into its anchor (`id`, `methodInsert`) - cheap for a DOM
  renderer, the anchor's insert method has to be mapped per container.
- (b) Exclude them from portable *apps* (a linter rule) and keep the
  frontend tolerance as it is.
- (c) Tolerated, not rendered.

**Touches.** `profiles/portable.md` section 2; the abap2UI5 linter (its
portable rule); `portable-v1.json` is unchanged (`slots.notInV1`,
`clientApi.excluded` already said so).

## 2. A new draft id in every response

**Resolved (revision 0.7): (c) with one exception - the unchanged timer
tick.** A response to a request with `S_FRONT.TIMER: true`
([request.md](request.md#the-timer-tick)) whose app state the roundtrip
left unchanged MAY name the id the request continued, and the backend
writes no draft; for every other request - a click, a keystroke, a tick that
changed the app state - every 2xx response still
names a new id ([sessions.md](sessions.md#draft-ids), backend checks
`session.new-id`, `session.timer-tick`). abap2UI5 implements it from
1.151.0 on (branch `DEV` `cdd2fb25`, [H] `main_end_reuse`; the frontend
marks the tick from `880ff0a5`), and so does cap2UI5 from
`@cap2ui5/cds-plugin` 0.8.0 on; the maintainer approved it.

*Rationale.* A polling app - `START_TIMER` every two seconds - wrote a
draft of its whole state per tick and user: 1,800 rows an hour of a
screen on which nothing happened, and a chain that grew without end.
The tick is the one roundtrip the user did not ask for and the one that
repeats; for it, what the rule of revision 0.3 protects - that a frontend
sees whether *its user's* event changed anything - is not at stake, and
what the rule relies on holds all the same: a draft is a snapshot, so the
retry of a lost response, the browser history and an app-state link
continue an id that still names the state it named. Alternative (b) for
every event was rejected again: a click keeps its new id, so a frontend
keeps telling an event that changed something from one that did not.
Pruning the chain ([sessions.md](sessions.md#retention), revision 0.7) is
the other half of the draft volume and independent of this exception.

**Touches.** `spec/request.md` (`TIMER`, *The timer tick*),
`spec/sessions.md` (*Draft ids*), `schema/request.schema.json`; backend
check `session.timer-tick`, frontend check `request.timer-mark`.

**Decided (revision 0.3): (c), as it was.** Every 2xx response MUST name a
draft id different from the one its request continued
([sessions.md](sessions.md#draft-ids), backend checks `session.new-id`,
`session.continuation`). A draft id is not unique within a session, though:
a return to a stacked app answers the id the caller was saved under, so two
leaves to the same caller answer the same id (implementation note there). A
frontend MUST NOT assume uniqueness; the frontend suite's
`request.id-continuation` answers an id seen before and requires it to be
continued like any other.

*Rationale.* Unique ids would cost a draft write per leave and change what
Back restores; dropping the MUST would save a write per no-op event but
make "did this event change anything" invisible to a frontend. The rule
that matters for frontends - continue the id adopted last, whatever it is -
holds either way.

**Alternatives considered.**
- (a) Unique ids: a leave saves the restored caller under a fresh id (one
  more draft write per leave; Back through a route would then restore a
  copy rather than the saved state).
- (b) Drop the MUST: a roundtrip that changed nothing may answer the same id
  (saves a draft write per no-op event; a retry and browser history keep
  working because drafts are snapshots).
- (c) As it was.

**Touches.** Nothing changed.

## 3. The request URL reflected into the error body

**Decided (revision 0.3): (a).** A backend MUST NOT reflect request data it
did not validate into the error body: what it repeats from the request -
the URL, the class name, an event name - is first reduced to characters
that cannot be read as markup, as the reference already does for the class
name ([errors.md](errors.md#the-error-response), [ACT] `app_start_safe`).
New backend check `error.no-reflection` (MUST): an app start that fails,
with `<script>`, `<img>` and quotes in its URL - the error body must not
contain them verbatim.

*Rationale.* `text/plain` + `nosniff` and a frontend that shows the body as
text (frontend check `error.as-text`) keep the body harmless on screen, but
an error body travels further than the screen - into logs, tickets, mails
and tools that do not read headers. Escaping (b) would show `&lt;` to the
reader of a plain-text body; stripping to safe characters keeps a real typo
readable.

*Status.* Fixed. abap2UI5 up to 1.146.0 reflected the URL verbatim and
failed the check, and so did cap2UI5, which hosts the same framework. From
1.147.0 on the URL is stripped to an allow-list ([H]
`context_info_url_safe`); the reference hosts (`@abap2ui5/node-runtime`
1.148.0, `@cap2ui5/cds-plugin` 0.5.0 on 1.147.0) pass, the pin in
`test/lib/expected.mjs` is gone. The history is in
[../conformance/RESULTS.md](../conformance/RESULTS.md).

**Alternatives considered.**
- (a) A backend MUST NOT reflect request data it did not validate (strip
  the URL to name characters, as the class name already is).
- (b) A backend MUST escape it (but the body is not HTML - escaping would
  show `&lt;` to the reader).
- (c) As it was: reflected verbatim, safe through the headers and the
  frontend rule.

**Touches.** `spec/errors.md`; backend check `error.no-reflection`; [H]
`request_context_info` (abap2UI5), and cap2UI5 through its runtime.

## 4. Boolean event arguments for backends that are not ABAP

**Decided (revision 0.3): (a), as it was.** The frontend sends every
argument as the raw JSON value (`true` stays `true`,
[request.md](request.md#event-arguments), frontend check
`request.event-arguments`); the backend hands every argument to the app as
a string, `true` as `X`, `false` and `null` as the empty string - normative
for every backend (backend check `event.argument-conversion`). A JavaScript
app on cap2UI5 sees `"X"` too, because cap2UI5 hosts the transpiled
framework.

*Rationale.* One app-visible convention everywhere: an app ports between
backends unchanged, and the wire stays typed for whoever wants the JSON.

**Alternatives considered.**
- (a) One app-visible convention, ABAP's, everywhere; apps port between
  backends unchanged.
- (b) The conversion is ABAP's only: a backend whose apps are not ABAP hands
  them the JSON values (`get_event_arg` returns `true`); the wire stays as
  it is, the app API differs per backend.
- (c) A typed accessor next to the string one (`get_event_arg_json( n )`)
  on every backend; the string conversion stays for compatibility.

**Touches.** Nothing changed.

## 5. The detail of an app's error

**Decided (revision 0.3): (c), as it was.** The error body is for a human
and not normative; a backend SHOULD name the failure the app raised and MAY
hide every detail on purpose ([errors.md](errors.md#the-error-response),
backend check `error.details`, a warning on cap2UI5, which answers a
JavaScript app's `throw` with `roundtrip failed (<correlation id>)` while
the framework's own errors on the same route keep their full body).

*Rationale.* Hiding details is a legitimate installation choice (the
reference's `check_hide_error_details`); a SHOULD keeps the developer's
diagnostic the default without making a masking host non-conformant.

**Alternatives considered.**
- (a) MUST name the failure unless the installation switched details off
  (the reference's `check_hide_error_details`) - cap2UI5 would then need a
  project setting.
- (b) MUST carry a correlation id the server log can be searched for, with
  or without details.
- (c) As it was.

**Touches.** Nothing changed.

## 6. The UI5 frontend and the portable tolerance rule

**Decided (revision 0.3): (a), as it was** (the reading revision 0.2
took). A portable frontend MUST NOT fail on anything outside the profile -
an unknown control becomes a placeholder. The UI5 frontend renders every
portable app, but it does not follow that rule: an element it cannot load
fails the view with the fatal overlay (the frontend suite's
`portable.unknown-control`, run against the UI5 SPA: `ModuleError: failed
to load 'com/example/conformance/Gadget.js'`). The tolerance rule binds the
renderers that are not UI5 frontends
([../profiles/portable.md](../profiles/portable.md#conformance)), and the
check skips a UI5-profile frontend.

*Rationale.* In the UI5 profile every UI5 element is vocabulary; a module
that does not load is a broken view (a typo, a missing SAPUI5 library), and
the hint the frontend shows for it is worth more than a placeholder.

**Alternatives considered.**
- (a) As it was.
- (b) The UI5 frontend catches a failed module load of an unknown namespace
  and renders a placeholder (a frontend change; it would also hide typos
  and the missing-SAPUI5-library hint the frontend shows today).

**Touches.** Nothing changed.

## 7. Message box details: shown, or behind a link

**Decided (revision 0.3): (a), expanded.** A frontend that renders message
boxes MUST show the `details` with the box - the UI5 frontend expands them
on purpose ([actions.md](actions.md#messages), [CC] `expandBoxDetails`;
frontend check `portable.box-details`). The check fails a frontend that
keeps them behind a "details" link.

*Rationale.* What `message_box_display( )` renders out of a table or a
structure *is* the message; behind a link it is easily never seen.

*Status.* On OpenUI5 1.144 (and every release whose `sap.m.MessageBox`
fills the details text only when its "View Details" link is pressed - 1.120
does, 1.71 set it at creation) the UI5 frontend shows **no** details at
all: `expandBoxDetails` makes the still-empty `FormattedText` visible and
hides the link that would have filled it. Fixed on abap2UI5's main in
`72c86cc` (`app/webapp/core/actions/ControlCall.js`, released with
1.147.0), which CI's frontend job runs; filed in
[../conformance/RESULTS.md](../conformance/RESULTS.md#frontend-suite).

**Alternatives considered.**
- (a) Expanded.
- (b) Reachable is enough: shown, or behind a control of the box that
  reveals them - the check would accept a link.

**Touches.** `spec/actions.md` (wording); the UI5 frontend.

## 8. One roundtrip at a time for frontends driven by a program

**Decided (revision 0.3): (a), the client queues.** "A user event"
includes a call of a program that drives the frontend: an agent client
MUST NOT start a second roundtrip on a session while one is in flight; it
SHOULD queue the call and start it once the response is adopted, and MAY
refuse it ([transport.md](transport.md#client-behaviour), frontend check
`transport.one-at-a-time`). The agent client of abap2UI5/mcp-server posted
both (two `act` calls on one session, each continuing the same draft) up to
`ea4e9fa`; since `a4d9f07` it queues.

*Rationale.* Overlapping requests continue the same draft and the later
answer silently drops what the earlier one did; a queue keeps both effects
in order at the cost of latency only.

**Alternatives considered.**
- (a) The client queues or refuses the second call.
- (b) Overlapping requests are allowed for programmatic frontends and
  resolved last-wins (drafts are snapshots, so nothing breaks on the
  backend - but the earlier request's effect is silently lost).

**Touches.** `spec/transport.md` (the queue); the agent client.

## 9. Stateful sessions and frontends without a browser

**Decided (revision 0.3): (a), MUST keep it.** Every frontend that talks
HTTP MUST keep the last `sap-contextid` response header and send it back
([transport.md](transport.md#stateful-sessions-sap-contextid), frontend check
`transport.contextid-kept`). The agent client did not up to `ea4e9fa` -
against an ABAP app that switched to a stateful session it would have
talked to a fresh work process on every act; since `a4d9f07` it keeps it.

*Rationale.* Whether an app is stateful is the app's business, not the
frontend's; an agent-operable app should not have to be a stateless one.
Keeping a header is cheap for every client.

**Alternatives considered.**
- (a) MUST keep it.
- (b) Stateful sessions are a UI5-profile feature: a frontend outside it MAY
  ignore `sap-contextid`, and apps that need a stateful session are not
  agent-operable.

**Touches.** Nothing changed in the spec; the agent client.

## 10. Navigation actions in the portable action list

**Decided (revision 0.3): separate the two lists.** `portable-v1.json`
used to list `SET_PUSH_STATE`, `HASH_REPLACE`, `HASH_BACK`,
`HASH_ATTACH_CHANGED`, `SET_NAV_ROUTING` and `SET_APP_STATE_ACTIVE` among
the allowed frontend actions, but only `HASH_BACK` travels as a follow-up
action - the others are folded by the backend into one options object,
the `ROUTER` system action of protocol 2 and `S_FRONT.NAV` of protocol 3
([actions.md](actions.md#vocabulary), [CL] `follow_up_action`, [FE]
`nav_serialize`). The file now carries both:

- `actions.api` - the `follow_up_action( )` names a portable app may call
  (`frontendActions.allowed` is the same list and stays, so consumers of
  revision 0.2 - the Web Components frontend copies the file - keep
  working; the change is additive and the profile stays version 1);
- `actions.wire` - what a renderer receives: the framework's part of the
  response (in the words of protocol 2, when this was decided: the system
  actions `VIEW_SLOTS` and `ROUTER` with its `routerOptions`), the names
  folded into those options (`foldedIntoRouter`), and the follow-up /
  `.eF` names (`custom`, `customGlobals`).

[../profiles/portable.md](../profiles/portable.md#6-frontend-actions)
renders the mapping from the file.

*Rationale.* A renderer reading the old list as follow-up action names
implemented five actions it never receives and could miss the navigation
options; an app author needs the client API's names. One list cannot serve
both.

**Alternatives considered.** (a) Rename the field to say it lists client
API calls; (b) list the wire actions and the navigation options
separately in v1.1.

**Touches.** `profiles/portable-v1.json` (`actions`),
`schema/portable-profile.schema.json`, `scripts/render-portable.mjs`,
`scripts/gen-portable-profile.mjs`, `profiles/portable.md` section 6.

*Revision 0.12.* The `NAV` option `setAppStateActive` is gone - the app
state is KEEP routing ([navigation.md](navigation.md#the-app-state)) -
and `SET_APP_STATE_ACTIVE` folds into `setNavRouting` (`foldedIntoNav`;
[CL] `follow_up_action`, `app_state_set_active`). The client API name
stays in `actions.api`.

## 11. Bound arguments of queued follow-up actions

**Current decision (revision 0.4): recorded, not a rule.** From abap2UI5
1.147.0 on the UI5 frontend resolves an argument of a queued follow-up
action that is spelled `${/PATH}` against the model before it runs the
action ([FA] `resolveBoundArgs`, [LIB] `bindingPathOf`;
[actions.md](actions.md#follow-up-actions)), so that
`follow_up_action( )` means the same from a handler as wired into a view,
where UI5 evaluates the binding. Before, every action received the text
`${/PATH}`. The specification describes it and requires nothing: no
frontend check, and the other frontends (the agent client, the two
renderers of this repository) pass such an argument on as text.

*Why it is open.* It changes what an action's arguments mean on the wire -
a text that used to be data is now a reference into `MODEL` - and an app
written against the UI5 frontend's behaviour shows `${/TITLE}` as a title
in a frontend that does not resolve it.

**Alternatives.**
- (a) Core rule: every frontend MUST resolve `${/PATH}` arguments of
  follow-up actions against the model of the slot the response filled -
  with a frontend check, and the portable renderers follow.
- (b) UI5 profile only: portable apps must not pass bound arguments (a
  linter rule), other frontends keep the text.
- (c) The backend resolves the value before it queues the action, and the
  wire carries data only - a change in abap2UI5 core.

**Touches.** `spec/actions.md`, `profiles/portable.md` section 6,
`conformance/frontend/lib/checks/`, `renderers/common/`.

## 12. Windowed tables as a part of the core protocol

**Closed (revision 0.11): the windowed tables are removed from the
protocol.** abap2UI5 removed `window_bind_tab( )` from the framework after
its release 1.152.0 (abap2UI5 #3160), and the maintainer decided that the
protocol follows: the chapter `windowed-tables.md`, the reserved model key
`__WINDOW`, the reserved event `___ZZZ_WIN`, the conformance app WINDOW
and the checks `window.*` are gone
([versioning.md](versioning.md#compatible-changes-within-protocol-3),
[../CHANGELOG.md](../CHANGELOG.md)).

*For the record.* Revision 0.5 decided (a): the windowed tables were core,
and the app WINDOW one of the apps a conforming backend serves. The
question was open because that made a backend conformant at revision 0.4
non-conformant at 0.5 without a change of its own. Revision 0.10 took
alternative (b) - an optional extension, the backend suite run
`--without windowed-tables` against a backend that did not offer it - as
an intermediate step; revision 0.11 removed the extension and that switch
with it.

**Alternatives that were on the table.**
- (a) Core (revisions 0.5 to 0.9).
- (b) A backend capability (revision 0.10).
- (c) A profile of its own next to the view profiles.

## 13. Windowed tables in frontends that are not the UI5 frontend

**Closed (revision 0.11): the windowed tables are removed from the
protocol** ([question 12](#12-windowed-tables-as-a-part-of-the-core-protocol)).
No frontend meets a windowed table from a backend of this revision, so
there is nothing left to decide for the portable renderers.

*For the record.* Revision 0.5 decided that a frontend that is not the UI5
frontend shows the rows the app loaded and MAY ask for more;
`window_bind_tab( )` was not part of the portable profile v1; snapshot v1
of the semantic profile carried, as additive optional keys, `total` and
`window: { size, more? }` on a windowed table, `app_act` took `window`,
and a `BINDING_CALL` on such a table was the action `@BINDING_CALL`. The
question was open because a table of 10,000 rows bound with a window of
100 was a table of 100 rows in the portable renderers, without a word.
With revision 0.11 `total` and `window` left the snapshot
([../profiles/semantic.md](../profiles/semantic.md),
`schema/snapshot.schema.json`). The agent client of abap2UI5/mcp-server
still carries the code that builds them; it never runs against a backend
of this revision, and removing it is that repository's follow-up.

## 14. Tables behind a data reference in the backend suite

**Resolved: (b).** A table bound through a data reference is the model
node `/<attr>/*`; its `__delta` goes on that node, and a backend MUST read
it there ([request.md](request.md#the-model-delta)). The conformance app
REF (`Z2UI5_CL_CONF_REF`, with its cap2UI5 twin) binds an attribute
`TYPE REF TO data` with `_bind( )`; the backend check
`model.reference-delta` holds the rule (the `__delta` on `/MR_TAB/*`
changes exactly the named cells), and the frontend rule has the frontend
check `model.reference-table`. *Revision 0.11:* until it, a second,
windowed table behind a reference (`MR_WIN`, first of the app REF, then of
the app WINDOW) had the backend check `window.delta-rows-reference` and
carried the frontend check, `window.edit-row-shown-reference`; both went
with the windowed tables, and the frontend check was written anew on the
app REF.

*Rationale.* A backend that looks for `__delta` at `/<attr>` only drops
every edit of such a table without an error, and before the app REF
nothing in the backend suite would have noticed.

*Status.* `@abap2ui5/node-runtime` 1.149.0 passed both checks: its
backend has read the `*` node all along ([MOD] `main_json_to_attri`) -
up to 1.149.0 only its frontend sent such an edit wrong, fixed in
abap2UI5 2cc0344 (#3026). `@cap2ui5/cds-plugin` 0.6.0 could not declare
a field `TYPE REF TO data` in a JavaScript app, so the twin's start
failed there and both checks were pinned for it; 0.7.0 brings the
plugin's `t.ref( )`, the host runs it, and the twin passed both checks
and answered them as the ABAP app
([../conformance/RESULTS.md](../conformance/RESULTS.md#tables-behind-a-data-reference)).
`model.reference-delta` passes on both hosts since.

**Alternatives considered.**
- (a) A frontend rule with a check, a backend note without one (the
  decision until this revision).
- (b) A backend MUST: a `TYPE REF TO data` table in a conformance app
  with the cap2UI5 twin, a check `model.reference-delta`, traffic recorded
  again from both hosts.

**Touches.** `spec/request.md`, `conformance/apps/`,
`conformance/backend/lib/checks/model.mjs`,
`traffic/`.

## 15. The app-driven window and the protocol number

**Decided (revision 0.6): (b), protocol 3 - and moot since revision 0.11,**
which removed the windowed tables from the protocol
([question 12](#12-windowed-tables-as-a-part-of-the-core-protocol)): no
window request is part of protocol 3 any more.

*For the record.* abap2UI5 after 1.150.0 (main `694fb262`, #3032) replaced
the windowed table of 1.149.0 by an app-driven one: the arguments of
`___ZZZ_WIN` changed from `[path, count, sort?, filter?]`, answered by
the backend, to `[path, event, reason, skip, top, sort?, filter?]`, which
ran the app. By the rule of
[versioning.md](versioning.md#compatible-changes-within-protocol-3) -
"changing a key's type or meaning" - that broke the wire; abap2UI5 main
kept the number at 2, and revision 0.5 followed it (alternative (a)). The
maintainer then broke the wire on 2026-11-22 for other reasons - the
response sections `VIEWS`, `NAV` and `ACTIONS`, the parsed `ROUTE`, the
options object of an event wire
([versioning.md](versioning.md#what-protocol-3-broke)) - and raised
`c_protocol` and the frontend's `PROTOCOL` to 3 with it ([TY], [SRV]). No
release had shipped the app-driven window under protocol 2 with a number
of its own, so it was part of protocol 3 from its first day (1.151.0) to
its removal after 1.152.0.

**Alternatives considered.**
- (a) Protocol 2 stays, and the window of 1.149.0 is recorded as
  withdrawn - the decision of revision 0.5.
- (b) Protocol 3 with the release that ships the app-driven window.
  **Decided.**
- (c) Protocol 2, and the reserved event renamed, so that a backend of
  either age refuses or ignores the other's requests instead of misreading
  them.

## 16. The repeating timer in portable renderers

**Current decision (revision 0.8): UI5 profile.** abap2UI5 `4a418249`
(branch `DEV`, released with 1.151.0) added the repeat flag of `START_TIMER`
(element [4]) and the action `STOP_TIMER`
([actions.md](actions.md#the-timer)). Portable profile v1 is the census of the
core apps it was filled from, and no app of that census uses either:
`portable-v1.json` is unchanged, and the frontend checks of the repeat
(`ui5.timer-repeat`, `ui5.timer-repeat-user-event`, `ui5.timer-stop`,
`ui5.timer-replace`, `ui5.timer-repeat-app-change`, `ui5.timer-repeat-popup`,
`ui5.timer-repeat-error`) are of the UI5 profile. A portable renderer
that does not know the flag runs the timer once - as `START_TIMER` always
did - and skips `STOP_TIMER` as an action it does not know, logging it
([actions.md](actions.md#follow-up-actions)); the two renderers of this
repository do so.

*Why it is open.* `START_TIMER` is portable, and the repeat changes what
an app may leave out: an app that arms a repeating poll once and relies on
it gets one tick in a renderer without the flag - the poll stops without
an error. The rules are not UI5-specific (no control, no DOM: a timer, the
end of a response, the app's name).

**Alternatives.**
- (a) Portable: the flag and `STOP_TIMER` join `actions.wire` of the next
  portable profile; the checks move to the portable profile, and every
  portable renderer implements the repeat, its ends and the stop.
- (b) UI5 profile, and portable apps must not use them (a linter rule on
  the fourth `t_arg` of `start_timer` and on `stop_timer`) - the current
  decision without the silent difference.
- (c) The current decision: UI5 profile, nothing more.

**Touches.** `profiles/portable.md` section 6, `portable-v1.json`
(`actions.wire`), `conformance/frontend/lib/checks/ui5.mjs`,
`renderers/adaptive-cards/host.mjs`, `renderers/terminal/session.mjs`.
