<?php
/**
 * Token sync into the site's global styles (theme.json).
 *
 * @package MightyPress
 */

namespace MightyPress\Tokens;

/**
 * When the `globalStyles` setting is on (standard 4.6), adds the tokens to the
 * theme layer of global styles: palette, gradients, font families, font sizes,
 * spacing sizes and shadows as presets (slug `mp-{key}`, alongside the theme's
 * own), and points the site's text, background, links, headings, buttons and
 * fonts at the tokens. Values are `var(--mighty-press-*)`, so presets, dark
 * mode and color schemes reach core blocks too. User global styles still win.
 */
final class Global_Styles {

	/** Preset slug prefix, so the theme's own presets keep working. */
	public const SLUG = 'mp-';

	/**
	 * Core Navigation's mobile overlay and submenus use the page colors instead
	 * of core's fixed white (unless the block has its own background). One
	 * class stronger than core's rules; theme.json `css` would wrap it in
	 * :where() and lose.
	 */
	public const NAVIGATION_CSS = ':root .wp-block-navigation:not(.has-background) .wp-block-navigation__responsive-container.is-menu-open,:root .wp-block-navigation:not(.has-background) .wp-block-navigation__submenu-container{background-color:var(--mighty-press-color-background);color:var(--mighty-press-color-text)}:root .wp-block-navigation:not(.has-background) .wp-block-navigation__submenu-container{border-color:var(--mighty-press-color-border)}';

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		add_filter( 'wp_theme_json_data_theme', array( self::class, 'filter' ) );
	}

	/**
	 * Merge the token data into the theme's theme.json data.
	 *
	 * @param \WP_Theme_JSON_Data $theme_json Theme layer.
	 * @return \WP_Theme_JSON_Data
	 */
	public static function filter( $theme_json ) {
		if ( ! Store::settings()['globalStyles'] || ! is_object( $theme_json ) || ! method_exists( $theme_json, 'update_with' ) ) {
			return $theme_json;
		}
		$current = $theme_json->get_data();
		return $theme_json->update_with( self::data( Store::resolved(), is_array( $current ) ? $current : array() ) );
	}

	/**
	 * Theme.json data for the tokens, keeping the theme’s own presets.
	 *
	 * @param array $tokens  Resolved tokens.
	 * @param array $current The theme's theme.json data.
	 */
	public static function data( array $tokens, array $current ): array {
		$var = static fn( string $path ): string => 'var(--mighty-press-' . str_replace( '.', '-', $path ) . ')';

		$presets = static function ( string $category, string $field, array $existing, ?array $extra = null ) use ( $tokens, $var ): array {
			$out = array();
			foreach ( array_keys( (array) ( $tokens[ $category ] ?? array() ) ) as $key ) {
				$key = (string) $key;
				if ( ! Compiler::valid_key( $key ) ) {
					continue;
				}
				$out[] = array(
					'slug' => self::SLUG . $key,
					'name' => ucwords( str_replace( '-', ' ', $category . ' ' . $key ) ),
					$field => $var( $category . '.' . $key ),
				) + ( $extra ?? array() );
			}
			$own = array_values(
				array_filter(
					$existing,
					static fn( $item ): bool => is_array( $item ) && 0 !== strpos( (string) ( $item['slug'] ?? '' ), self::SLUG )
				)
			);
			return array_merge( $own, $out );
		};

		$settings = $current['settings'] ?? array();
		$sizes    = array();
		foreach ( array_keys( (array) ( $tokens['size']['text'] ?? array() ) ) as $key ) {
			$sizes[] = array(
				'slug'  => self::SLUG . $key,
				'name'  => 'Text ' . $key,
				'size'  => $var( 'size.text.' . $key ),
				'fluid' => false,
			);
		}
		$own_sizes = array_values(
			array_filter(
				(array) ( $settings['typography']['fontSizes']['theme'] ?? array() ),
				static fn( $item ): bool => is_array( $item ) && 0 !== strpos( (string) ( $item['slug'] ?? '' ), self::SLUG )
			)
		);

		$has   = static fn( string $path ): bool => null !== self::get( $tokens, $path );
		$color = static fn( string $key ): ?string => $has( 'color.' . $key ) ? $var( 'color.' . $key ) : null;

		$styles = array(
			'color'      => array_filter(
				array(
					'text'       => $color( 'text' ),
					'background' => $color( 'background' ),
				)
			),
			'typography' => array_filter( array( 'fontFamily' => $has( 'font.body' ) ? $var( 'font.body' ) : null ) ),
			'elements'   => array(
				'link'    => array( 'color' => array_filter( array( 'text' => $color( 'primary' ) ) ) ),
				'heading' => array(
					'color'      => array_filter( array( 'text' => $color( 'heading' ) ) ),
					'typography' => array_filter( array( 'fontFamily' => $has( 'font.heading' ) ? $var( 'font.heading' ) : null ) ),
				),
				'button'  => array(
					'color' => array_filter(
						array(
							'text'       => $color( 'white' ),
							'background' => $color( 'primary' ),
						)
					),
				),
			),
			// Core Navigation (standard 4.6): links in the heading color with the
			// primary color on hover. Overlay and submenu colors: NAVIGATION_CSS.
			'blocks'     => array(
				'core/navigation' => array(
					'elements' => array(
						'link' => array(
							'color'  => array_filter( array( 'text' => $color( 'heading' ) ) ),
							':hover' => array( 'color' => array_filter( array( 'text' => $color( 'primary' ) ) ) ),
						),
					),
				),
			),
		);

		return array(
			'version'  => 3,
			'settings' => array(
				'color'      => array(
					'palette'   => $presets( 'color', 'color', (array) ( $settings['color']['palette']['theme'] ?? array() ) ),
					'gradients' => $presets( 'gradient', 'gradient', (array) ( $settings['color']['gradients']['theme'] ?? array() ) ),
				),
				'typography' => array(
					'fontFamilies' => $presets( 'font', 'fontFamily', (array) ( $settings['typography']['fontFamilies']['theme'] ?? array() ) ),
					'fontSizes'    => array_merge( $own_sizes, $sizes ),
				),
				'spacing'    => array(
					'spacingSizes' => $presets( 'space', 'size', (array) ( $settings['spacing']['spacingSizes']['theme'] ?? array() ) ),
				),
				'shadow'     => array(
					'presets' => $presets( 'shadow', 'shadow', (array) ( $settings['shadow']['presets']['theme'] ?? array() ) ),
				),
			),
			'styles'   => $styles,
		);
	}

	/**
	 * Value at a dotted path, or null.
	 *
	 * @param array  $tree Tree.
	 * @param string $path Dotted path.
	 * @return mixed
	 */
	private static function get( array $tree, string $path ) {
		foreach ( explode( '.', $path ) as $key ) {
			if ( ! is_array( $tree ) || ! array_key_exists( $key, $tree ) ) {
				return null;
			}
			$tree = $tree[ $key ];
		}
		return $tree;
	}
}
