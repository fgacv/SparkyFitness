# Caffeine

How much caffeine is still in your body, and when it drops low enough for sleep.

![The Caffeine card with the curve for the day](/screenshots/diary/cards/caffeine.png)

The card is titled **Active Caffeine**. A day with no caffeine says **No caffeine logged for this day** and keeps its place in the layout.

## Intake on this day

The top of the card shows the day's total milligrams, the number of intakes, and a bar against your daily caffeine goal when you set one. Past the goal it says by how much you are over.

## The three tiles

| Tile | What it shows |
| --- | --- |
| Active Now | The milligrams in your body now, with the half-life used, such as `5h half-life` |
| At Bedtime (22:30) | The milligrams left at your target bedtime, with a badge: **Minimal**, **Low**, **Moderate** or **High sleep impact** |
| Last Coffee By | The latest time another dose still fits under your threshold, or **Too late for another**, **Already over for tonight** or **Any time**. Under it: `For a 100mg dose`, or `Already past 100mg at bedtime` |

## The curve

Each dose adds to the curve, and the curve falls as your body clears the caffeine. A dashed line marks your threshold, a second one marks bedtime, and a marker shows the cutoff.

An **Estimated times** badge appears when a drink had no time and the card worked one out.

## Drinks counted

Open **Caffeine on this day** under the curve to see each dose with its time, its milligrams and where it came from: **Food diary**, **Supplement** or **Apple Health**. Remove a drink on its meal card and the curve updates. The chips below list doses from earlier days that still count.

### Caffeine synced from Apple Health

Some apps write caffeine to Apple Health on its own, with no food attached. Those doses count here, in the day's caffeine total and in Reports, but they are not listed as food in the Diary. Delete one from the list on this card. It comes back on the next sync if it is still in Apple Health.

An imported food that has caffeine and other nutrients stays in the Diary.

## Settings

The half-life, the target bedtime and the threshold are in [Preferences](/features/settings/preferences).

This is an estimate from the numbers you log. It does not measure your body.

## Try it first

1. Log a coffee as a food, and set its **Time**.
2. Open the Diary and find the **Active Caffeine** card.
3. Hover the curve to read the level at a given hour.

You see **Active Now** and **At Bedtime** change as you log or remove a drink.

If it does not work, check the time on the entry: a drink with no time gets an assumed one, marked by the **Estimated times** badge, so the curve can sit in the wrong place.


Next step: [Water Intake](/features/diary/water-intake) to carry on from here.
