=== Null Standard Block Markup Generator ===
Requires at least: 6.6
Requires PHP: 7.4
Stable tag: 1.2.0
License: GPL-2.0-or-later

Generates valid core block markup from a form, using your active theme's theme.json presets.

== Usage ==

1. Upload the folder to wp-content/plugins and activate it.
2. Go to Tools → Block Markup.
3. Pick a core block (filter by name, e.g. "group").
4. Fill in only what you need. Every section is built from that block's own
   supports and attributes, so you only see options the block really has.
   - Layout: the type list comes from the block (Group = flow, constrained,
     flex, grid), and the keys change with the type you choose.
   - Color, font size, font family, spacing, border color, shadow: dropdowns
     filled from theme.json, plus "Custom value…".
   - Custom attributes (JSON): anything the form does not cover. It is merged in last.
5. Copy the opening comment, the full markup, or the attributes JSON.

== Why the output is valid ==

The markup is not assembled by hand. The plugin calls WordPress's own
wp.blocks.createBlock() and wp.blocks.serialize(), the same functions the
editor uses when it saves. Classes, inline styles and attribute order
always match the block's save function, so you won't get "unexpected or
invalid content" errors. Attributes that are equal to their default are
left out, as the editor does. Keys the block does not support are removed
and listed under the output.

== Notes ==

* Only core/* blocks are listed.
* Presets come from the merged theme.json (core + theme + Site Editor
  changes). Reload the page after editing theme.json. If the changes still
  don't show, the theme.json cache is the cause.
* Block styles (register_block_style and theme styles/*.json section
  styles) appear under "Style & class".
* Container blocks are output empty; paste your inner blocks between the
  opening and closing comments.

== Changelog ==

= 1.2.0 =
* Compact layout: fields flow side by side in each section.
* Grouped rows: Padding, Margin, blockGap, Border, Sticky, Background image.
* Layout keys (orientation, flexWrap, …) on one row under the type.
* Wider form column; output stays sticky on the right.

= 1.1.0 =
* Dropdowns for ~60 core attributes that block.json types as plain strings
  (e.g. Navigation overlayMenu: mobile / always / never).
* Site-specific lists: image sizes, taxonomies, template parts, template
  part areas and registered pattern slugs.
* Date formats offer suggestions but still accept any format.

= 1.0.1 =
* Fix: options not showing after selecting a block.
* Group: added "blockGap (both axes)" for a single gap value.
