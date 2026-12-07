# ADXP-2227 Test Plan: Relationship dropdown parity, Add vs Edit Interested Party

## 1. Story summary

- **Key:** ADXP-2227 (given by the requester; the paste names it as the clarification that produced the story, and gives no separate story key).
- **Title and status, priority, labels, fix version, links:** not in the paste. The Jira connector was not used, and the run does not depend on it.
- **Source (verbatim paste):** `/tmp/claude-0/-home-user-Claude-agent/05f04a97-3936-57ac-a72c-bedf5ced4fc8/scratchpad/ADXP-2227-source.txt`
- **Comments:** none were pasted.
- **Acceptance criteria (numbered in paste order):**
  - AC-1: Positive. Personal Contact shows 10 Relationship values.
  - AC-2: Positive. Personal Contact save shows "Relationship: dropdown value" and is "saved as Designated Party in FSC".
  - AC-3: Positive. Professional Contact shows 12 Relationship values.
  - AC-4: Positive. Professional Contact save shows "Relationship: dropdown value" and is "saved as Trusted Advisor in FSC".
  - AC-5: Error. On UPDATE with a systemic error, "the standard error message is displayed AND the existing record ... is maintained". "Please see Figma for error message."
- **Purpose (not an AC):** the Relationship dropdown on Edit Interested Party must match Add Interested Party.
- **Sources reviewed:**
  - Pasted story.
  - Figma section `https://www.figma.com/design/7y9cgpW0CyHBfsobjfAg9R/DXP-Migration?node-id=3066-42813&m=dev`, read from the existing fetch (`output/ADXP-2227-figma/figma.md`, `figma.json`, and PNGs). No new fetch was made, and `FIGMA_TOKEN` was not used.
  - All nine frames were read from the PNGs and the text dump: 3066:52580, 3066:42814, 3066:42815, 3066:42816, 14928:191446, 5127:89486, 11005:155620, 5298:34109, 9830:54055.
- **Fetch failures and gaps:**
  - No Edit Interested Party frame is in the section. The only Edit control is the account-header "Edit" link on the success frame. Edit behavior is treated as an open question (Q-01, Blocker).
  - The link's own node 3066:42813 is not one of the nine frames (Q-21).
  - The error message named by AC-5 is not in the design. Frame 1.2 shows field-level validation text only (Q-14, Blocker).
  - "Form Fields and UX Requirements" is empty in the paste.
- **Design-data note:** several frames show sample values, including a phone-style value in name fields (5298, 9830), prefilled title, date of birth, and identity-verification fields (1.3, 1.11), and account identifiers. None of these values are copied into this plan or the workbook. The identity-verification fields are out of scope (Q-25).

## 2. Conflicts and gaps

Status key: **Resolved** (the new frames settle it), **Partly resolved** (the new frames settle part of it), **Open** (not changed by the new frames), **New** (found in this run). IDs C-1 to C-15 are the earlier conflicts from the prior run. IDs N-1 onward are new.

### Earlier conflicts (C-1 to C-15), status after the new frames

- **C-1 (Blocker, Q-02, Q-03). Partly resolved.** Frame 5127 now shows role-specific lists, which matches the AC's split. Frame 11005 still shows one 24-option list with no role context. The content of the 5127 lists conflicts with the AC (see N-1 and N-2).
- **C-2 (High, Q-05). Partly resolved.** Frame 5127 shows "Partners", not "Partner" (AC-1). Naming still needs a decision.
- **C-3 (High, Q-06). Open.** "Other" (AC-1 and AC-3) does not appear in 5127 or 11005.
- **C-4 (High, Q-09). Open, extended.** Design-only values are now found in 5127 as well (Grandparent, Child-in-Law, Former Spouse, Referrer, Relatives, Advisor), in addition to the 11005 values (Estate, Family Friend Other, Organization, Other Relative, Professional Advisor, Trust).
- **C-5 (High, Q-08). Partly resolved.** 5127 lists Spouse, Parent-in-Law, Siblings, and Siblings-in-Law as separate items. Frame 11005 still combines "Spouse or Former Spouse", "Siblings or Sibling-in-Law", and "Parent or Parent-in-Law".
- **C-6 (High, Q-07). Partly resolved.** 5127 lists Officer and Owner separately, matching AC-3. Frame 11005 still shows "Officer or Owner".
- **C-7 (Blocker, Q-01). Open.** No Edit frame exists in the section.
- **C-8 (High, Q-17). Partly resolved.** Frames 1.1 to 1.3 and 1.11 use "Role of Interested Party *", which matches the AC. Frames 5298 and 9830 use "Role of Designated person*" (new variant, see N-8).
- **C-9 (High, Q-16). Open.** Three labels now: AC "Relationship to PrimaryFirst PrimaryLast"; frames 1.x "Relationship to Interested Party *"; frame 9830 "Relationship".
- **C-10 (High, Q-13). Open, with new evidence.** Frames 1.x mark Relationship with "*", but frame 1.2 (the validation frame) shows no inline message for it (N-7).
- **C-11 (High, Q-15). Open.** "UPDATE" (AC) does not appear in any frame. The save control is "SAVE & EXIT".
- **C-12 (High, Q-14). Open.** Frame 1.2 is the error frame named by AC-5, but it shows field-level validation text only (for example "Please select role.", "Please enter first name."). It has no systemic-error message (N-6).
- **C-13 (High, Q-18). Open.** The success frame shows no FSC content.
- **C-14 (High, no question yet). Open.** Frame 11005 uses two text tones (grey and black). Frame 5127 uses one tone. The meaning of the tones is not labelled. Testers treat all options as selectable (no assumption number; add one if needed).
- **C-15 (High, Q-21). Open.** Node 3066:42813 is not one of the nine frames.
- **Terminology:** "Designated" (frame names and labels) against "Interested Party" (AC). Open.

