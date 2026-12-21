# Bite

*A game by Evan Ward • Artwork by Daniel Humble*

*A 3–10 player Victorian vampire secret-role card drafting game for phones.*

Built with **React Native (Expo SDK 58)** + an authoritative **Node.js WebSocket server**. Implements the full **27-card / 105-card** Bite deck and official rulebook (automated setup, cheating section omitted):

- **3 Phases Every Round:**
  1. **Selection Phase:** Draw 3, keep 1, pass 2 **Left**. Keep 1 of those 2, discard the last face-down.
  2. **Play Phase:** Play your 2 chosen cards simultaneously on **2 different living players** (max 1 card per player, including yourself).
  3. **Reveal Phase:** Resolve `Instant`, `Keep Up`, and `Keep Down` cards in exact order (`1st → 2nd → Wounds/Bites/Heals → Stakes`).
- **Exact Death Thresholds:** Humans die on **3rd wound**, Hunters die on **4th wound**, Vampires die when **Staked at 3+ wounds** (same-turn 3rd wound + Stake is lethal; blockable only by `Mist Form`), and a **Turned Hunter** becomes a **solo team** needing **4 wounds + Stake** to kill.
- **Automated Setup & Vampire Check:** Original Vampires automatically identify each other on setup; after any death, the server runs an automatic **Vampire Check**!

---

## Exact 105-Card Deck (27 Unique Cards)

| Card | Qty | Timing | Rule |
| --- | :---: | --- | --- |
| **Bait** | 2 | Keep Down | After selection, force all Vampires to play any Bites on you. |
| **Bible** | 3 | Keep Down | Discard to prevent a Wound or Bite on you. |
| **Bite** | 7 | Instant (3rd) | Take 1 Bite token (vulnerable to Turned). |
| **Cross** | 3 | Keep Down | Discard to prevent a Bite on you. |
| **Crossbow** | 3 | Instant (3rd, after Wounds) | Receiver MUST choose a player to Stake (may pick self). |
| **Cure** | 2 | Instant (2nd) | Turned revert; Original Vampires flip role face-up & become mortal. |
| **Curse** | 2 | Keep Up (1st) | Healing cards have no effect until Vervain removes it. |
| **Daylight** | 2 | Keep Down | Before draw: blocks all Bite, Turned & Mist Form this round. |
| **Dodge** | 5 | Instant (3rd) | Prevents 1 Wound played on receiver this round. |
| **Feed** | 2 | Keep Down | Anytime: give 1 of your wound tokens to another player (cannot kill). |
| **Garlic** | 5 | Instant (3rd) | Prevents 1 Bite played on receiver this round. |
| **Hallowed Ground** | 2 | Instant (1st) | Everyone discards 1 face-down card (not Turned). |
| **Heal** | 5 | Instant (3rd) | Remove/prevent 1 Wound or Bite token (blocked if Cursed). |
| **Holy Water** | 1 | Instant (1st) | If Vampire, reveal Role card (or Turned card). |
| **Mind Control** | 3 | Keep Up | Must play a Wound or Bite every round if able. |
| **Mist Form** | 3 | Keep Down | Discard to prevent a Stake (not Wound) on you. |
| **Mob** | 2 | Keep Down | After selection, all players discard down to 1 card in hand. |
| **Padding** | 3 | Keep Down | Discard to prevent a Wound played on you. |
| **Peace** | 2 | Instant (3rd) | ALL non-Cursed players remove/prevent 1 Wound or Bite. |
| **Revolver** | 5 | Instant (3rd) | Receiver MUST choose a player to Wound (may pick self). |
| **Stake** | 5 | Instant (3rd, after Wounds) | +1 Wound; kills a Vampire who already had 3+ wounds. |
| **Suspicion** | 15 | Keep Up (1st) | At 3+, discard all & flip 1 face-down card (or role) face-up. |
| **Terror** | 2 | Instant (1st) | Cannot use any defensive cards this round. |
| **Torch** | 3 | Instant (1st) | Target immediately discards 1 face-down card (not Turned). |
| **Turned** | 8 | Keep Down (1st) | If target started round with a Bite token, secretly turns Vampire. |
| **Vervain** | 3 | Keep Down | Remove own Curse OR block all Bites & discard all Mind Controls. |
| **Wound** | 7 | Instant (3rd, before Stakes) | Target takes 1 Wound token. |

---

## Secret Role Table (3–10 Players)

| Players | Vampires | Hunters | Humans |
| :---: | :---: | :---: | :---: |
| 3 | 1 | 1 | 1 |
| 4 | 1 | 1 | 2 |
| 5 | 2 | 1 | 2 |
| 6 | 2 | 1 | 3 |
| 7 | 2 | 1 | 4 |
| 8 | 2 | 1 | 5 |
| 9 | 2 | 1 | 6 |
| 10 | 2 | 2 | 6 |

---

## Running Bite Locally

```powershell
# Terminal 1 — Multiplayer server
cd C:\Users\evwar\.gemini\antigravity\scratch\crimson-court\server
node index.js

# Terminal 2 — Expo SDK 58 dev server
cd C:\Users\evwar\.gemini\antigravity\scratch\crimson-court\mobile
npx.cmd expo start --lan
```
