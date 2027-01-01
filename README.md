# Renal Defense

> **Version 2.6** redraws the interface in the mascots’ style (ink outlines, glossy buttons, a colour tile for each defender) and reworks the layout for phones, tablets and desktop. On upright phones and tablets, tower actions and facts sit under the board instead of covering it.
>
> **Version 2.5.1** renames the tower "Sell" button to "Clear", and adds a copyright notice and a licence file (all rights reserved).
>
> **Version 2.5** fixes play on phones: the game screen no longer scrolls or zooms, the status bars are slimmer, and Restart, Home, Field guide and settings move into a ☰ menu.
>
> **Version 2.4** rewrites the About and Kidney text, redesigns the tower and threat cards, and shows the full Privacy Policy v1.1 on the game’s Privacy page.
>
> **Version 2.3** adds a home menu with the animated defenders, an About section (game director, towers, threats and kidney health cards), a privacy policy, an end-of-run report showing which threats got through, personal bests per difficulty, and a preview of the next wave. The game was renamed from Renal Tower Defense to Renal Defense.
>
> **Version 2.0.** Towers are animated kidney-bean mascots that each take a 2×2 block, the kidney base reacts to its health, Hydration fires as a mortar, towers can be dragged onto the board or tapped into place, mascots share kidney facts when tapped, and a Restart button replays a stage. Version 2.1 adds a guided first game, a field guide, clearer building spots, star ratings with bonuses for kidney function and saved energy, auto-start by default with a countdown, and a balance pass. Earlier versions are tagged v1.0.0 and v1.1.0.

A browser tower defense game about protecting kidney health. Threats travel through the bloodstream toward the kidney; you place healthy-habit towers along the vessel to stop them.

## Play

Open `index.html` in any modern browser, with `game.js` in the same folder. No build step or dependencies.

The game code is in `game.js`, and `vercel.json` sets the security headers for the live site. Inline scripts are blocked there, so keep all JavaScript in `game.js`.

Works on phones, tablets and desktop browsers. On phones and tablets the weapons and wave controls sit in a tray pinned to the bottom of the screen, and towers are placed with two taps (preview, then confirm).

## How it works

- **Difficulty:** Easy, Medium or Hard, chosen on the title screen. Enemy health compounds each wave by 7%, 12% or 13%, with 160, 120 or 100 starting energy.

- **5 stages × 5 waves = 25 waves.** Each stage generates a new vessel map with more turns: 2, 4, 6, 8, then 10. Towers are refunded in full when the map changes.
- **Health:** kidney function shown as eGFR, using the KDIGO stage bands (G1 ≥90 to G5 <15). The game ends if eGFR falls below 15.
- **Towers:** Healthy diet (fast, single target), Hydration (long-range artillery with splash), BP control (slows).
- **Premium towers:** Exercise (rapid fire, stage 2), Quit smoking (clears smoke, 4× damage to Smoking, stage 3), Health screening (reveals enemies in smoke and makes them take +25% damage, stage 3), Prescribed Medication (long-range sniper that ignores armour, stage 4).
- **Sound:** synthesised in the browser with Web Audio (background music and effects), with separate music and effects toggles.
- **Enemies and score points:**

| Enemy | Role | Points |
|---|---|---|
| Salt | Swarm | 1 |
| Sugar | Sturdier swarm | 1 |
| Dehydration | Very fast, fragile; Hydration deals triple damage (from stage 2) | 1 |
| Painkiller | Fast | 2 |
| Smoking | Smoke cloud slows nearby towers and hides enemies inside it (from stage 3) | 2 |
| Obesity | Mini-boss; splits into salt and sugar when stopped (from stage 4) | 3 |
| Hypertension | Boss | 3 |
| Diabetes | Boss | 3 |

- **Controls:** keys 1–7 pick a tower, Space starts a wave, Esc cancels. Speed ×1 to ×5, pause, and an auto-start option for the next wave.

## Note

The eGFR figure is a game score, not a medical reading. Health facts in the game are educational summaries and do not replace advice from a doctor.

## Licence

© 2026 Dialysis and Beyond. All rights reserved. The source is public to read, but it is not open source.

You may play and share the game, show it live in a free class or clinic, and share credited screenshots and short clips. Please ask before copying, changing, hosting or selling any part of it. See [LICENSE](LICENSE) for the full terms.