### New conflicts and gaps (found in this run)

- **N-1 (High, Q-02, Q-05, Q-06, Q-08, Q-09).** Frame 5127 Personal list does not match AC-1. It has 15 items. Extra items with no AC match: Grandparent, Child-in-Law, Former Spouse, Co-Workers, Referrer, Relatives. "Other" is missing. "Friends", "Siblings", "Siblings-in-Law", and "Partners" are plural forms of AC values.
- **N-2 (High, Q-03, Q-10, Q-11, Q-09).** Frame 5127 Professional list does not match AC-3. It has 11 items, including the header-style "Financial Account Role" and the extra "Advisor". Missing from the frame: Coworker, Client, Other.
- **N-3 (High, Q-02, Q-03, Q-04).** Two designs for the same field disagree. Frame 5127 splits the values by role. Frame 11005 is one list of 24 values. For example, "Client" and "Coworker" are in 11005 but not in 5127, and "Co-Workers" is in 5127 Personal but "Coworker" is in AC Professional.
- **N-4 (High, Q-10).** "Co-Workers" is placed under Personal Contact in 5127. The AC places "Coworker" under Professional Contact.
- **N-5 (High, Q-19).** The success frame lists each Interested Party with Name and Access Level only. No frame shows "Relationship: <value>" or the Role value.
- **N-6 (Blocker, Q-14).** Frame 1.2 (named in AC-5) has no systemic-error message. It has field-level messages only.
- **N-7 (High, Q-13).** Frame 1.2 marks Relationship as required ("*") but shows no message for it while other required fields show messages.
- **N-8 (High, Q-17, Q-16).** Frames 5298 and 9830 are titled "Add Interested Parties" but use different labels ("Role of Designated person*", "Relationship") and show a phone-style value in First Name and Last Name. These frames are not Edit frames and cannot be used as the Edit reference. Treated as design defects, not requirements.
- **N-9 (High, Q-12).** Frame 1.3 open state shows two role options. No frame shows the Relationship dropdown open, so the Relationship values come only from 5127 and 11005.
- **N-10 (High, Q-27).** No frame shows the Relationship state before a role is selected.
- **N-11 (High, Q-25).** Frame 1.11 shows a second address ("Business") with the message "Add address details." This is outside the AC and out of scope.

### Other gaps

- **Missing rules:** Relationship required or optional (Q-13); role change (Q-22); legacy stored value on Edit (Q-23); display text format (Q-19); option order (Q-26).
- **Missing states:** no disabled or empty state for Relationship before a role is chosen (Q-27, TC024). No loading state in the design. No systemic-error text (Q-14).
- **Roles and permissions:** no role or permission variants beyond "authenticated and authorized". Not tested; see Section 4.
- **Non-functional:** accessibility baseline (Q-24, TC022); no performance target; desktop only (assumed); no analytics.
- **Integration:** FSC contract and failure behavior (Q-18). FSC failure paths are not covered, because the story defines none.
- **Edge cases not in an AC or design:** double submit on save, session expiry during save, concurrent edits. Listed here only; no test cases were written for them.

## 3. Traceability

Test case IDs are `E2E_TS1_TC<nnn>`. Suite number TS1 is an assumption (see Section 4). The workbook is `output/ADXP-2227-test-cases.xlsx` (sheet "Test Cases", 24 test cases, 61 step rows; sheet "Clarification Questions", 28 questions, 4 blockers).

### Acceptance criteria and Purpose

| Item | Summary | Test case IDs | Status |
| --- | --- | --- | --- |
| AC-1 | Personal Contact: 10 values | TC002, TC004, TC005, TC006, TC024 | Covered. Expected values depend on Q-02, Q-05, Q-06. |
| AC-2 | Personal Contact save; "Relationship: value"; Designated Party in FSC | TC009, TC010, TC011, TC012 | Covered. Depends on Q-15, Q-18, Q-19. |
| AC-3 | Professional Contact: 12 values | TC003, TC004, TC007 | Covered. Depends on Q-03, Q-07, Q-10, Q-11. |
| AC-4 | Professional Contact save; Trusted Advisor in FSC | TC013, TC014 | Covered. Depends on Q-18, Q-19. |
| AC-5 | Systemic error on UPDATE; standard error; record kept | TC019, TC020 | Covered. Error text is an assumption (Q-14, Blocker). |
| Purpose | Edit Relationship list matches Add | TC015, TC016, TC017, TC018, TC020 | Covered by inference. Edit design is missing (Q-01, Blocker). |

