<?php
/**
 * Global assets: token stylesheet, utilities, editor data.
 *
 * @package MightyPress
 */

namespace MightyPress;

use MightyPress\Tokens\Store;

/**
 * Enqueues CSS shared by every block on the front end and in the editor iframe.
 */
final class Assets {

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		// Fires on the front end and inside the editor iframe.
		// Before Registry::register_blocks() (priority 10), whose editor scripts depend on it.
		add_action( 'init', array( self::class, 'register_editor_library' ), 5 );
		add_action( 'enqueue_block_assets', array( self::class, 'enqueue_shared' ) );
		add_action( 'enqueue_block_editor_assets', array( self::class, 'enqueue_editor' ) );
	}

	/**
	 * Token stylesheet and global utilities.
	 */
	public static function enqueue_shared(): void {
		$sheet = Store::stylesheet();
		if ( isset( $sheet['url'] ) ) {
			wp_enqueue_style( 'mighty-press-tokens', $sheet['url'], array(), $sheet['version'] );
		} else {
			wp_register_style( 'mighty-press-tokens', false, array(), $sheet['version'] );
			wp_add_inline_style( 'mighty-press-tokens', $sheet['inline'] );
			wp_enqueue_style( 'mighty-press-tokens' );
		}

		$global = MIGHTY_PRESS_DIR . 'build/global.css';
		if ( is_readable( $global ) ) {
			wp_enqueue_style( 'mighty-press-global', MIGHTY_PRESS_URL . 'build/global.css', array( 'mighty-press-tokens' ), (string) filemtime( $global ) );
		}

		if ( is_admin() ) {
			$canvas = MIGHTY_PRESS_DIR . 'build/editor-canvas.css';
			if ( is_readable( $canvas ) ) {
				wp_enqueue_style( 'mighty-press-editor-canvas', MIGHTY_PRESS_URL . 'build/editor-canvas.css', array( 'mighty-press-global' ), (string) filemtime( $canvas ) );
			}
		}
	}

	/**
	 * Register the shared editor library (build/editor.js) as `mighty-press-editor`.
	 * Block editor scripts list it as a dependency in their index.asset.php.
	 */
	public static function register_editor_library(): void {
		$asset_file = MIGHTY_PRESS_DIR . 'build/editor.asset.php';
		if ( ! is_readable( $asset_file ) ) {
			return;
		}
		$asset = require $asset_file;
		wp_register_script(
			'mighty-press-editor',
			MIGHTY_PRESS_URL . 'build/editor.js',
			$asset['dependencies'],
			$asset['version'],
			array( 'in_footer' => false )
		);
		wp_set_script_translations( 'mighty-press-editor', 'mighty-press' );
	}

	/**
	 * Expose resolved tokens to the block editor as `window.mightyPress`.
	 */
	public static function enqueue_editor(): void {
		$data = array(
			'tokens'       => Store::resolved(),
			'canCustomCss' => current_user_can( 'unfiltered_html' ),
			// Lets editor UI adapt to WordPress's own UI changes (e.g. 7.2's menus).
			'wpVersion'    => get_bloginfo( 'version' ),
		);
		$ui   = MIGHTY_PRESS_DIR . 'build/editor-ui.css';
		if ( is_readable( $ui ) ) {
			wp_enqueue_style( 'mighty-press-editor-ui', MIGHTY_PRESS_URL . 'build/editor-ui.css', array( 'wp-components' ), (string) filemtime( $ui ) );
		}
		// Merge: build/editor.js may already have set window.mightyPress.editor.
		wp_add_inline_script( 'wp-blocks', 'window.mightyPress = Object.assign( window.mightyPress || {}, ' . wp_json_encode( $data, JSON_FORCE_OBJECT ) . ' );', 'before' );
	}
}
