<?php
/**
 * Plugin Name:       MightyPress
 * Description:       Tabbed, responsive block settings on a design token CSS system.
 * Version:           0.1.0-alpha.6
 * Requires at least: 6.6
 * Requires PHP:      8.1
 * Author:            eternalnerd
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       mighty-press
 * Update URI:        https://github.com/eternalnerd/mighty-press
 *
 * @package MightyPress
 */

defined( 'ABSPATH' ) || exit;

define( 'MIGHTY_PRESS_VERSION', '0.1.0-alpha.6' );
define( 'MIGHTY_PRESS_FILE', __FILE__ );
define( 'MIGHTY_PRESS_DIR', plugin_dir_path( __FILE__ ) );
define( 'MIGHTY_PRESS_URL', plugin_dir_url( __FILE__ ) );

spl_autoload_register(
	static function ( string $class_name ): void {
		if ( ! str_starts_with( $class_name, 'MightyPress\\' ) ) {
			return;
		}
		$path = MIGHTY_PRESS_DIR . 'includes/' . str_replace( '\\', '/', substr( $class_name, 12 ) ) . '.php';
		if ( is_readable( $path ) ) {
			require $path;
		}
	}
);

require MIGHTY_PRESS_DIR . 'includes/api.php';

add_action( 'plugins_loaded', array( MightyPress\Plugin::class, 'boot' ) );
