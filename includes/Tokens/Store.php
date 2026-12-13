<?php
/**
 * Token storage: layers, presets, settings, fonts, compiled stylesheet.
 *
 * @package MightyPress
 */

namespace MightyPress\Tokens;

/**
 * Resolves tokens from four layers (design standard 4.4), lowest first:
 *
 * 1. `tokens/base.json` in the plugin.
 * 2. The active theme's `mighty-press.json` `tokens` (or the
 *    `mighty_press_theme` filter).
 * 3. The active style preset: one of the theme's `presets`, or one saved on
 *    this site.
 * 4. This site's overrides (Settings > MightyPress).
 */
final class Store {

	public const OPTION          = 'mighty_press_token_overrides';
	public const PRESETS_OPTION  = 'mighty_press_presets';
	public const ACTIVE_OPTION   = 'mighty_press_preset';
	public const SETTINGS_OPTION = 'mighty_press_settings';
	public const FONTS_OPTION    = 'mighty_press_fonts';

	/** File a theme ships its MightyPress defaults in. */
	public const THEME_FILE = 'mighty-press.json';

	/** Site settings and their defaults. */
	public const SETTINGS = array(
		'darkMode'     => 'system',
		'globalStyles' => false,
		'animations'   => true,
	);

	/**
	 * Cached base tokens.
	 *
	 * @var array|null
	 */
	private static ?array $base = null;

