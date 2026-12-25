# Own-evidence audit — Archon reports and app

Audit date: 23 December 2026 (UTC). Evidence/provenance audit only, not a legal opinion or finding of wrongdoing.

## Bottom line

**No supplied primary record genuinely substantiates the inheritance allegation.** No deceased estate, will/intestacy, grant, beneficiary entitlement, inventory, distribution, inherited amount or diverted estate asset is established. Missing substantiation is not disproof.

Both four-page PDFs repeat the same substantive narrative and explicitly disclaim certified-exhibit status (p. 1). They do not independently confirm one another or the app. No criminality is inferred from names, identifiers, state codes, scores, family exposure or anomalies.

## Scope and preservation

Read both PDFs with `pdftotext -layout`; inspect data/types/validators read-only; hash both PDFs and ZIP. ZIP not extracted or independently compared to current app. Only the two requested deliverables written; no app edits, reverts, installations, builds or web searches.

**Concurrent changes:** other work changed data/validators during audit. Initial seed/historical validator observations are distinguished from later exports, which quarantine fixtures and return no evasion probability. Those corrections add no primary evidence. No other work reverted. JSON records code-snapshot hashes; future edits may move code lines.

JSON exact excerpts preserve extraction whitespace; Markdown quotes normalize whitespace only. PDF pages physical, 1-based; code lines 1-based/page null.

- **D21:** `archon-forensic-dossier-2026-12-21 2.pdf`, four pages.
- **D22:** `archon-forensic-dossier-2026-12-22.pdf`, four pages.
- **App:** `output/archon/src/data/caseStudyData.ts`.
- **Types:** `output/archon/src/types/forensic.ts`.
- **Validators:** `output/archon/src/services/forensicValidators.ts`.

### SHA-256 of exact supplied bytes

- `archon-forensic-dossier-2026-12-21 2.pdf` — 95,653 bytes; `948d4e9fbf15969a7f49a8ea93c006d96c23094798a68f4ac3009887ba2bfd1e`.
- `archon-forensic-dossier-2026-12-22.pdf` — 95,628 bytes; `ce1f6c61ecb33788c72c3b8ece6f586cae76af0b3095f539a365e59bc26d6421`.
- `archon-forensic-intelligence-platform-dec-23-2026-5-33-57-am.zip` — 4,023,362 bytes; `eb41f5a5c86e70541371df5ab612a684d87ad4fb6ce8228137360f5ff3b79763`.

Substantive PDF text is identical; differences are timestamp, embedded digests/footer and preparer label (Archon Forensic Workspace Analyst versus Kavinath). A label does not verify signature/authorship/identity.

### Embedded digest mismatches

- `archon-forensic-dossier-2026-12-21 2.pdf`, p. 4: printed `a985faafd8a0104af78e87e5b7b13b1b3c55ef3bb8a1aa5abaff91b21ba5db2f` does **not** match actual PDF bytes.
- `archon-forensic-dossier-2026-12-22.pdf`, p. 4: printed `feb8ca19350353bb9ca1683af0071b0d993ece1f476d078b41545d36ae2fa7c0` does **not** match actual PDF bytes.

Printed hash may refer to an unspecified payload; do not use it to validate delivered PDF bytes. Mismatch alone is not tampering.

## Classification and inheritance support

Taxonomy: **user allegation / report assertion / primary record / public-source verified**. All extracted claims are **report assertion**, including code claims. Zero underlying primary records and zero publicly verified claims supplied. Intake NRIC is attributed secondhand; original intake absent. Request names inheritance allegation without supplying its substantive factual account; none is invented. Local hashes/math are audit checks, not public-source verification.

Nothing supplied establishes inheritance as entitlement or traced transaction. “Parental estate transfers” is seeded narrative. `FAMILY_INHERITANCE` is a schema option, not an instance among four seeded source-of-funds records. Even genuine parentage, officeholding, company existence or transfer would not identify a deceased estate/beneficiary share.

