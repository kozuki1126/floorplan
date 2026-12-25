{
  "scope": "Static independent RCS26 actual A3 readability review; not implemented",
  "actual": {
    "pdfSha256": "c1437f86dc13f20dd1ce3e7417c5f483f996c7a5a286fc1101f6f161c69ed52a",
    "pngSha256": "81183e3e4607b98391122175f352db83a10ca8e7d59494008f98614a4860d28b",
    "svgSha256": "317ed500a541210b30e0ba99ea137b732a6c18cf139761402ed0bb4b1bfaba92",
    "loadedSha256": "ef5a2c18396059a8340d1b28f38a4b0f22fb9ee941a84d5fd3d1b8b6bd430429",
    "pages": 1,
    "scale": "1:100",
    "paper": "A3 landscape",
    "fixtures": 63,
    "existingFixturesPreserved": 61,
    "zones": 8,
    "reservations": 9,
    "sourceRoutes": 5,
    "observedIssue": "No human-readable fixture locator marks; RCS two plain rectangles in checkout-waiting zone; zone and opening marks visible, no equivalent fixture marks; existing title refers to fixture CSV."
  },
  "proposal": "Separate optional selected single-fixture reference SVG, same canonical A3 geometry and scale; exact existing current floor selection, short whole-building A4 schedule ordinal derived from original doc.fixtures ordering; permanent key full ID and revision, no re-numbering after floor filter. Include stored model/name and registered XYZ/WDH, no authenticity/support/clearance or installation claim. Don't imply permanent ordinal or autofulfillment. Only safe bounded non-overlapping tag; reject missing/duplicate/off-floor/stale/hidden/malformed geometry or no valid tag area. Retain all existing ordinary exports.",
  "fixtures": [
    {
      "ordinal": 62,
      "id": "fixture-mini-super-rcs612n-bagging-trial-bagging-rcs612n-1",
      "registered": [
        3100,
        18075,
        1825,
        600,
        1200,
        0
      ],
      "polygonCenterSvg": [
        320.75,
        683.1666666666666
      ]
    },
    {
      "ordinal": 63,
      "id": "fixture-mini-super-rcs612n-bagging-trial-bagging-rcs612n-2",
      "registered": [
        5275,
        18075,
        1825,
        600,
        1200,
        0
      ],
      "polygonCenterSvg": [
        393.25,
        683.1666666666666
      ]
    }
  ],
  "checks": [
    "A3 selected SVG only, separate non-authoritative title and profile",
    "exact 63 fixture node+all original geometry, document, phase, quantity, pricing, scale; all old A3/SVG/DXF/A4/CSV/JSON before-after and cross-build unchanged",
    "all preexisting SVG canonical nodes exact, only declared overlay group/explicit derived profile metadata; composite outside frozen ROI pixel0",
    "3mm paper text, full ID readable/metadata, no collision/clipping, exact current-floor selected polygon only",
    "actual 1440 and 320, RCS both individually; negatives stale/offlevel, duplicate IDs, empty, hidden, invalid geometry, no-safe-location, legacy floor",
    "JS execution/build/browser not performed; no JIS or actual printer certification"
  ],
  "decision": "source proposal only, no ref/app changes"
}
