{
  "title": "Mobile left modal: natural zone list, one scroll surface, source-only CSS",
  "base": "/workspace/scratch/ccdb7c42ce26/ui-left-inspector-nkb-current",
  "scriptGit": "be8d1dfb5f461c8e764ad0a5996e34ac15ec73c6",
  "pre": {
    "path": "src/styles.css",
    "bytes": 91757,
    "git": "40e031f0cf00459346545e3e9660664e67d63ae7",
    "sha256": "33ed4ae757d1320857adb8ed9704e65ddabef43625d4d48563b8d390301bd480"
  },
  "post": {
    "bytes": 92422,
    "git": "89644b7ca632f9ec9cac83be71fdba040c144353",
    "sha256": "74f348d08a8ffabde1dce4621a1c425bd0f0e22b89f5798d1a30cc8e181913a3"
  },
  "why": "Actual first pilot 390/320 list clientHeight 41px and row height48px=>0 complete rows, irrespective outer scroll. Existing .panel-block.grow flex:1/min-height120 and .zone-list overflow-y:auto shrink nested scroll. App activeDrawer uses compactLayout <=1280. CSS only inside exact existing max1280 query and sidebar[role=dialog]. Desktop untouched by both predicate and breakpoint. Preserve CRLF/all old bytes. Make grow & list flex:0 0 auto, min-height0, overflow visible; outer sidebar overflow-y:auto unchanged, sticky header unchanged. Scroll padding 72/12, row margin4, long ASCII user zone names overflow-wrap:anywhere. No extra JS, data, UI, handler, history.",
  "baseline": {
    "desktop": {
      "card": 442.5,
      "visibleRows": 4
    },
    "mobile": {
      "320": {
        "drawerHeight": 583,
        "listHeight": 41,
        "outerScrollHeight": 739,
        "visibleRows": 0
      },
      "390": {
        "drawerHeight": 707,
        "listHeight": 41,
        "outerScrollHeight": 739,
        "visibleRows": 0
      }
    }
  },
  "qa": [
    "After first pilot adoption, exact current styles preimage or rebase anchor with explicit old/new SHA and identical source except insertion. Run script dry-run clone, --apply only isolated clone; no hardlink in-place (atomic replace). Target existing ReadonlyPanels.test.tsx/group modal tests and tsc/build when resources quiet. Not yet run.",
    "Same candidate and prior exact UI input NKB 11 fixtures/4 zones; baseline/candidate 1440x900,390x844,320x720. Additional 1280/1281 width breakpoint probes on identical heights for computed rule scope. Desktop card/list heights, geometry/canvas/client widths and screenshot pixels exact baseline/candidate (same build inputs, no other edits); 1281 nonmodal unchanged; 1280 role dialog active only.",
    "Mobile initial list natural height >=sum actual row heights+gaps (4x48+3x4=204px typical) and scrollHeight<=clientHeight+1; overflowY visible, inner scrollTop stays0. Outer sidebar.scrollHeight>clientHeight and scrollTop changes from user wheel/touch motion over zone list. At 390/320 fully visible initial row count may stay 0 if below fold; this is not a failure if ordinary one scrolling action reveals all4 sequentially. No fake programmatically setting list.scrollTop; use wheel or keyboard native.",
    "Click each of four rows using public UI after scrolling; each must be fully inside viewport below sticky header and above drawer bottom, center elementFromPoint belongs to row; 44x44 min, selected styling and selected entity correct. Tab from add button to each zone, reverse Shift+Tab; when focus enters each row center not occluded (all row fully visible ideally). Header close button remains visible at every scroll position and >=44px; Escape and click close restore prior work surface, outer status bar/footer geometry and inert logic unchanged. Screenshot top, middle, last, keyboard focus last, closed plan.",
    "At end outer scroll reveal full legend (not clipped), no horizontal scroll sidebar/list/body. Stress additional valid 24 synthetic nonoverlapping zones or existing longer layout with long ASCII/JP names: no cutoff, all reachable via single outer scroll, no nested scroll, 44px. Keep this fixture separate from NKB and never claim production/reconstruction approval.",
    "Before/after UI-only scroll, selection, keyboard traversal, and drawer open/close normalized native JSON and ordinary SVG/DXF/both CSV exact; no Undo enabled by these operations. Prior first-pilot actual generation/cancel/Undo/Redo/empty/project-ID/lock/viewing gates retain. No canvas or selection behavior changes. Record actual before/after screenshots and per-width receipt, no browser run child."
  ]
}
