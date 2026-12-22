## Factory Benchmark — `<taskId>` · Bundle `<bundleId>`

**Task**: <1-sentence goal from qompetitor or frozen regression suite>

| Signal | Result |
| --- | --- |
| **Hard Gates** | `typecheck` PASS/FAIL · `lint` PASS/FAIL · `tests` PASS/FAIL · `deviceQa` PASS/FAIL · `guidelines` PASS/FAIL |
| **Efficiency** | `<used> / <max>` model reqs · `<n>` repairs · `<n>` handovers · `<mm>m <ss>s` |
| **Score** | **<score> / 100** (Rank `#<rank>` of `<N>` branches) |
| **All Branches** | `#<pr1>` (`baseline-main`: <s1>) · `#<pr2>` (`<bundle>`: **<s2>**) |
| **Human UAC** | `uac:pending` |

### Visual Diff (App Screenshots)
| Baseline (`main`) | Candidate | Key Flow State |
| :---: | :---: | :---: |
| ![Baseline](https://example.invalid/baseline.png) | ![Candidate](https://example.invalid/candidate.png) | ![Key Flow](https://example.invalid/flow.png) |

### Fast Human UAC & Manual Score Override
- [ ] **Feature / fix works as intended** (matches visual & behavioral goal)
- [ ] **UX & copy feel native to the target app** (clean layout, localization-safe, no regressions)
- [ ] **Code & tests are clean and merge-worthy** (respects project architecture boundaries, no test slop)

**Quick feedback command (comment on PR or paste in merge commit):**
- Approve as-is: `/bench uac:pass`
- Override score: `/bench score:92 uac:pass note:"cleaner state transition"`
- Partial / tweak: `/bench score:65 uac:partial tags:ux-spacing,i18n`
- Reject: `/bench score:20 uac:fail tags:wrong-state-model`
