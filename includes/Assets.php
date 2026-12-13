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
		add_action( 'init', array( self::class, 'register_motion_script' ), 5 );
		add_action( 'enqueue_block_assets', array( self::class, 'enqueue_shared' ) );
		add_action( 'enqueue_block_editor_assets', array( self::class, 'enqueue_editor' ) );
		// Before any stylesheet, so the page never paints in the wrong scheme.
		add_action( 'wp_head', array( self::class, 'print_scheme_script' ), 1 );
	}

	/**
	 * Dark mode (standard 4.5): set `data-mighty-press-scheme` on <html> before
	 * first paint, from the visitor's saved choice or the site's default, and
	 * expose `window.mightyPressScheme` ({ get, set, toggle }) for toggles.
	 * Only printed when the tokens define `schemes.dark` and dark mode is on.
	 */
	public static function print_scheme_script(): void {
		if ( ! Store::has_dark_mode() ) {
			return;
		}
		wp_print_inline_script_tag( self::scheme_script( Store::settings()['darkMode'] ) );
	}

	/**
	 * The head script for a dark mode setting.
	 *
	 * @param string $mode `system`, `light` or `dark`.
	 */
	public static function scheme_script( string $mode ): string {
		$js = <<<'JS'
(function(d,w){var k="mighty-press-scheme",m=MODE,q=w.matchMedia&&w.matchMedia("(prefers-color-scheme: dark)"),s=null;
try{s=w.localStorage.getItem(k)}catch(e){}
function pick(){return s==="dark"||s==="light"?s:m==="system"?(q&&q.matches?"dark":"light"):m}
function apply(){d.documentElement.setAttribute("data-mighty-press-scheme",pick())}
apply();
if(q&&q.addEventListener){q.addEventListener("change",function(){if(!s){apply()}})}
w.mightyPressScheme={get:pick,set:function(v){s=v==="dark"||v==="light"?v:null;try{if(s){w.localStorage.setItem(k,s)}else{w.localStorage.removeItem(k)}}catch(e){}apply();d.dispatchEvent(new CustomEvent("mighty-press-scheme",{detail:pick()}))},toggle:function(){this.set(pick()==="dark"?"light":"dark")}};
})(document,window);
JS;
		return str_replace( 'MODE', (string) wp_json_encode( $mode ), $js );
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
		if ( Store::settings()['globalStyles'] ) {
			wp_add_inline_style( 'mighty-press-tokens', Tokens\Global_Styles::NAVIGATION_CSS );
		}

		if ( is_admin() ) {
			$canvas = MIGHTY_PRESS_DIR . 'build/editor-canvas.css';
			if ( is_readable( $canvas ) ) {
				wp_enqueue_style( 'mighty-press-editor-canvas', MIGHTY_PRESS_URL . 'build/editor-canvas.css', array( 'mighty-press-global' ), (string) filemtime( $canvas ) );
			}
		}
	}

	/**
	 * Register the entrance animation script (build/motion.js). Render enqueues
	 * it only on pages with an entrance animation (standard 6.16).
	 */
	public static function register_motion_script(): void {
		$asset_file = MIGHTY_PRESS_DIR . 'build/motion.asset.php';
		if ( ! is_readable( $asset_file ) ) {
			return;
		}
		$asset = require $asset_file;
		wp_register_script(
			'mighty-press-motion',
			MIGHTY_PRESS_URL . 'build/motion.js',
			$asset['dependencies'],
			$asset['version'],
			array(
				'in_footer' => true,
				'strategy'  => 'defer',
			)
		);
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
			'tokens'        => Store::resolved(),
			'canCustomCss'  => current_user_can( 'unfiltered_html' ),
			'blockStyles'   => (object) Blocks\Block_Styles::all(),
			'canSaveStyles' => current_user_can( 'edit_theme_options' ),
			'siteFields'    => (object) Blocks\Bindings::site_fields(),
			'conditions'    => Blocks\Conditions::editor_data(),
			'hasDarkMode'   => Store::has_dark_mode(),
			'animations'    => Store::settings()['animations'],
			// Lets editor UI adapt to WordPress's own UI changes (e.g. 7.2's menus).
			'wpVersion'     => get_bloginfo( 'version' ),
		);
		$ui   = MIGHTY_PRESS_DIR . 'build/editor-ui.css';
		if ( is_readable( $ui ) ) {
			wp_enqueue_style( 'mighty-press-editor-ui', MIGHTY_PRESS_URL . 'build/editor-ui.css', array( 'wp-components' ), (string) filemtime( $ui ) );
		}
		// Merge: build/editor.js may already have set window.mightyPress.editor.
		// MightyPress's own blocks and add-on blocks (standard 3.5). Not forced
		// to objects: style maps hold lists.
		$blocks = array(
			'blocks'    => Blocks\Registry::names(),
			'styleMaps' => (object) Blocks\Registry::addon_maps(),
		);
		wp_add_inline_script( 'wp-blocks', 'window.mightyPress = Object.assign( window.mightyPress || {}, ' . wp_json_encode( $data, JSON_FORCE_OBJECT ) . ', ' . wp_json_encode( $blocks ) . ' );', 'before' );
	}
}