Genuinely demonstrated: report/fixture wording; duplicate exports; literal IBAN length 21/MOD-97 **31** (expected 1); DOB interval **2,519 days**, 6y10m23d; Saturday **14 October 2017**; subtraction 14.20m−1.45m=12.75m; sample-hash matches. None authenticates an account/identity, proves criminality or substantiates inheritance.

## Synthetic evidence and contradictions

All ten schedule gazettes are **Case Fixture** (p. 2; Swiss excerpts continue p. 3); p. 4/seeded app nevertheless badge some T1/approved. USD 1.45m MT103 is explicitly fixture on p. 3 yet authenticated/T2 elsewhere. No actual JPN/gazette/SWIFT/court/registry originals reproduced. Current app quarantine adds no authentication.

| Claimed exhibit/edge | Sample bytes | Full seeded SHA-256 |
|---|---|---|
| Form A | `test` | `9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08` |
| Zefix Arkion | `apple` | `3a7bd3e2360a3d29eea436fcfb7e44c735d117c42d1c1835420b6b9942dd4f1b` |
| SSM Crestline | `password` | `5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8` |
| Trust deed | `5` | `ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d` |
| SWIFT MT103 | `abcd` | `88d4266fd4e6338d13b845fcf289579d209c897823b9217da3e161936f031589` |
| High Court | `foo` | `2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae` |
| Labuan trustee edge | `4` | `4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a` |
| ICIJ ownership edge | `\n` (one newline byte) | `01ba4719c80b6fe911b091a7c05124b64eeece964e09c058ef8f9805daca546b` |

Not demonstrated hashes of named multi-kilobyte originals. Repetitive JPN/gazette digests are unauthenticated, without claiming known preimages. Swiss `shab-SHAB-` prefixes are not hexadecimal hashes.

- **Corporate:** p. 1 Arkion CHE-101.693.512/voluntary erasure 2025 versus fixture CHE-108.628.918/judicial dissolution 2019; Trustees CHE-110.050.632 merged into seed. Keep separate.
- **Identity:** p. 3 distinguishes intake 960906-08-5839 from fixture 960906-14-XXXX and alleged primary 891014-14-5231. Do not assign to current user/one person by similarity.
- **Name/age:** different edit-distance pairs; phonetic-divergence conflicts with G525 match. On claimed inquiry 14 August 2023 ages are 33/26, not seeded 34/27. Child of officeholder is not impossible.
- **Checks/legal:** IBAN alpha-tail exit precedes MOD-97; numeric-only premise unverified. Weekend/citation/trust-role flags do not establish forgery/sham/crime; verify contemporaneous law.
- **Amounts:** balance, fixture transfer, loan and freeze ceiling are different concepts. Never aggregate currencies/stocks/flows into an estate.
- **Model:** no screening responses/biometric originals. Initial 98.4 evasion constant replaced concurrently with null/NOT ASSESSED. Current zero verified amounts/scores mean not established, not no funds/clearance.

## Page-referenced claims and gaps

Each entry is **report assertion**. JSON contains separate exact excerpts for both PDFs where applicable, code lines, classifications, flags, gaps and primary records needed. Quotations establish only source wording.

### E01 — Draft reports are not independent confirmation

- **Source:** D21/D22, p. 1: “This PDF is a structured draft forensic dossier generated from local workspace records, deterministic checks, and user-archived items.”
- **Source:** D21/D22, p. 1: “a certified court exhibit or government filing.”

**Assessment:** Same substantive narrative in both PDFs; disclaimer admits locally generated drafts, not certified exhibits.

**Gap:** No executed certification or reproduced originals.

**Primary records needed:** Actual originals, authenticated inventory and signed attestation.

### E02 — Catalog does not authenticate 12 documents

- **Source:** D21/D22, p. 1: “12 workspace docs + 0 cloud webpage archives cataloged with”

**Assessment:** Titles and hash strings do not establish possession/authentication. ZIP hashed only, not extracted or compared.

**Gap:** No original bank/JPN/court/registry/gazette pages in these PDFs.