	/**
	 * Cached theme layer.
	 *
	 * @var array|null
	 */
	private static ?array $theme = null;

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		add_action( 'after_switch_theme', array( self::class, 'flush' ) );
	}

	/**
	 * Forget cached layers (theme switch, tests).
	 */
	public static function flush(): void {
		self::$theme = null;
	}

	/**
	 * Base tokens shipped with the plugin.
	 */
	public static function base(): array {
		if ( null === self::$base ) {
			self::$base = self::read_json( MIGHTY_PRESS_DIR . 'tokens/base.json' );
			unset( self::$base['$comment'] );
		}
		return self::$base;
	}

	/**
	 * The theme layer: `{ tokens, presets, settings, fonts, blockStyles }`, from the active
	 * theme's mighty-press.json (child theme first), filterable with
	 * `mighty_press_theme`. Font `src` paths are relative to the theme folder
	 * that holds the file.
	 *
	 * @return array{tokens: array, presets: array, settings: array, fonts: array, blockStyles: array}
	 */
	public static function theme(): array {
		if ( null !== self::$theme ) {
			return self::$theme;
		}
		$data = array();
		$file = function_exists( 'get_theme_file_path' ) ? get_theme_file_path( self::THEME_FILE ) : '';
		if ( '' !== $file && is_readable( $file ) ) {
			$data = self::read_json( $file );
			foreach ( (array) ( $data['fonts'] ?? array() ) as $i => $face ) {
				if ( is_array( $face ) && isset( $face['src'] ) && ! preg_match( '#^(https?:)?//|^/#', (string) $face['src'] ) ) {
					$data['fonts'][ $i ]['src'] = get_theme_file_uri( ltrim( (string) $face['src'], './' ) );
				}
			}
		}
		/**
		 * Filter the theme layer of MightyPress tokens.
		 *
		 * @param array $data `{ tokens, presets: { key: { label, tokens } }, settings, fonts }`.
		 */
		$data = apply_filters( 'mighty_press_theme', $data );
		$data = is_array( $data ) ? $data : array();

		$presets = array();
		foreach ( (array) ( $data['presets'] ?? array() ) as $key => $preset ) {
			$key = (string) $key;
			if ( Compiler::valid_key( $key ) && is_array( $preset ) ) {
				$presets[ $key ] = array(
					'label'  => (string) ( $preset['label'] ?? $key ),
					'tokens' => Compiler::clean( (array) ( $preset['tokens'] ?? array() ) ),
				);
			}
		}

		self::$theme = array(
			'tokens'      => Compiler::clean( (array) ( $data['tokens'] ?? array() ) ),
			'presets'     => $presets,
			'settings'    => self::clean_settings( (array) ( $data['settings'] ?? array() ) ),
			'fonts'       => array_values( array_filter( (array) ( $data['fonts'] ?? array() ), 'is_array' ) ),
			'blockStyles' => is_array( $data['blockStyles'] ?? null ) ? $data['blockStyles'] : array(),
		);
		return self::$theme;
	}

	/**
	 * Presets saved on this site: key => { label, tokens }.
	 */
	public static function site_presets(): array {
		$value = get_option( self::PRESETS_OPTION, array() );
		return is_array( $value ) ? $value : array();
	}

	/**
	 * Every preset (theme first; a site preset with the same key wins):
	 * key => { label, tokens, source: theme|site }.
	 */
	public static function presets(): array {
		$out = array();
		foreach ( self::theme()['presets'] as $key => $preset ) {
			$out[ $key ] = $preset + array( 'source' => 'theme' );
		}
		foreach ( self::site_presets() as $key => $preset ) {
			if ( is_array( $preset ) && Compiler::valid_key( (string) $key ) ) {
				$out[ $key ] = array(
					'label'  => (string) ( $preset['label'] ?? $key ),
					'tokens' => (array) ( $preset['tokens'] ?? array() ),
					'source' => 'site',
				);
			}
		}
		return $out;
	}

	/**
	 * Key of the active preset, or '' for none.
	 */
	public static function active_preset(): string {
		$key = (string) get_option( self::ACTIVE_OPTION, '' );
		return isset( self::presets()[ $key ] ) ? $key : '';
	}

	/**
	 * Switch preset ('' for none). Site overrides stay on top.
	 *
	 * @param string $key Preset key.
	 */
	public static function activate_preset( string $key ): void {
		update_option( self::ACTIVE_OPTION, isset( self::presets()[ $key ] ) ? $key : '', true );
	}

	/**
	 * Save this site's overrides as a new preset, activate it and clear the
	 * overrides (they now live in the preset).
	 *
	 * @param string $label Preset name.
	 * @return string The new preset's key ('' if the label is unusable).
	 */
	public static function save_preset( string $label ): string {
		$label = trim( $label );
		$key   = sanitize_title( $label );
		if ( '' === $label || ! Compiler::valid_key( $key ) ) {
			return '';
		}
		$presets         = self::site_presets();
		$presets[ $key ] = array(
			'label'  => $label,
			'tokens' => Compiler::merge( self::preset_tokens( self::active_preset() ), self::overrides() ),
		);
		update_option( self::PRESETS_OPTION, $presets, false );
		update_option( self::ACTIVE_OPTION, $key, true );
		update_option( self::OPTION, array(), true );
		return $key;
	}

	/**
	 * Replace all site presets (import).
	 *
	 * @param array $presets key => { label, tokens }.
	 */
	public static function replace_site_presets( array $presets ): void {
		$out = array();
		foreach ( $presets as $key => $preset ) {
			$key = (string) $key;
			if ( Compiler::valid_key( $key ) && is_array( $preset ) ) {
				$out[ $key ] = array(
					'label'  => sanitize_text_field( (string) ( $preset['label'] ?? $key ) ),
					'tokens' => Compiler::clean( (array) ( $preset['tokens'] ?? array() ) ),
				);
			}
		}
		update_option( self::PRESETS_OPTION, $out, false );
	}

	/**
	 * Delete a site preset (theme presets can't be deleted).
	 *
	 * @param string $key Preset key.
	 */
	public static function delete_preset( string $key ): void {
		$presets = self::site_presets();
		unset( $presets[ $key ] );
		update_option( self::PRESETS_OPTION, $presets, false );
		if ( self::active_preset() === '' ) {
			update_option( self::ACTIVE_OPTION, '', true );
		}
	}

	/**
	 * Tokens of one preset ('' = none).
	 *
	 * @param string $key Preset key.
	 */
	private static function preset_tokens( string $key ): array {
		return '' === $key ? array() : (array) ( self::presets()[ $key ]['tokens'] ?? array() );
	}

	/**
	 * Everything below this site's overrides: base, theme, active preset.
	 */
	public static function defaults(): array {
		return Compiler::merge(
			Compiler::merge( self::base(), self::theme()['tokens'] ),
			self::preset_tokens( self::active_preset() )
		);
	}

	/**
	 * This site's overrides (partial tree).
	 */
	public static function overrides(): array {
		$value = get_option( self::OPTION, array() );
		return is_array( $value ) ? $value : array();
	}

	/**
	 * All four layers merged.
	 */
	public static function resolved(): array {
		return Compiler::merge( self::defaults(), self::overrides() );
	}

	/**
	 * Save overrides, keeping only keys that differ from the layers below.
	 *
	 * @param array $overrides Untrusted partial tree.
	 */
	public static function save_overrides( array $overrides ): void {
		$clean = self::diff( Compiler::clean( $overrides ), self::defaults() );
		update_option( self::OPTION, $clean, true );
	}

	/**
	 * Recursive "what is different from base".
	 *
	 * @param array $values Values.
	 * @param array $base   Base.
	 */
	public static function diff( array $values, array $base ): array {
		$out = array();
		foreach ( $values as $key => $value ) {
			if ( is_array( $value ) ) {
				$sub = self::diff( $value, is_array( $base[ $key ] ?? null ) ? $base[ $key ] : array() );
				if ( $sub ) {
					$out[ $key ] = $sub;
				}
			} elseif ( ! array_key_exists( $key, $base ) || (string) $base[ $key ] !== (string) $value ) {
				$out[ $key ] = $value;
			}
		}
		return $out;
	}

	/**
	 * Settings: plugin defaults < theme < site.
	 *
	 * @return array{darkMode: string, globalStyles: bool, animations: bool}
	 */
	public static function settings(): array {
		$site = get_option( self::SETTINGS_OPTION, array() );
		return array_merge(
			self::SETTINGS,
			self::theme()['settings'],
			self::clean_settings( is_array( $site ) ? $site : array() )
		);
	}

	/**
	 * Save site settings. Only values that differ from the plugin and theme
	 * defaults are stored, so a theme's settings keep applying otherwise.
	 *
	 * @param array $settings Untrusted settings.
	 */
	public static function save_settings( array $settings ): void {
		$defaults = array_merge( self::SETTINGS, self::theme()['settings'] );
		$changed  = array();
		foreach ( self::clean_settings( $settings ) as $key => $value ) {
			if ( $defaults[ $key ] !== $value ) {
				$changed[ $key ] = $value;
			}
		}
		update_option( self::SETTINGS_OPTION, $changed, true );
	}

	/**
	 * Keep known settings with valid values.
	 *
	 * @param array $settings Untrusted settings.
	 */
	private static function clean_settings( array $settings ): array {
		$out = array();
		if ( isset( $settings['darkMode'] ) && in_array( $settings['darkMode'], Compiler::DARK_MODES, true ) ) {
			$out['darkMode'] = $settings['darkMode'];
		}
		if ( isset( $settings['globalStyles'] ) ) {
			$out['globalStyles'] = (bool) $settings['globalStyles'];
		}
		if ( isset( $settings['animations'] ) ) {
			$out['animations'] = (bool) $settings['animations'];
		}
		return $out;
	}

	/**
	 * Whether the page has a dark mode: a `schemes.dark` and darkMode not off.
	 */
	public static function has_dark_mode(): bool {
		return ! empty( self::resolved()['schemes']['dark'] ) && 'off' !== self::settings()['darkMode'];
	}

	/**
	 * Font faces: the theme's, then the ones uploaded on this site.
	 */
	public static function fonts(): array {
		$site = get_option( self::FONTS_OPTION, array() );
		return array_merge( self::theme()['fonts'], is_array( $site ) ? array_values( $site ) : array() );
	}

	/**
	 * Compiled CSS for the resolved tokens.
	 */
	public static function css(): string {
		return Compiler::to_css( self::resolved(), self::settings()['darkMode'], self::fonts() );
	}

	/**
	 * Stylesheet location. Writes `uploads/mighty-press/tokens-{hash}.css` on first
	 * use; falls back to inline CSS when uploads isn't writable.
	 *
	 * @return array{url?: string, version: string, inline?: string}
	 */
	public static function stylesheet(): array {
		$css     = self::css();
		$version = substr( md5( MIGHTY_PRESS_VERSION . $css ), 0, 10 );
		$uploads = wp_upload_dir( null, false );

		if ( empty( $uploads['error'] ) ) {
			$dir  = trailingslashit( $uploads['basedir'] ) . 'mighty-press';
			$file = $dir . '/tokens-' . $version . '.css';
			if ( is_readable( $file ) || self::write( $dir, $file, $css ) ) {
				return array(
					'url'     => trailingslashit( $uploads['baseurl'] ) . 'mighty-press/tokens-' . $version . '.css',
					'version' => $version,
				);
			}
		}

		return array(
			'inline'  => $css,
			'version' => $version,
		);
	}

	/**
	 * Decode a JSON file to an array (empty on failure).
	 *
	 * @param string $file Path.
	 */
	private static function read_json( string $file ): array {
		$json = is_readable( $file ) ? file_get_contents( $file ) : ''; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local file.
		$data = json_decode( (string) $json, true );
		return is_array( $data ) ? $data : array();
	}

	/**
	 * Write the CSS file and remove older ones.
	 *
	 * @param string $dir  Directory.
	 * @param string $file File path.
	 * @param string $css  Contents.
	 */
	private static function write( string $dir, string $file, string $css ): bool {
		if ( ! wp_mkdir_p( $dir ) ) {
			return false;
		}
		foreach ( (array) glob( $dir . '/tokens-*.css' ) as $old ) {
			wp_delete_file( $old );
		}
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Writing a generated asset to uploads; WP_Filesystem may need credentials on the front end.
		return false !== file_put_contents( $file, $css );
	}
}
