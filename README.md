# Null Standard Block Markup Generator

Generate valid WordPress core block markup from a form, using your active theme's `theme.json` presets.

Pick a block, choose its options, and copy the result:

```html
<!-- wp:group {"style":{"spacing":{"blockGap":"0.25em"}},"layout":{"type":"flex","flexWrap":"nowrap"}} -->
<div class="wp-block-group"></div>
<!-- /wp:group -->
```

![Block Markup Generator: the Group block with a flex layout](docs/screenshot.png)

---

## Why

Block themes are built from block markup: templates, template parts and patterns. Writing that markup by hand is slow and error-prone:

- You have to remember which settings each block supports, and which keys each layout type takes.
- Preset values have to match the slugs in your `theme.json` exactly.
- The HTML inside the comment has to match what the block's `save()` function would output. If it doesn't, the editor shows *"This block contains unexpected or invalid content."*

The usual workaround is to build the block in the editor and copy it from the Code editor. That works, but it means clicking through the UI for every snippet. I wanted a form that only shows the options a block really has and outputs markup I can paste straight into a pattern file, so I built one.

## Features

- **Core blocks only.** All `core/*` blocks, grouped by category and searchable.
- **The form is built from the block itself.** Each block's own `supports` and `attributes` decide which sections appear, so you never see options a block doesn't support.
- **Layout aware.** Choose a layout type (`flow`, `constrained`, `flex`, `grid`) and only that type's keys appear. Group's Row, Stack and Grid layouts are picked up from its block variations.
- **Your theme.json presets.** Colors, gradients, font sizes, font families, spacing sizes and shadows appear as dropdowns, each with a *Custom value* option.
- **Site-specific values.** Image sizes, taxonomies, template parts, template part areas and registered pattern slugs, including your theme's `/patterns` files.
- **Known values where block.json has none.** Many core attributes are typed as a plain string with no `enum`, for example Navigation `overlayMenu`. For about 60 of these, the plugin offers the values the editor UI uses.
- **Block styles.** Styles registered with `register_block_style()` and section styles from `styles/*.json` are listed, and applied as `is-style-*`.
- **Custom JSON.** Paste any attributes the form doesn't cover. They're merged in last.
- **Three outputs:** opening comment, full block markup, and attributes JSON, each with a copy button.

## Why the output is valid

The markup isn't assembled by string templates. The plugin uses WordPress's own block API in the browser:

```js
wp.blocks.serialize( wp.blocks.createBlock( name, attributes ) );
```

These are the same functions the editor calls when it saves a post. So:

- Classes, inline styles and HTML structure match each block's `save()` output exactly.
- Attributes equal to their default are left out, as the editor does.
- Attributes the block doesn't support are removed, and the form lists which ones.
- Preset references stay as `var:preset|spacing|50` in the comment and become `var(--wp--preset--spacing--50)` in the HTML.

The block registry on the page gets the same server-side block definitions as the editor (`get_block_editor_server_block_settings()`). Attributes and block styles registered by PHP filters are therefore included.

## Requirements

- WordPress 6.6 or later
- PHP 7.4 or later
- A user with the `edit_theme_options` capability

## Installation

1. Download the latest release zip, or clone this repo into `wp-content/plugins/`.
2. Activate **Null Standard Block Markup Generator**.
3. Go to **Tools → Block Markup**.

## Usage

1. **Pick a block.** Filter by name (`group`, `post`, `query`) and select it.
2. **Fill in only what you need.** Empty fields are left out of the output.
   - *Layout:* choose a type, then its keys, for example `flex` → `flexWrap: nowrap`.
   - *Spacing:* padding, margin and blockGap, each on one row, using your spacing presets or custom values.
   - *Color, Typography, Border:* presets from your `theme.json`.
3. **Add anything else** in *Custom attributes (JSON)*, for example:
   ```json
   { "style": { "layout": { "selfStretch": "fill" } } }
   ```
4. **Copy** the opening comment, the full markup, or the attributes JSON.

Container blocks such as Group, Columns and Buttons are output empty. Paste your inner blocks between the opening and closing tags.

### Example: a hero section

Group → `tagName: section`, `align: full`, Background `contrast`, Text `base`, Padding top/bottom `50`, Layout `constrained`:

```html
<!-- wp:group {"tagName":"section","backgroundColor":"contrast","textColor":"base","align":"full","style":{"spacing":{"padding":{"top":"var:preset|spacing|50","bottom":"var:preset|spacing|50"}}},"layout":{"type":"constrained"}} -->
<section class="wp-block-group alignfull has-base-color has-contrast-background-color has-text-color has-background" style="padding-top:var(--wp--preset--spacing--50);padding-bottom:var(--wp--preset--spacing--50)"></section>
<!-- /wp:group -->
```

## Limitations

- **Uses an unstable WordPress API.** The page calls `wp.blocks.unstable__bootstrapServerSideBlockDefinitions()`, as the editor itself does. A future WordPress release could rename or change it.
- **Known values are maintained by hand.** The list of values for string attributes without an `enum` lives in `assets/app.js` (`KNOWN`). If a core block adds or changes options, the list needs updating. PRs welcome.
- **Core blocks only, by design.** Third-party blocks are not listed.
- **Reload after editing theme.json.** Presets are read when the page loads. If changes still don't show, clear the theme.json cache (`WP_DEVELOPMENT_MODE` set to `theme`, or `wp_clean_theme_json_cache()`).
- **No inner blocks.** Each block is generated on its own. Nest them by pasting.

## Project structure

```
null-standard-block-markup/
├── null-standard-block-markup.php   # Admin page, asset loading, theme.json + site data
├── assets/
│   ├── app.js                       # Form builder, known values, serializer
│   └── app.css                      # Admin page layout
├── readme.txt                       # WordPress.org-style readme + changelog
└── README.md
```

## Contributing

Issues and PRs are welcome, especially for:

- Missing entries in the `KNOWN` values list
- Supports that have no form controls yet
- Testing against new WordPress releases

## License

GPL-2.0-or-later. See [LICENSE](LICENSE).

## Author

Built by [Billy Aguana](https://github.com/billyaguana) · [Null Standard](https://nullstandard.com)
