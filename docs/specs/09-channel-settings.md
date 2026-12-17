# Feature-09: Channel Calculation Settings (part 2)

Status: Implemented. Verification results and the physical-device touch/user visual-review waiver are recorded in [Plan 11](../plans/11-channel-calculation-implementation.md#6-complete-verification-and-documentation-handoff).

## Purpose and references

Configure the channel calculator without changing natal facts or Personality Core.

- [Base rules](09-channel-calculation.md), [boundary rules](09-channel-boundaries.md), [reception rules](09-channel-receptions.md): scoring semantics.
- [House system selection](04-house-system-selection.md): chart mode and system ownership.
- [Presentation](09-channel-presentation.md): settings location and result interaction.

## Use Case & Testing

### UC-02: Select, restore and copy a calculation profile

Given a successful chart, open the settings above the channel charts. Edit the draft, restore the school preset or copy the current saved settings. Select `Сохранить` to apply the draft and inspect the updated result, or close with × to discard the draft. Disabled inputs retain values except BR-09 resets; help remains accessible. A failed clipboard operation must not report success or change scores.

**Alternative and exception flows:**
- The user disables reception scoring or a boundary dimension: its dependent inputs become disabled; help remains accessible. Other rules remain independently operable.
- The user disables a same-sign-channel transition or exchange: its dependent conjunction option is cleared and disabled according to BR-09; an attempt to activate it while disabled changes nothing.
- The user changes multiple options in any valid order and saves once. With the same saved profile and chart, the resulting scores and details are identical.
- The user opens help with a disabled option, dismisses it with Escape or outside interaction, or opens another help icon; follow FR-07.
- Invalid draft values or clipboard failure follow FR-04 and AS-07.

- AS-04: A fresh school preset contains the complete values in BR-07; draft edits do not change scores. Saving a valid changed draft closes the panel and invokes scoring once.
- AS-05: Close with × after edits: discard them, preserve scores and make zero scoring calls. Reopen with the saved profile. Saving an unchanged draft closes without scoring. An invalid draft cannot be saved.
- AS-06: Restore the school preset in a solar whole-sign chart and save; house system remains unchanged and warning remains visible.
- AS-07: Copy the saved profile with disabled groups; clipboard contains its saved settings and current house system, with no birth data or results; scoring call count stays zero.

## Requirements

### Business Rules

**BR-07: School preset.** The single built-in preset initializes the target channel profile and is the source of all reset values. The following entries are configurable unless explicitly identified as fixed. IDs are implemented domain profile fields; exact Russian labels are implemented UI text.

Base group:
- `crossSignConjunctions` / `Учитывать пограничные соединения`: on.
- `conjunctionOrb` / `Орбис пограничных соединений`: ±3°.
- `step9` / `Учитывать дома планет в знаках канала (шаг 9)`: off.
- `step10` / `Учитывать знаки планет в домах канала (шаг 10)`: off.

Boundary group:
- `boundaries.houses` / `Учитывать пограничности домов`: on.
- `boundaries.houseOrb` / `Орбис от куспида`: ±3°.
- `boundaries.step7` / `Учитывать планеты в домах каналов (шаг 7)`: off.
- `boundaries.sameHouseChannel` / `Учитывать переход между домами одного канала`: off.
- `boundaries.signs` / `Учитывать пограничности знаков`: off.
- `boundaries.signOrb` / `Орбис пограничности знаков`: ±1°.
- `boundaries.step8` / `Учитывать планеты в знаках каналов (шаг 8)`: off.
- `boundaries.sameSignChannel` / `Учитывать переход между знаками одного канала`: off.
- `boundaries.sameSignConjunctions` / `Учитывать соединения при переходе между знаками одного канала`: off.

Reception group:
- `receptions.enabled` / `Учитывать рецепции`: on.
- `receptions.signAwards` / `Учитывать новые положения в знаках (шаги 1, 3)`: on.
- `receptions.step8` / `Учитывать планеты в знаках каналов (шаг 8)`: on.
- `receptions.sameSignChannel` / `Учитывать обмен знаками одного канала`: on.
- `receptions.houseAwards` / `Учитывать новые положения в домах (шаги 2, 4)`: off.
- `receptions.step7` / `Учитывать планеты в домах каналов (шаг 7)`: off.
- `receptions.sameHouseChannel` / `Учитывать обмен домами одного канала`: off.
- `receptions.conjunctions` / `Учитывать новые соединения (шаги 5, 6)`: off.
- `receptions.sameSignConjunctions` / `Учитывать соединения при обмене знаками одного канала`: off.
- `receptions.boundaryPairs` / `Учитывать рецепции, образованные пограничностью знаков`: off.
- `receptions.postSignBoundaries` / `Учитывать дополнительные знаки после рецепции`: off.
- `receptions.postHouseBoundaries` / `Учитывать дополнительные дома после рецепции`: off.

**BR-08:** A disabled parent suppresses its dependent awards; its saved subordinate values remain available for later activation except BR-09. The calculator ignores inactive orbs and gates directly. Boundary sign/house gates govern their respective placements and associated awards. The reception main switch gates both reception phases. Steps 9–10 gates govern all awards of their respective steps. No effective-profile normalization is required.

**BR-09:** Turning off either same-sign-channel option also clears and disables its dependent same-sign conjunction option; enabling it again does not restore the cleared value. Same-sign conjunction options require the corresponding sign-transition option. Reception same-sign conjunctions additionally require the general reception conjunction gate. Boundary-derived reception eligibility follows BR-24 in [reception scoring](09-channel-receptions.md). Post-exchange boundary effects require reception scoring, the relevant boundary dimension and the corresponding reception post-boundary option. Post-exchange step eligibility follows BR-26 in [reception scoring](09-channel-receptions.md).

**BR-10:** Settings apply only to channel scoring. Natal information and Core retain their fixed detection and conjunction definitions in [chart observations](09-chart-observations.md). The channel profile does not select or change house systems. School methodology uses Placidus; a Whole Sign from Sun sign chart remains calculable with its actual cusps and houses.

**BR-11:** All three editable orbs accept finite values from 0° through 15° inclusive with at most one decimal place of precision (e.g. 1.5° is valid, 1.55° is invalid). Increment/decrement controls change the value by 1° within the allowed range. Apply the inclusive symmetric threshold (BR-04); sign membership includes every qualifying sign per BR-12. There is no separate last-degree mode.

### Functional Requirements

- FR-03: Display one initially collapsed `Настройки расчёта` panel above both charts on Channels whenever a successful chart exists, only while the session retains a successful response. Hide it when no successful chart exists and after clear. Group controls in the order base, boundary, reception. Separate related rule blocks with a small vertical gap and indent dependent controls beneath their parent rules. Display numeric orbs using ± notation.
- FR-04: On opening, edit a temporary copy of the saved profile. `Восстановить школьные настройки` restores the immutable school preset in the draft only; no selectable classic preset is introduced. Close with × to discard the draft without scoring. `Сохранить` commits a valid draft and closes the panel; if changed, invoke scoring once on Channels, otherwise do not score. Keep the panel open and the saved profile/results unchanged if validation fails. Display the exact note *Изменения настроек вызывают пересчет каналов.* beside `Сохранить`. No draft change invokes scoring.
- FR-05: Copy the complete current saved settings in readable Russian grouped text via `Скопировать настройки`, including inactive values, on/off states, symmetric orbs, fixed full-sign conjunction rule, house system and applicable warning. Exclude birth data and scores. Copy and help do not invoke scoring.
- FR-06: For Whole Sign from Sun sign, show in the upper settings area: `Школьная методика расчёта каналов предусматривает использование системы домов Плацидуса. Текущий расчёт выполнен в равнодомной системе от Солнца.` Keep results available, including cosmogram mode. Restoring settings preserves the chart's system.
- FR-07: Help icons specified in Help content remain available for their disabled inputs; hover opens on desktop, tap toggles on touch, focus and Enter/Space open by keyboard. Escape/outside interaction closes. Only one popover opens at a time; help icons remain pointer-reachable when another popover is open; activation never toggles the setting; text wraps on narrow screens.
- FR-08: Shared URLs encode birth data and existing chart options only. Initialize the saved channel profile from BR-07 on a fresh page/session and on shared-URL restoration. Preserve the saved profile on clear, successful new or repeated chart calculation and failed calculation. Store the profile only in application memory, never localStorage or sessionStorage. Form edits alone do not replace results. Starting a calculation clears the response and all derived chart/channel results; terminal failure keeps them cleared and uses the existing [calculation error-handling contract](08-calculation-error-handling.md). Explicit clear also removes them. Publish a new chart only after successful calculation. Channel settings do not change terminal diagnostics, error messages or navigation availability. Derived views and shared links refer to the current successful response.

### Help content

Only the following 15 controls have help icons. Display these exact Russian texts; use the field IDs in BR-07 to attach help. Other controls have no explanatory help. FR-07 governs help interaction.

Base group:
- `step9`: `Начислять баллы за дома планет в знаках канала.`
- `step10`: `Начислять баллы за знаки планет в домах канала.`

Boundary group:
- `boundaries.sameHouseChannel`: `Начислять баллы за переход между домами одного канала: 4 → 5 (шаги 2, 4, 7, 9, 10).`
- `boundaries.sameSignChannel`: `Начислять баллы при переходе между знаками одного канала: Луна в Раке → Луна во Льве (шаги 1, 3, 8, 9, 10). Настройка также влияет на формирование пограничных рецепций.`
- `boundaries.sameSignConjunctions`: `Начислять баллы за новые соединения при переходе между знаками одного канала (шаги 5–6). Например: Луна в Раке → Луна во Льве ☌ Солнце.`

Reception group:
- `receptions.sameHouseChannel`: `Начислять баллы за обмен домами одного канала: один дом (7 → 7) или два дома (4 ↔ 5), шаги 2, 4, 7.`
- `receptions.sameSignChannel`: `Начислять баллы при обмене знаками одного канала: Марс в Овне ↔ Плутон в Скорпионе → Марс в Скорпионе, Плутон в Овне (шаги 1, 3, 8).`
- `receptions.sameSignConjunctions`: `Начислять баллы за новые соединения при обмене знаками одного канала (шаги 5–6). До: Плутон в Овне ☌ Юпитер ↔ Марс в Скорпионе ☌ Венера. После: Плутон в Скорпионе ☌ Венера ↔ Марс в Овне ☌ Юпитер.`
- `receptions.boundaryPairs`: `Учитывать каждую разрешённую конфигурацию рецепции отдельно.`
- `receptions.postSignBoundaries`: `Применять правила пограничности знаков к положениям планет после обмена. Шаг 8 должен быть включён в обеих группах настроек.`
- `receptions.postHouseBoundaries`: `Применять правила пограничности домов к положениям планет после обмена. Шаг 7 должен быть включён в обеих группах настроек.`

## Key Entities

Saved profile, temporary draft, immutable school preset, rules version. See [result contract](../models/CHANNEL-SELECTED-RESULT.md) for calculation identity.
