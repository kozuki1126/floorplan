{
  "scope": "original accepted-latest KZ baseline A0 HOLD; no B/A1 execution; no source adoption",
  "receiptSHA256": "28cf4bca277c40bf7e5f964c33d7ed4e9b46286f79fc7737f69ac8a75b9b567d",
  "originalArchiveSHA256": "78aaae7f620cb546d27ca1a6521a459dd4e1082fc976e50fb20dcd4cd17f5ada",
  "build": "4572a568162baab8859871a0591bc606baaddadc3e8e3f5cc347ea3144039e22",
  "candidateBuild": "a7fabf78b686b02495ed0be159c22addbaa7fc5f6ef044e295e25b3dbfc98e03",
  "attemptedChecks": 813,
  "actualFatal": "Locator expected to have count '0'\nActual value: 1 \nCall log:\n  - Expect \"to_have_count\" with timeout 5000ms\n  - waiting for locator(\".right-panel\").locator(\".validation\").locator(\"[data-validation-active=true]\")\n    14 \u00d7 locator resolved to 1 element\n       - unexpected value \"1\"\n",
  "sourceExplanation": "App L2935-2938 Escape only sets single selection null. L1113-1131 level-only sets null focus and selection but active issue id persists. L1555-1561 explicit ViewPanel level-tab click clears all four states even if same valid level (claimActiveLevel L835-842). No app mutation or gate relaxation; new independent workflow pending root authorization.",
  "previousScope": "Original Escape reset HOLD retained, not reclassified."
}
