<?php
/**
 * Public extension API (design standard 3.5). Everything here is stable within a
 * major version of MIGHTY_PRESS_API_VERSION; anything not listed in the
 * standard is internal and may change.
 *
 * @package MightyPress
 */

use MightyPress\Blocks\Registry;
use MightyPress\Blocks\Render;
use MightyPress\Css\Generator;
use MightyPress\Tokens\Store;

defined( 'ABSPATH' ) || exit;

/** Extension API version (semver). Twin: API_VERSION in src/utils/blocks.js. */
define( 'MIGHTY_PRESS_API_VERSION', '1.2.0' );

/**
 * Register a block that uses MightyPress's style maps, CSS generator, shared
 * attributes, saved block styles and security rules. Call it on `init`.
 *
 * @param string $path Directory holding block.json (or the block.json file).
 * @param array  $args Optional. Any register_block_type() argument, plus `map`:
 *                     the style map or the path to its JSON file (default
 *                     `{dir}/style-map.json`).
 * @return WP_Block_Type|false The block type, or false (with a _doing_it_wrong notice) if invalid.
 */
function mighty_press_register_block( string $path, array $args = array() ) {
	$dir = str_ends_with( $path, '.json' ) ? dirname( $path ) : untrailingslashit( $path );
	$map = $args['map'] ?? $dir . '/style-map.json';
	unset( $args['map'] );
	return Registry::add( $path, $map, $args );
}

/**
 * Wrapper attributes for a registered block's outermost element, for render.php:
 * base, instance, scheme and visibility classes, anchor, custom HTML
 * attributes, and the block's instance CSS (queued for the page).
 *
 * @param WP_Block|string $block      The block (`$block` in render.php) or its name.
 * @param array           $attributes Block attributes.
 * @param array           $extra      Extra attributes; `class` is appended.
 * @return string Escaped attributes, ready to print inside the tag.
 */
function mighty_press_block_wrapper( $block, array $attributes, array $extra = array() ): string {
	$name = $block instanceof WP_Block ? $block->name : (string) $block;
	return Render::wrapper( $name, $attributes, $extra );
}

/**
 * Whether a block was registered with MightyPress (its own or an add-on's).
 *
 * @param string $name Block name.
 */
function mighty_press_is_block( string $name ): bool {
	return Registry::has( $name );
}

/**
 * A registered block's style map ([] if none).
 *
 * @param string $name Block name.
 */
function mighty_press_style_map( string $name ): array {
	return Registry::map( $name );
}

/**
 * Instance CSS for a style map and attributes; byte-identical to `generate()`
 * in the editor library.
 *
 * @param array  $map        Style map.
 * @param array  $attributes Attributes.
 * @param string $id         Instance id (`uniqueId`).
 * @param string $custom_css Custom CSS (only from users with unfiltered_html).
 */
function mighty_press_generate_css( array $map, array $attributes, string $id, string $custom_css = '' ): string {
	return Generator::generate( $map, $attributes, $id, $custom_css );
}

/**
 * The site's resolved token document: every layer merged (standard 4.4).
 */
function mighty_press_tokens(): array {
	return Store::resolved();
}

/**
 * Inline SVG for a bundled icon (standard 6.13), or '' for an unknown key.
 *
 * @param string $key   Icon key.
 * @param string $label Accessible name; '' for a decorative icon.
 */
function mighty_press_icon( string $key, string $label = '' ): string {
	return MightyPress\Blocks\Icons::svg( $key, $label );
}
