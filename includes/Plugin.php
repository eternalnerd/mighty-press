<?php
/**
 * Plugin wiring.
 *
 * @package MightyPress
 */

namespace MightyPress;

/**
 * Hooks every part of the plugin into WordPress.
 */
final class Plugin {

	/**
	 * Register hooks.
	 */
	public static function boot(): void {
		Tokens\Store::register();
		Css\Instance::register();
		Blocks\Registry::register();
		Blocks\Security::register();
		Admin\Settings_Page::register();
		Assets::register();
	}
}
