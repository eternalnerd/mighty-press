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
		Tokens\Global_Styles::register();
		Css\Instance::register();
		Blocks\Registry::register();
		Blocks\Security::register();
		Blocks\Block_Styles::register();
		Blocks\Bindings::register();
		Blocks\Query_Loop::register();
		Blocks\Slides::register();
		Blocks\Conditions::register();
		Patterns::register();
		Admin\Settings_Page::register();
		Assets::register();
		Updater::register();
	}
}
