<?php
/**
 * Plugin Name:       Acme Notice (MightyPress example add-on)
 * Description:       Example of blocks built on the MightyPress extension API: a notice in plain JavaScript (no build step) and a callout in JSX built with wp-scripts, each with a style map, the shared Inspector tabs and tokens.
 * Version:           1.0.0
 * Requires at least: 6.6
 * Requires PHP:      8.1
 * Requires Plugins:  mighty-press
 * License:           GPL-2.0-or-later
 * Text Domain:       acme-notice
 *
 * @package AcmeNotice
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'init',
	static function (): void {
		// Without MightyPress (or with an incompatible API), register nothing.
		if ( ! function_exists( 'mighty_press_register_block' ) || version_compare( MIGHTY_PRESS_API_VERSION, '2', '>=' ) ) {
			return;
		}
		// Reads notice/block.json and notice/style-map.json.
		mighty_press_register_block( __DIR__ . '/notice' );
		// Built from src/callout by `npm run build` in this folder (or
		// `npm run build:examples` in MightyPress). The build doesn't copy
		// the style map, so pass it from src.
		if ( is_file( __DIR__ . '/build/callout/block.json' ) ) {
			mighty_press_register_block( __DIR__ . '/build/callout', array( 'map' => __DIR__ . '/src/callout/style-map.json' ) );
		}
	}
);