**Primary records needed:** Each actual source file, issuer/acquisition record and fresh byte hash.

### E03 — Geneva negative search

- **Source:** D21/D22, p. 1: “No Zefix or Geneva RC record located;”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 45: “Broad web and direct queries against Swiss Cantonal Registries (Geneva RC) and Zefix confirm zero verified corporate listing.”

**Assessment:** Unverified report/seed assertion, not official non-existence or misconduct.

**Gap:** No query response, variants/scope or certificate.

**Primary records needed:** Complete dated Zefix/cantonal results and official scoped negative attestation.

### E04 — Corporate UID/history contradiction and conflation

- **Source:** D21/D22, p. 1: “CHE-101.693.512”
- **Source:** D21/D22, p. 1: “ERASED (3 Feb 2025)”
- **Source:** D21/D22, p. 1: “Members' Voluntary Liquidation — NOT court-ordered”
- **Source:** D21/D22, p. 3: “SHAB-2019-0204-0988 (2019-02-04) · UID CHE-108.628.918 [Case Fixture]”
- **Source:** D21/D22, p. 3: “Par jugement du Tribunal de première instance du 18.01.2019, la société a été dissoute d'office conformément à l'art. 731b CO.”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 60: “name: 'Arkion SA (radiée) / Arkion Trustees SA (en liquidation)',”

**Assessment:** Page 1 uses Arkion CHE-101.693.512, voluntary erasure February 2025; fixtures use CHE-108.628.918, judicial dissolution 2019. Seed also merges Trustees CHE-110.050.632. Distinguish each identity.

**Gap:** No underlying separate certified histories or UK/HK/US filings/links.

**Primary records needed:** Separate official exact-UID/CRN/BRN/CIK records and original SHAB notices.

### E05 — Ten gazette schedule entries are fixtures

- **Source:** D21/D22, p. 1: “5 Malaysian Warta Kerajaan entries and 5 Swiss SHAB entries”
- **Source:** D21/D22, p. 2: “SHAB-1999-0412-0081 (1999-04-12) · UID CHE-108.628.918 [Case Fixture]”

**Assessment:** All five MY and five CH schedule entries are Case Fixture, not independently verified gazettes. Official titles/excerpts do not change that.

**Gap:** No official issue scans/XML or authenticated publication IDs.

**Primary records needed:** Official original issues/notices with page, appointee/entity and issuer matching.

### E06 — Ministerial and port appointments

- **Source:** D21/D22, p. 2: “D.Y.M.M. Sultan telah memperkenankan pelantikan Y.B. Dato' Seri Dr. K. Ganesam sebagai Ahli Majlis Mesyuarat Kerajaan”
- **Source:** D21/D22, p. 2: “melantik Dato' Seri Dr. K. Ganesam sebagai Pengerusi Lembaga Pelabuhan bagi”

**Assessment:** Fixture quotations do not prove officeholding or parental identity, and officeholding would not prove inherited wealth.

**Gap:** No authentic appointment issues or identity link.

**Primary records needed:** Original Sel. G.N. 182/2008, 214/2010 and P.U. (B) 290/2013, 412/2015; authenticated appointee identity.

### E07 — Deed poll and identity overlay

- **Source:** D21/D22, p. 2: “P.U. (B) 512/2018 (2018-04-10) · National Registration Act 1959 (Act 78) & Kaedah-Kaedah Mahkamah 2012 [Case Fixture]”
- **Source:** D21/D22, p. 2: “FORENSIK: Penukaran nama ini TIDAK MENGUBAH tarikh lahir rasmi 14 Oktober 1989 mahupun nombor K/P di dalam daftar JPN.”
- **Source:** D21/D22, p. 3: “JPN Certified Birth Certificate B-771928-89”
- **Source:** D21/D22, p. 3: “891014-14-5231”
- **Source:** D21/D22, p. 3: “Claimed 960906-14-XXXX / Offshore KYC Dossier Profile”

