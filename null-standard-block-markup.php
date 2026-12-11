<?php
/**
 * Plugin Name:       Null Standard Block Markup Generator
 * Description:       Generates valid core block markup (comment + HTML) from a form, using the active theme's theme.json presets. Tools → Block Markup.
 * Version:           1.2.0
 * Requires at least: 6.6
 * Requires PHP:      7.4
 * Author:            Null Standard
 * Author URI:        https://nullstandard.com
 * License:           GPL-2.0-or-later
 * Text Domain:       nsbm
 *
 * @package NullStandardBlockMarkup
 */

defined( 'ABSPATH' ) || exit;

define( 'NSBM_VERSION', '1.2.0' );

/**
 * Admin page under Tools.
 */
add_action(
	'admin_menu',
	function () {
		add_management_page(
			__( 'Block Markup Generator', 'nsbm' ),
			__( 'Block Markup', 'nsbm' ),
			'edit_theme_options',
			'nsbm',
			'nsbm_render_page'
		);
	}
);

/**
 * Page shell. The form is built in assets/app.js.
 */
function nsbm_render_page() {
	echo '<div class="wrap nsbm"><h1>' . esc_html__( 'Block Markup Generator', 'nsbm' ) . '</h1><div id="nsbm-app"></div></div>';
}

/**
 * Assets, only on our page.
 *
 * @param string $hook_suffix Current admin page.
 */
add_action(
	'admin_enqueue_scripts',
	function ( $hook_suffix ) {
		if ( 'tools_page_nsbm' !== $hook_suffix ) {
			return;
		}

		if ( ! function_exists( 'get_block_editor_server_block_settings' ) ) {
			require_once ABSPATH . 'wp-admin/includes/post.php';
		}

		// Give the JS block registry the same server-side block definitions the editor gets.
		wp_add_inline_script(
			'wp-blocks',
			'wp.blocks.unstable__bootstrapServerSideBlockDefinitions(' . wp_json_encode( get_block_editor_server_block_settings() ) . ');',
			'after'
		);

		// Registers block styles (register_block_style + theme styles/*.json) in JS.
		if ( function_exists( 'enqueue_editor_block_styles_assets' ) ) {
			enqueue_editor_block_styles_assets();
		}

		wp_enqueue_script(
			'nsbm-app',
			plugins_url( 'assets/app.js', __FILE__ ),
			array( 'wp-blocks', 'wp-data', 'wp-block-editor', 'wp-block-library', 'wp-dom-ready' ),
			NSBM_VERSION,
			true
		);

		wp_add_inline_script( 'nsbm-app', 'window.NSBM = ' . wp_json_encode( nsbm_data() ) . ';', 'before' );

		wp_enqueue_style( 'nsbm-app', plugins_url( 'assets/app.css', __FILE__ ), array(), NSBM_VERSION );
	}
);

/**
 * Presets from the merged theme.json (core + theme + user).
 *
 * @return array
 */
function nsbm_data() {
	$s = wp_get_global_settings();

	return array(
		'theme'        => wp_get_theme()->get( 'Name' ),
		'colors'       => nsbm_preset_list( $s['color']['palette'] ?? array(), 'color', $s['color']['defaultPalette'] ?? true ),
		'gradients'    => nsbm_preset_list( $s['color']['gradients'] ?? array(), 'gradient', $s['color']['defaultGradients'] ?? true ),
		'fontSizes'    => nsbm_preset_list( $s['typography']['fontSizes'] ?? array(), 'size', $s['typography']['defaultFontSizes'] ?? true ),
		'fontFamilies' => nsbm_preset_list( $s['typography']['fontFamilies'] ?? array(), 'fontFamily', true ),
		'spacing'      => nsbm_preset_list( $s['spacing']['spacingSizes'] ?? array(), 'size', $s['spacing']['defaultSpacingSizes'] ?? true ),
		'shadows'      => nsbm_preset_list( $s['shadow']['presets'] ?? array(), 'shadow', $s['shadow']['defaultPresets'] ?? true ),
		'layout'       => array(
			'contentSize' => $s['layout']['contentSize'] ?? '',
			'wideSize'    => $s['layout']['wideSize'] ?? '',
		),
		'imageSizes'   => nsbm_image_sizes(),
		'taxonomies'   => nsbm_taxonomies(),
		'templateParts' => nsbm_template_parts(),
		'areas'        => nsbm_template_part_areas(),
		'patterns'     => nsbm_patterns(),
	);
}

