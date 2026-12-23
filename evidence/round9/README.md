# Round 9 evidence manifest

## Capture contract

- Captured: 2026-08-07 JST
- App: `floorplan v3.0`, save schema v4
- Scenario: default restaurant, deterministic auto layout, 8 zones / 10 fixtures / validation 100
- Random seed: none; templates and placement use deterministic ordering
- Browser source: Codex in-app browser / Chrome CDP against `http://127.0.0.1:5173/`
- Chrome connector: 151.0.7922.76; capture DPR 1
- OS / GPU: Windows 10 Home 2009; Intel(R) UHD Graphics, driver 27.20.100.9664
- Required viewports: 1680×1050, 1280×720, 880×720, 375×720 or 375×812
- Visual scores are assigned only from the current Round 9 build. Files containing `baseline` or `interim` are diagnostic and are not release candidates.

## Release-candidate images

| File | View | Purpose |
|---|---|---|
| `aaa-2d-fit-1280-final-r9.png` | 1280×720 / 2D / viewing | Fit regression and construction-tag clearance |
| `aaa-3d-work-authored-final-r9.png` | 1280×720 / 3D / work | Authored-only source-of-truth view; no staging badge or unauthored décor |
| `aaa-3d-presentation-staging-final-r9.png` | 1280×720 / 3D / presentation | Explicit non-authored staging and exclusion badge |
| `aaa-accessible-dialog-final-r9.png` | 1280×720 | Modal prompt, impact/recovery copy and initial input focus |
| `aaa-ui-narrow-880-r9.png` | 880px | Narrow workspace without drawer |
| `aaa-ui-narrow-880-left-drawer-r9.png` | 880px | Modal drawer, inert background and focus containment |
| `aaa-ui-mobile-375-r9.png` | 375px | Mobile header/workspace, horizontal overflow 0 |
| `aaa-ui-mobile-375-right-drawer-r9.png` | 375px | Mobile right drawer |
| `aaa-3d-edit-fast-final-r9.png` | 3D edit-fast | Semantic-color fast LOD and local -Z front cue |
| `aaa-3d-high-quality-final-r9.png` | 3D viewing | Current HQ ceiling; remains an explicit AAA FAIL reference |

## Measured visual gates

- 1280/880 2D Fit: tools-to-union 14.837px、union-to-status 14.945px、union-to-footer 45.945px
- 375 2D Fit: left/right 12.828/14.180px、tools-to-union 22.862px、union-to-status 23.094px、union-to-footer 69.094px
- All Fit runs: 7/7 visible extents included, horizontal/vertical overflow 0, console warning/error 0
- Canvas keyboard: one sequential tab stop, 30/30 visible entities removed from sequential Tab order, N/P and viewing arrows preserve canvas focus
- 3D source truth: work has no staging note; presentation exposes the non-authored exclusion note; returning to work removes staging
- App dialog: app root inert, input or cancel receives safe initial focus, Shift+Tab/Tab wraps, Escape and Cancel remove the portal and restore the persistent trigger; browser-native dialog 0
- 3D quality switch final run: click completion 2,921ms, first observed busy state 2,952ms, detailed ready 4,167ms; feedback semantics PASS, performance gate FAIL
- Independent final visual result: overall approximately 6.8/10, P0=0, AAA FAIL
- Final in-app browser console: warning 0 / error 0

## Automated gates

- Documentation links: 26 indexes, 0 broken
- Unit/integration: 48 files, 644 tests passed
- TypeScript: `npm run lint` passed
- Production: 2,044 modules; single-file `dist/index.html` 2,911.74kB / gzip 877.43kB

## SHA-256

| Artifact | SHA-256 |
|---|---|
| `dist/index.html` | `978D0BD36C4F3F351EDF5911C77B7C289E6FBE1BA54F101E680052CD32025F1A` |
| `aaa-2d-fit-1280-final-r9.png` | `D02996F8A4283A0DFDA9DB5B4B51F87DA5CBE3CD1A776291B82A5D4DBEB5648C` |
| `aaa-3d-work-authored-final-r9.png` | `936B1C758ED070AC74AE26F24928C1F5BE87C1762FB44634B079864CDDCF81CF` |
| `aaa-3d-presentation-staging-final-r9.png` | `64752AD48FFCAE8510EFB3943ECC47D20752961097E4E9DD4C1F179E95157C69` |
| `aaa-accessible-dialog-final-r9.png` | `99AD160BE7267C4D073B90EF8B88DDCD6A3F2549CB9E86873D1542D6AA81C4A6` |
| `aaa-3d-edit-fast-final-r9.png` | `81DC3DEC8D675240898BCA58C1391F7E5A54910677F5519488A5AD6601A885B1` |
| `aaa-ui-narrow-880-r9.png` | `024FAB6B8C2AE8F788E502B67D2B9B7C1CDCDFC8B336282F1CC00023F08DB289` |
| `aaa-ui-mobile-375-r9.png` | `6E5D9C1608471002FB75B706402A951793A5DF8ED6670921B6B3C3AD56CE3EC3` |

The source of truth is this manifest plus `docs/AAA_ROUND9_PLAN.md`; diagnostic screenshots are never promoted by filename alone.