**Assessment:** Purported deed poll is Case Fixture with embedded forensic commentary. Profile heading Primary Record is not JPN certification. No identity merger is justified.

**Gap:** No executed deed, JPN birth/identity record, passport or original onboarding dossier.

**Primary records needed:** Executed deed poll, actual official notice, authorized JPN history and original bank onboarding.

### E08 — User-attributed intake NRIC is not fixture identity

- **Source:** D21/D22, p. 3: “Separate user-supplied intake NRIC 960906-08-5839 carries Malaysian state code 08 (Perak), distinct from demo fixture code 14 (W.P. Kuala Lumpur).”

**Assessment:** Report distinguishes intake 960906-08-5839/code 08 from fixture code 14. Original intake not supplied. Syntax, state codes and name similarity prove neither identity nor criminality/parentage/inheritance.

**Gap:** No signed intake or authorized JPN/bank response. Never assign fixture to current user by name.

**Primary records needed:** Original intake and authenticated records for correct individual.

### E09 — DOB/name math and age errors

- **Source:** D21/D22, p. 3: “6 Years, 10 Months, 23 Days (2519 days)”
- **Source:** D21/D22, p. 3: “Edit distance 1 | Soundex G525 (Phonetic Identical Match)”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 114: “(Edit distance 2, phonetic divergence).”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 1411: “(Levenshtein distance 2; Soundex phonetic match G525).”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 1428: “maccInquiry2023: 34”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 1444: “maccInquiry2023: 27”

**Assessment:** DOB interval independently confirms 2,519 days, 6y10m23d. Distance 1 Ganesam/Ganesan and distance 2 Ganesam/Ganeshan use different pairs; seeded phonetic-divergence conflicts with G525 match. At claimed inquiry 14 August 2023 ages are 33/26, not seeded 34/27. A child may have an officeholding parent; no inheritance impossibility follows.

**Gap:** Underlying identities unauthenticated; no career/wealth record supports evasion inference.

**Primary records needed:** Authenticated DOB/identity, exact event dates and actual conduct evidence.

### E10 — Parentage and MACC/JPN biometric claims

- **Source:** D21/D22, p. 4: “Jabatan Pendaftaran Negara (JPN) Birth Extract: B-771928-89”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 716: “mother as Datin Seri V. Shanti.'”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 1459: “Biometric fingerprint matching by the Malaysian Anti-Corruption Commission (MACC) and JPN confirmed that the physical individual claiming identity as Kavinath Ganesan (DOB: 06-09-1996) is biometrically identical to KAVINATH A/L GANESAM (DOB: 14-10-1989, NRIC: 891014-14-5231). No statutory court order under the Births and Deaths Registration Act 1957 was ever granted to amend the birthdate.”

**Assessment:** Seeded parentage/biometric statements are not agency records. Later exports quarantine them and set paternity false, meaning not established, not disproved.

**Gap:** No birth extract, biometric report, custody or certified amendment/court history.

**Primary records needed:** Authorized birth/parentage records, authenticated MACC/JPN comparison and JPN/court history.

### E11 — IBAN, Saturday and citation checks

- **Source:** D21/D22, p. 3: “CH9300767000USD000001”
- **Source:** D21/D22, p. 3: “IBAN_MOD97_FAIL”
- **Source:** D21/D22, p. 3: “Saturday execution date; Swiss private banks and notaries are closed.”
- **Source:** D21/D22, p. 3: “AMLA Art. 9 governs MROS reporting duty, not Form A KYC declaration (CDB 20 Art. 27).”
- **Source:** `output/archon/src/services/forensicValidators.ts`, line 146: “ruleId: 'IBAN_CH_ILLEGAL_ALPHA',”
- **Source:** `output/archon/src/services/forensicValidators.ts`, line 199: “ruleId: 'IBAN_MOD97_FAIL',”

**Assessment:** Literal IBAN length 21 and MOD-97 remainder 31 independently confirm checksum failure, not account/holder identity or forgery. Validator exits alpha-tail before MOD-97; numeric-only Swiss-tail premise not official-specification-verified here. 14 October 2017 was Saturday, not proof signing impossible. Legal citations unverified; CDB 20 applied to 2017 needs contemporaneous review.