/**
 * Registered image sizes + full.
 *
 * @return array
 */
function nsbm_image_sizes() {
	$sizes = array_merge( get_intermediate_image_sizes(), array( 'full' ) );
	return array_map(
		function ( $size ) {
			return array(
				'value' => $size,
				'label' => $size,
			);
		},
		array_values( array_unique( $sizes ) )
	);
}

/**
 * Taxonomies available to the block editor.
 *
 * @return array
 */
function nsbm_taxonomies() {
	$out = array();
	foreach ( get_taxonomies( array( 'show_in_rest' => true ), 'objects' ) as $tax ) {
		$out[] = array(
			'value' => $tax->name,
			'label' => $tax->label . ' (' . $tax->name . ')',
		);
	}
	return $out;
}

/**
 * Template parts of the active theme.
 *
 * @return array
 */
function nsbm_template_parts() {
	$out = array();
	if ( ! function_exists( 'get_block_templates' ) ) {
		return $out;
	}
	foreach ( get_block_templates( array(), 'wp_template_part' ) as $part ) {
		$out[] = array(
			'value' => $part->slug,
			'label' => $part->title . ' (' . $part->slug . ') — ' . $part->area,
		);
	}
	return $out;
}

/**
 * Template part areas (header, footer, uncategorized, plus any registered).
 *
 * @return array
 */
function nsbm_template_part_areas() {
	$out = array();
	if ( ! function_exists( 'get_allowed_block_template_part_areas' ) ) {
		return $out;
	}
	foreach ( get_allowed_block_template_part_areas() as $area ) {
		$out[] = array(
			'value' => $area['area'],
			'label' => $area['label'] . ' (' . $area['area'] . ')',
		);
	}
	return $out;
}

/**
 * Registered block patterns (theme /patterns files included).
 *
 * @return array
 */
function nsbm_patterns() {
	$out = array();
	foreach ( WP_Block_Patterns_Registry::get_instance()->get_all_registered() as $pattern ) {
		$out[] = array(
			'value' => $pattern['name'],
			'label' => ( $pattern['title'] ?? $pattern['name'] ) . ' (' . $pattern['name'] . ')',
		);
	}
	usort(
		$out,
		function ( $a, $b ) {
			return strcmp( $a['value'], $b['value'] );
		}
	);
	return $out;
}

/**
 * Flatten a preset group (keyed by origin) into one list. Theme presets first.
 *
 * @param array  $groups          Presets keyed by origin, or a plain list.
 * @param string $value_key       Key holding the preset value (color, size, ...).
 * @param bool   $include_default Whether core default presets are enabled.
 * @return array
 */
function nsbm_preset_list( $groups, $value_key, $include_default = true ) {
	$out = array();

	if ( ! is_array( $groups ) ) {
		return $out;
	}

	if ( isset( $groups[0] ) ) {
		$groups = array( 'theme' => $groups );
	}

	foreach ( array( 'theme', 'custom', 'default' ) as $origin ) {
		if ( 'default' === $origin && ! $include_default ) {
			continue;
		}

		foreach ( $groups[ $origin ] ?? array() as $preset ) {
			if ( empty( $preset['slug'] ) || isset( $out[ $preset['slug'] ] ) ) {
				continue;
			}

			$value = $preset[ $value_key ] ?? '';

			$out[ $preset['slug'] ] = array(
				'slug'   => $preset['slug'],
				'name'   => $preset['name'] ?? $preset['slug'],
				'value'  => is_string( $value ) ? $value : '',
				'origin' => $origin,
			);
		}
	}

	return array_values( $out );
}
