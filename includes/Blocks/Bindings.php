<?php
/**
 * Block bindings: MightyPress blocks take values from post data, post meta,
 * site fields or any registered binding source.
 *
 * @package MightyPress
 */

namespace MightyPress\Blocks;

/**
 * Design standard 6.9. Uses WordPress's Block Bindings API (6.9+: the
 * `block_bindings_supported_attributes_{block}` filter), so core's sources
 * (`core/post-data`, `core/post-meta`, `core/term-data`) and the editor's
 * Attributes panel work on MightyPress blocks. Bound values are merged into
 * the attributes before render.php runs; render.php escapes them as usual.
 */
final class Bindings {

	/** Source name for site fields. */
	public const SITE_SOURCE = 'mighty-press/site';

	/** Bindable attributes per block. */
	public const ATTRIBUTES = array(
		'mighty-press/heading' => array( 'content' ),
		'mighty-press/text'    => array( 'content' ),
		'mighty-press/button'  => array( 'text', 'url' ),
		'mighty-press/image'   => array( 'url', 'alt', 'caption', 'href' ),
	);

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		foreach ( self::ATTRIBUTES as $block => $attributes ) {
			add_filter(
				"block_bindings_supported_attributes_{$block}",
				static fn( $supported ) => array_values( array_unique( array_merge( (array) $supported, $attributes ) ) )
			);
		}
		add_action( 'init', array( self::class, 'register_source' ) );
	}

	/**
	 * Register the Site source (WordPress 6.5+).
	 */
	public static function register_source(): void {
		if ( ! function_exists( 'register_block_bindings_source' ) ) {
			return;
		}
		register_block_bindings_source(
			self::SITE_SOURCE,
			array(
				'label'              => __( 'Site', 'mighty-press' ),
				'get_value_callback' => array( self::class, 'site_value' ),
			)
		);
	}

	/**
	 * Site fields: key => { label, value }. Only public values; add-ons add
	 * fields with the `mighty_press_site_fields` filter.
	 */
	public static function site_fields(): array {
		$fields = array(
			'name'        => array(
				'label' => __( 'Site title', 'mighty-press' ),
				'value' => get_bloginfo( 'name' ),
			),
			'description' => array(
				'label' => __( 'Tagline', 'mighty-press' ),
				'value' => get_bloginfo( 'description' ),
			),
			'url'         => array(
				'label' => __( 'Home page URL', 'mighty-press' ),
				'value' => home_url( '/' ),
			),
			'year'        => array(
				'label' => __( 'Current year', 'mighty-press' ),
				'value' => wp_date( 'Y' ),
			),
		);
		/**
		 * Filters the site fields blocks can bind to (source `mighty-press/site`).
		 * Values are public: they are printed into the editor for every user who
		 * can edit posts.
		 *
		 * @param array $fields key => array{ label: string, value: string }.
		 */
		$fields = (array) apply_filters( 'mighty_press_site_fields', $fields );
		$out    = array();
		foreach ( $fields as $key => $field ) {
			if ( is_string( $key ) && 1 === preg_match( '/^[a-z0-9_-]+$/', $key ) && is_array( $field ) ) {
				$out[ $key ] = array(
					'label' => (string) ( $field['label'] ?? $key ),
					'value' => (string) ( $field['value'] ?? '' ),
				);
			}
		}
		return $out;
	}

	/**
	 * `get_value_callback` for the Site source.
	 *
	 * @param array $args Binding args: { key }.
	 * @return string|null
	 */
	public static function site_value( array $args ): ?string {
		$key = $args['key'] ?? '';
		return is_string( $key ) ? ( self::site_fields()[ $key ]['value'] ?? null ) : null;
	}
}