**Gap:** No authenticated bank coordinates/Form A, execution record or applicable legal/specification texts.

**Primary records needed:** Original bank-issued Form A/account details, execution/processing records and 2017-applicable rules/specification.

### E12 — Trust-role overlap implies collapse

- **Source:** D21/D22, p. 3: “Same party named as Settlor, Protector, and Sole Beneficiary.”
- **Source:** `output/archon/src/services/forensicValidators.ts`, line 671: “rendering trust assets direct property of the settlor subject to creditor and judicial attachment.”

**Assessment:** Matching asserted settlor/protector/beneficiary names does not establish a trust, sham/collapse or asset ownership; deed powers and governing-law determination required.

**Gap:** No executed deed/amendments, trustee acceptance or asset/distribution schedule.

**Primary records needed:** Original trust deed, actual powers, trustee/beneficiary accounts, title records and jurisdiction-specific legal assessment/order.

### E13 — USD 12.75m gap and claimed loan

- **Source:** D21/D22, p. 3: “Only USD 1,450,000 has a fixture MT103 entry; USD 12,750,000 lacks corroborating”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 1242: “declaredAmount: 12750000,”

**Assessment:** 14.20m minus 1.45m is 12.75m arithmetic only. No primary bank inputs/common period. App separately reuses 12.75m as purported loan. Neither means missing/stolen inheritance.

**Gap:** No full statements, scope/date reconciliation, transfer authentication or loan agreement.

**Primary records needed:** Authenticated bank statement series/transfers and reconciliation; original loan.

### E14 — USD 1.45m fixture MT103 promoted to T2

- **Source:** D21/D22, p. 4: “SWIFT MT103 Inward Telegraphic Transfer Confirmation”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 1010: “:20:TRF-2019-0312-99182 :32A:190312USD1450000, :50K:/KY329841 APEX MERIDIAN CAPITAL :59:/21417500045678 CRESTLINE VENTURES”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 685: “VALID_FORMAT: Field 20, 32A, 50K and 59 authentic cryptographic checksums”

**Assessment:** PDF calls it fixture, while p.4/seeded app call it authenticated/approved. Field snippet alone supplies no cryptographic authentication. Seed dates 12 March 2019, not necessarily 2018 incorporation funding. Current export quarantine adds no authentication.

**Gap:** No original authenticated message, sender/receiver statements or equity subscription.

**Primary records needed:** Bank-authenticated SWIFT/transaction confirmation, statements and subscription documents.

### E15 — Court order and USD 4.8m freeze

- **Source:** D21/D22, p. 4: “High Court of Malaya Order: WA-24NCC-412-08/2023”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 481: “label: 'Interim Mareva Asset Freeze',”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 483: “value: 4800000,”

**Assessment:** Title/seed narrative is not certified order. Even genuine interim freeze/inquiry does not prove guilt, source, ownership or inheritance.

**Gap:** No sealed full order, schedules, pleadings, docket response or final findings.

**Primary records needed:** Certified order/history, schedules and actual adjudicated findings if any.

### E16 — Confirmed PEP/RCA/crime screening

- **Source:** D21/D22, p. 3: “my-pep-ganesam-rca-4912”
- **Source:** D21/D22, p. 3: “my-pep-faiz-razak-812”
- **Source:** D21/D22, p. 3: “ch-seco-arkion-918”
- **Source:** D21/D22, p. 3: “Paternal linkage to senior politically exposed person explains asset accumulation and”
- **Source:** `output/archon/src/types/forensic.ts`, line 194: “officialListingUrl?: string;”

**Assessment:** Scores/IDs/labels are report/seed claims, not provider responses or crime findings. Current exports set scores zero, fixture IDs and UNDER_REVIEW: zero is not clearance. Family exposure does not explain wealth without tracing.

**Gap:** No dated provider listing, match dossier, office/relationship/agency evidence.

