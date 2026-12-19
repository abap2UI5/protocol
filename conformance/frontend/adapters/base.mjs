/*
 * The adapter contract of the frontend suite. A frontend is plugged in by an
 * object with this shape (see conformance/frontend/README.md):
 *
 *   name, description        for the report
 *   profiles                 the view profiles it claims: core, portable, ui5, semantic
 *   capabilities             a Set of what it can do beyond the core (below)
 *   open({ mock })           once per suite run: launch what it needs
 *   start(run, { app, search, hash })
 *                            a FRESH frontend instance against run.url, started
 *                            the way that frontend starts an app; resolves once
 *                            the first answer is processed (or failed)
 *   fill(target, value)      the user edits a field: target { path, id, slot }
 *   press(target)            the user fires an event: target { text, event, id, slot, nav }
 *   closeBox({ action, text })  the user closes the open message box with
 *                            the button of `action` (labelled `text`)
 *   retry()                  the user re-sends the failed request from the
 *                            error the frontend shows (optional; Unsupported
 *                            when the frontend offers no retry)
 *   back()                   browser Back (capability "url")
 *   setModel(path, value, slot)  a two-way binding writes `path` (capability "modelEdit")
 *   query(selector)          the number of elements matching a CSS selector
 *                            in the rendered DOM, shadow roots included
 *                            (capability "dom"; deepCount below runs in
 *                            the page) - a markup probe a shadow root hid
 *                            from document.querySelector would pass
 *                            vacuously
 *   settle()                 resolves once the frontend is idle
 *   state()                  the normalized state (below)
 *   stop()                   end the instance (close the page)
 *   close()                  end the run
 *
 * An interaction the frontend cannot perform throws Unsupported - the check
 * is then skipped with that reason, not failed.
 *
 * Capabilities: dom (a rendered DOM: visible text, markup probes), url (a
 * browser URL: routes, Back), timers (runs START_TIMER), focus (SET_FOCUS
 * observable), concurrent (an interaction can start while a roundtrip is in
 * flight), modelEdit, boxClose, nest (renders NEST/NEST2), snapshot
 * (semantic snapshots), title (document title), wires (UI5-profile wire
 * forms beyond .eB: .eBP, queue-last, .eF).
 *
 * The normalized state:
 *   { started, app, id,                     last adopted APP / S_FRONT.ID
 *     slots: { MAIN|NEST|NEST2|POPUP|POPOVER: { open, text } },
 *     values: { "<path>": value },          bound field values on screen
 *     models: { MAIN|POPUP|POPOVER: data }, when the frontend exposes them
 *     messages: [{ kind: "toast"|"box", text, type? }],
 *     error: null | { text },               the error the frontend shows
 *     log: [string],                        diagnostics (unknown actions, ...)
 *     hash, title, focus, text, xss, snapshot }
 */
export class Unsupported extends Error {
  constructor(message) {
    super(message);
    this.name = "Unsupported";
  }
}

export const emptyState = () => ({
  started: false,
  app: null,
  id: null,
  slots: Object.fromEntries(["MAIN", "NEST", "NEST2", "POPUP", "POPOVER"].map((k) => [k, { open: false, text: "" }])),
  values: {},
  models: {},
  messages: [],
  error: null,
  log: [],
  text: "",
  xss: false,
});

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* Runs in the page: the elements matching `selector` in the document and
 * in every open shadow root under it (a custom element renders into one). */
export function deepCount(selector) {
  let n = 0;
  const visit = (root) => {
    n += root.querySelectorAll(selector).length;
    for (const el of root.querySelectorAll("*")) if (el.shadowRoot) visit(el.shadowRoot);
  };
  visit(document);
  return n;
}