### Design frames

| Frame | Node | Test case IDs | Status |
| --- | --- | --- | --- |
| AD: Add Interested party Success Validation | 3066:52580 | TC010, TC011, TC012, TC013, TC023 | Covered. Success banner and list. |
| 1.1_Add Interested Parties : Primary Advisor View popup | 3066:42814 | TC001, TC008, TC009 | Covered. Role and Relationship placeholders and labels. |
| 1.2_Add Interested Parties : Primary Advisor View_error messages | 3066:42815 | TC009, TC021 | Covered. Field validation and no inline Relationship message. Systemic error not in frame (N-6). |
| 1.3_Add Interested Parties : Primary Advisor View_adding information | 3066:42816 | TC001, TC002, TC008, TC022 | Covered. Role options (two). |
| 1.11_Add Interested Parties : Primary Advisor View 2nd Address Error | 14928:191446 | TC003, TC013 | Covered for role and Relationship. Address message out of scope (Q-25). |
| Designated / Relationship Roles (dropdown instance) | 5127:89486 | TC006, TC007 | Covered. Conflict checks (N-1, N-2, N-3). |
| Designated / Relationship Roles (24-option frame) | 11005:155620 | TC002, TC003, TC005 | Covered. Conflict checks (C-3, C-4, C-6). |
| 1.1_Add Interested Parties : View access levels | 5298:34109 | TC008 | Covered for label variant (N-8). Access-level content out of scope. |
| 1.1_Add Interested Parties : Preferred delivery method_additional information_scroll end | 9830:54055 | TC008 | Covered for label variant (N-8). Delivery content out of scope. |
| Edit Interested Party | not in section | TC015 to TC018, TC020 | Missing design (Q-01). Edit cases use AC, Purpose, and assumptions. |

### Uncovered items

- **Uncovered ACs:** 0 of 5.
- **Uncovered frames:** 0 of 9 frames in the section are without a test case.
- **Missing design:** 1 (Edit Interested Party).
- **Out-of-scope design elements (not tested):** title, name, date of birth, identity-verification fields, phone, email, preferred delivery method and its help text, address fields and the 1.11 address message, access level, authorization checkbox, footer links, and the electronic-delivery help dialog. Covered by Q-25.

## 4. Assumptions

Each assumption is linked to its question ID. Where the design and AC conflict, the AC is the expected result unless noted.

- **A-1 (Q-02, Q-03):** the AC lists (10 Personal, 12 Professional) are the expected option sets. Frame 11005 and the 5127 lists are conflicts, not requirements.
- **A-2 (Q-04):** frame 11005 is superseded and is not used as expected values.
- **A-3 (Q-01):** the Edit form uses the same Relationship lists as Add for the same role. The Edit entry point is an assumption; no Edit design is in the section.
- **A-4 (Q-05, Q-06, Q-07):** "Partner" and "Other" are offered. "Officer" and "Owner" are separate options.
- **A-5 (Q-08, Q-09):** AC labels are used. Design-only values (N-1, N-2, N-3) are not offered.
- **A-6 (Q-10, Q-11):** "Coworker" and "Client" are Professional Contact values, and "Friend" is a Personal Contact value.
- **A-7 (Q-12):** the Role options are "Personal Contact" and "Professional Contact" only.
- **A-8 (Q-13):** Relationship is optional, so a save succeeds without it.
- **A-9 (Q-14):** the systemic-error text is the platform standard. Tests check that it is shown, not its exact text. On Add, no record is created on error.
- **A-10 (Q-15):** the save control "UPDATE" in the AC is "SAVE & EXIT" in the design.
- **A-11 (Q-16, Q-17):** the field labels are "Relationship to Interested Party *" and "Role of Interested Party *" (frames 1.x).
- **A-12 (Q-18):** FSC outcomes are checked in an FSC test environment. Access to it is not confirmed.
- **A-13 (Q-19, Q-20):** "Relationship: <value>" is shown in the record details. Edit shows no success banner.
- **A-14 (Q-22, Q-23, Q-27):** a role change resets Relationship to the placeholder. A stored value not in the list is shown unchanged and is not selectable. Relationship is disabled until a role is chosen.
- **A-15 (Q-24):** the accessibility baseline is WCAG 2.1 AA with keyboard operation (TC022).
- **A-16 (Q-25):** other Add fields are out of scope. Save tests use synthetic values only, and no identity-verification value is written into a test.
- **A-17 (Q-21):** the nine frames are the full design scope.
- **A-18 (Q-28):** ADXP-2227 is the key in column H. The epic key is UNKNOWN in column I.
- **A-19 (no question):** suite number TS1 is used in IDs. Desktop is the only platform.
- **A-20 (no question):** the Add entry point is the "Add" control on the Interested Party tab. Its label is shown in the design, but its placement is not specified.
- **Roles and permissions (no question):** only "authenticated and authorized" and "has selected a DAF" are given. Role-based variants (for example Read Only users) were not written because the story does not define them. Add a question if they are needed.