**Primary records needed:** Actual provider exports, primary office/relationship records, authentic agency/court findings.

### E17 — Corporate matches and ownership

- **Source:** D21/D22, p. 4: “SSM Malaysia Corporate Profile: Crestline Ventures Sdn Bhd”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 390: “label: '60% Foreign Direct Investment',”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 367: “label: '100% Registered Holding',”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 156: “sourceDocumentIds: ['doc:icij-offshore-node-apex', 'doc:coris-cayman-cert'],”

**Assessment:** 60/40 equity split and 100% trust holding are model assertions, not shareholder/BO evidence. Some seed references to CORIS/ICIJ/license/SEC sources are absent from 12-document catalog.

**Gap:** No actual registry/license/leak records, shareholders or nominee mandate.

**Primary records needed:** Dated SSM/CORIS/SEC/license originals, original leak node/source/date, shareholder registers and nominee/BO instruments.

### E18 — Hash provenance defects

- **Source:** D21/D22, p. 2: “SHA-256 (Prefix)”
- **Source:** D21/D22, p. 2: “shab-SHAB-1999-0..”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 616: “chainOfCustodySha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',”

**Assessment:** Eight full seed hashes match trivial sample strings exactly. Strong synthetic/placeholder indicator, not hashes demonstrated from named multi-kilobyte originals. Swiss shab-SHAB- prefixes are not hex hashes. Repetitive JPN/gazette hashes unauthenticated; no known-preimage claim for those. Current exports clear hashes.

**Gap:** No originals to rehash or actual custody records.

**Primary records needed:** Original files, acquisition/custody history and fresh byte hashes.

### E19 — Printed versus measured PDF digests

- **Source:** D21/D22, p. 4: “Report SHA-256 Digest:”

**Assessment:** Embedded full digests differ from independently measured whole-PDF hashes. May hash an unspecified payload; mismatch alone not tampering.

**Gap:** No hash-input definition or signed manifest.

**Primary records needed:** Manifest defining exactly what was hashed; actual byte digest/signature.

### E20 — 2017 CIMB closure and missing amount

- **Source:** D21/D22, p. 4: “Confirm nominee BO disclosure and obtain certified 2017 CIMB savings”
- **Source:** `output/archon/src/types/forensic.ts`, line 403: “closingChequeAmountMyr: string;”
- **Source:** `output/archon/src/types/forensic.ts`, line 408: “statementObtained: boolean;”

**Assessment:** Report recommends closure dossier; no closure/cheque/amount supplied. Intake type is schema, not actual event record.

**Gap:** No opening/closure instruction, signature mandate, statements, cheque or bank reply/estate link.

**Primary records needed:** Certified CIMB full forms/mandates/statements, closing cheque/clearing trail and correspondence.

### E21 — Inheritance / parental estate transfers

- **Source:** `output/archon/src/data/caseStudyData.ts`, line 1458: “completely detaching the USD 14.2M fund origin from Malaysian public procurement contracts and parental estate transfers.”
- **Source:** `output/archon/src/types/forensic.ts`, line 208: “'FAMILY_INHERITANCE'”

**Assessment:** Only seeded narrative mentions parental estate transfers. No death, estate, will, grant, inventory, distribution or traced payment. No primary support for entitlement/inherited amount/diversion; missing substantiation not disproof. FAMILY_INHERITANCE type has no instance among four seeded source-of-funds records.

**Gap:** No decedent/death/jurisdiction, executor, beneficiary basis or chain of title/payment.

**Primary records needed:** Death certificate; will/codicils/intestacy determination; probate/administration grant and docket; beneficiary/kinship proof; estate accounts/inventory and traced bank/title/trust distributions.

### E22 — Additional unsupported amounts

- **Source:** `output/archon/src/data/caseStudyData.ts`, line 51: “declaredCapital: 'EUR 25,000,000 (Purported)',”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 179: “paidUpCapital: 'MYR 2,500,000',”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 1309: “declaredAmount: 100000,”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 1581: “equityOrControl: '100% Family Owned (MYR 5,000,000 paid-up equity)',”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 1600: “USD 19,000,000 in foreign asset declarations”

