---
title: Theming
---

# Theming

:::info Coming soon

This page will document how to restyle the player.

:::

## Caption variables are per player

Caption styles are CSS custom properties. When a viewer changes caption settings in a
player's menu, the player writes the new values as inline custom properties on **its own root
element** (`.infyn8`), never on `:root`. Two players on the same page therefore keep separate
caption styles.

| Variable | Caption setting |
| --- | --- |
| `--infyn8-caption-font-family` | Font family |
| `--infyn8-caption-size` | Font size |
| `--infyn8-caption-padding` | Padding |
| `--infyn8-caption-color` | Text color |
| `--infyn8-caption-bg` | Background color |
| `--infyn8-caption-bg-opacity` | Background opacity |
| `--infyn8-caption-opacity` | Text opacity |

The stylesheet declares defaults for these on `:root`. To change the defaults for every
player, override them on `:root`; to change one player, set them on that player's root
(for example through `classes.root`). A value the viewer picks in the menu always wins,
because it is set inline on the player root.
