# Decisions

Decisions that shaped this project, one file each, in the order they were made.
A record says what was decided, what was considered and why, so the question
does not return without new facts. The format is the minimal MADR
([adr.github.io/madr](https://adr.github.io/madr/)): copy `0000-template.md`,
number it and fill it in.

A record is not edited once it is accepted. A later decision that replaces it
says so, and the old one is marked superseded with a link forward.

| Record | Status | Decision |
| ------ | ------ | -------- |
| [0001](0001-syntax-colours-from-existing-roles.md) | accepted | Syntax colours map onto existing m3l-design roles until it ships a syntax role group |
| [0002](0002-generator-terrazzo.md) | accepted | Generate the themes with Terrazzo |
| [0003](0003-publish-both-registries.md) | accepted | Publish the VS Code theme to the Marketplace and Open VSX from one release |
| [0004](0004-ansi-palette-from-existing-scales.md) | accepted | The terminal ANSI palette maps onto existing m3l-design scales, with cyan computed from blue and green |
| [0005](0005-workbench-colours-from-semantic-roles.md) | proposed | Every VS Code workbench colour key maps onto an m3l-design semantic token, with alphas for translucent keys |
| [0006](0006-icon-themes-from-the-glyph-font.md) | accepted | The file and product icon themes take their glyphs from the m3l-design icon font, one colour per theme |
| [0007](0007-highlights-capped-for-syntax-colours.md) | accepted | Highlight alphas are capped per theme so every syntax colour reaches 4.5:1 on them |