**Assessment:** EUR 25m capital, MYR 2.5m Crestline capital, CHF 100k Arkion capital, MYR 5m family equity and USD 19m declaration lack primary support. Do not aggregate currencies, stocks, flows and freeze ceilings into inherited wealth.

**Gap:** No capital/valuation/declaration originals or estate linkage.

**Primary records needed:** Authenticated filings/valuations/declaration and estate inventory/distribution tracing.

### E23 — Concurrent quarantine and validator limits

- **Source:** `output/archon/src/data/caseStudyData.ts`, line 15: “UNVERIFIED RESEARCH FIXTURES: No original primary records have been uploaded;”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 1664: “chainOfCustodySha256: '',”
- **Source:** `output/archon/src/services/forensicValidators.ts`, line 768: “pepEvasionProbability: null,”
- **Source:** `output/archon/src/services/forensicValidators.ts`, line 714: “dDiff += 30;”
- **Source:** `output/archon/src/services/forensicValidators.ts`, line 758: “NOT ASSESSED: Political exposure, intent, evasion probability, parentage and inheritance entitlement require independently authenticated records.”
- **Source:** `output/archon/src/services/forensicValidators.ts`, line 928: “mode: 'LOCAL_GRAPH_FIXTURE_ONLY',”

**Assessment:** Initial read showed fixed 98.4 evasion probability/unconditional political narratives; later concurrent edits replaced them with null/NOT ASSESSED and quarantine exports. These changes add no primary evidence. Types/statuses/fixture graph are not authentication. Remaining date delta uses 30-day borrowing; NRIC day<=31 checks not full calendar validation; IBAN/weekend/trust categorical claims require caution.

**Gap:** Files changed during audit by other work; no calibrated model/source authentication.

**Primary records needed:** Authenticated originals and independent identity/legal review; version-aware provenance.

### E24 — Legal access rules and proposed actions

- **Source:** D21/D22, p. 4: “Official certification confirming non-existence of Archon Holdings SA in”
- **Source:** `output/archon/src/data/caseStudyData.ts`, line 834: “STRICTLY CLOSED TO PUBLIC & FOREIGN APPS (Effective 1 Oct 2026).”

**Assessment:** Swiss register dates, Cayman BOTA and Malaysian disclosure/legal bases unverified. Proposed/typed statuses are not actual filed/issued records.

**Gap:** No operative official legal text, application receipt or response.

**Primary records needed:** Applicable official law/access rules confirmed by counsel and actual filings/responses.

## Primary-record priorities

### 1. Establish estate/entitlement

- Death certificate identifying deceased/date/jurisdiction.
- Will/codicils and probate grant, or intestacy/letters of administration and estate docket.
- Executor authority and correct beneficiary identity/kinship records.

### 2. Trace assets/distributions

- Estate inventory/valuations, executor accounts and distribution receipts.
- Complete statements/authenticated transfers/cheques tracing specific estate assets.
- Land/share/trust titles and ownership-change instruments.

### 3. Resolve closure/identity separately

- Certified CIMB opening/closure forms, mandates, statements, cheque/clearing trail and reply.
- Authorized JPN identity/birth/amendment records, deed poll and court orders.

### 4. Authenticate cross-border assertions

- Separate official exact-ID registry/gazette originals.
- Executed trust deed/amendments and trustee asset/distribution records.
- Bank-authenticated Form A/IBAN/SWIFT/balances and certified court/agency records.

Use authorized bank/JPN channels and counsel-managed disclosure. Preserve actual originals, issuer/receipt dates, byte hashes and custody logs; never substitute fixtures or manufacture missing records.

## Limits

No public registry/agency confirmation, ZIP extraction or app modification. No assertion that external records or all other workspace records are absent; current law unverified. Inheritance remains unsubstantiated by these specified sources, not disproved. No criminality inference warranted.
