# Hyperflow Extension v6.0 — Low-Level Design (LLD)

## 1. Architecture Overview
The extension acts as the **Browser Observation, Intent Recording, Semantic Fingerprinting, Deterministic Validation, and CDP Control Layer** for Hyperflow (`localhost:3000` Node Bridge, `localhost:8000` Python Deterministic Engine, `localhost:5050` Single Base Harness Agent).

```text
Web Page (Top + Iframes + Shadow DOM)
   ├── DOMUtils / SelectorGenerator / FingerprintExtractor / SnapshotBuilder (E1..En)
   ├── IntentRecorder + SPAObserver (coalesced fills, password masking, nav)
   ├── ActionValidator + DOMExecutor (uniqueness + weighted similarity healing)
   └── ContentController
          ↕ chrome.runtime messaging
Background Service Worker (MV3 ES Module)
   ├── CDPManager (chrome.debugger: AXTree, DOMSnapshot, Input.*, Network, Screenshot)
   ├── TabManager (multi-tab injection, persistent isLiveMode across reloads)
   ├── SessionStore (recorded intent trajectory + pick history)
   ├── ServerBridge (SSE /api/stream + HTTP :3000 + Python /browser/selector/optimize :8000)
   └── CommandRouter (SSE + internal + externally_connectable RPC)
```

## 2. Module & Class Design

### Shared (`src/shared/`)
- **`BrowserEnv`** (`browser_env.js`): Cross-browser WebExtension API wrapper (`browser ?? chrome`), `supportsDebugger`, `supportsSidePanel`, `isRestrictedUrl()`, Promise wrappers for `storage.local` and `tabs`.
- **`protocol.js`**: Canonical `MSG` constants, `ENDPOINTS`, `EXTENSION_MODES`, and `createEnvelope()`.

### Content Layer (`src/content/`)
- **`EventBus`** (`core/namespace.js`): Lightweight pub/sub on `globalThis.__HF`.
- **`OverlayUI`** (`ui/overlay_ui.js`): Hover highlight box, element tag/size badge, top-frame mode banner, toast notifications, and live selector tester highlights.
- **`DOMUtils`** (`dom/dom_utils.js`): Shadow DOM piercing (`queryAllDeep`, `getDeepTarget` via `composedPath`), iframe metadata (`getFrameInfo`), visibility/interactability filters, dynamic ID/class rejection (`isStableId`, `isStableClass`).
- **`SelectorGenerator`** (`dom/selector_engine.js`): 4-tier candidate generator (`test_id`, `role`, `label`, `id`, `aria`, `placeholder`, `name`, `text`, `data_attr`, `class`, `scoped`, `rel_xpath`, `xpath`, `css_path`, `abs_xpath`) with live match counting and Playwright Python/TS snippet generation.
- **`FingerprintExtractor`** (`dom/fingerprint.js`): Builds full semantic element fingerprint (`accessibleName`, `role`, `domContext.nearbyHeading`, `domContext.table`, `siblings`, `ancestors`, `frameInfo`) and implements weighted similarity scoring (`computeSimilarity`) for zero-LLM healing.
- **`SnapshotBuilder`** (`dom/snapshot_builder.js`): Filters raw DOM down to interactive visible nodes, ranks by query keywords/role, assigns ephemeral IDs `E1..En` in `Map<string, Element>`, and exposes `expandContext(eids, include)` for progressive context retrieval.
- **`SPAObserver`** (`recorder/spa_observer.js`): Detects `popstate`, `hashchange`, and SPA URL transitions + `captureObservation()`.
- **`IntentRecorder`** (`recorder/intent_recorder.js`): Coalesces rapid `input` events per field into one `browser_fill`, masks sensitive fields (`password`, `otp`, `cvv`, `token`, `cc-*`) as `{{secret:...}}`, and records `click`, `select`, `check`/`uncheck`, `submit`, `paste`, and shortcuts with before/after observations.
- **`ActionValidator`** (`runtime/validator.js`): Validates single selectors or candidate lists (`count === 1`, `visible`, `enabled`) and performs local similarity recovery (`resolveBySimilarity`).
- **`DOMExecutor`** (`runtime/dom_executor.js`): Executes deterministic actions by `eid` or fallback selector list.
- **`ContentController`** (`core/controller.js`): Orchestrates `idle`, `inspect`, and `record` modes and handles all runtime commands.

### Background Layer (`src/background/`)
- **`CDPManager`** (`cdp_manager.js`): Wraps `chrome.debugger` (`1.3`) for `Accessibility.getFullAXTree` (filtered), `DOMSnapshot.captureSnapshot`, `Page.captureScreenshot` (with `tabs.captureVisibleTab` fallback), `Input.dispatchMouseEvent` / `Input.insertText` (`isTrusted=true`), and `Network.*` / `Runtime.*` monitoring (`getNetworkStatus`, `getConsoleErrors`).
- **`TabManager`** (`tab_manager.js`): Multi-tab script injection across `allFrames` and preserves `isLiveMode` on `CONTENT_READY` across reloads/redirects.
- **`SessionStore`** (`session_store.js`): Persists `last_picked_element`, `pick_history`, and `recorded_steps`.
- **`ServerBridge`** (`sse_bridge.js`): Connects to `GET /api/stream`, enriches picked elements via Python `POST /browser/selector/optimize`, and relays `browser_command_result`.
- **`CommandRouter`** (`command_router.js`): Unified RPC router for SSE commands, popup/sidePanel requests, content events, and `externally_connectable` calls.

### UI Layer (`src/ui/`)
- **`PopupController`** (`popup.js` + `popup.html` + `popup.css`): Works in both extension popup and Chrome Side Panel (`side_panel`). Supports Inspector, Smart Recording, Filtered Element Registry preview (`E1..En`), CDP Debugger/AXTree/Network/Screenshot triggers, Playwright CodeGen, Live Selector Tester, and Pick History.
