<?php
/**
 * Saved block styles: named, reusable sets of style attributes per block.
 *
 * @package MightyPress
 */

namespace MightyPress\Blocks;

use MightyPress\Tokens\Compiler;
use MightyPress\Tokens\Store;

/**
 * Design standard 6.8. A block style is `{ label, attributes }` stored per
 * block name: from the theme file (`blockStyles`) and saved on the site
 * (option `mighty_press_block_styles`). A block opts in with its `blockStyle`
 * attribute; the style's attributes are merged under the block's own before
 * render, so changing a style restyles every block that uses it, and a
 * block's own values still win. Mirrors src/utils/block-styles.js.
 */
final class Block_Styles {

	public const OPTION = 'mighty_press_block_styles';

	/** Attributes a style never holds: identity, content, semantics, raw CSS. */
	public const EXCLUDE = array( 'uniqueId', 'anchor', 'htmlAttributes', 'blockStyle', 'customCss', 'content', 'text', 'url', 'opensInNewTab', 'rel', 'level', 'tagName', 'columns', 'align', 'className', 'lock', 'metadata' );

	/** Largest stored style (JSON bytes). */
	private const MAX_BYTES = 20000;

	/** A block name, e.g. "mighty-press/section" or an add-on's "acme/notice". */
	private const BLOCK_NAME = '/^[a-z0-9-]+\/[a-z0-9-]+$/';

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		add_filter( 'render_block_data', array( self::class, 'apply' ) );
		add_action( 'rest_api_init', array( self::class, 'routes' ) );
	}

	/**
	 * Every style: block name => key => { label, attributes, source }.
	 * Site styles win over theme styles with the same key.
	 */
	public static function all(): array {
		$out = array();
		foreach ( array(
			'theme' => Store::theme()['blockStyles'] ?? array(),
			'site'  => get_option( self::OPTION, array() ),
		) as $source => $styles ) {
			foreach ( is_array( $styles ) ? $styles : array() as $block => $items ) {
				if ( ! is_string( $block ) || ! preg_match( self::BLOCK_NAME, $block ) || ! is_array( $items ) ) {
					continue;
				}
				foreach ( $items as $key => $style ) {
					$key = (string) $key;
					if ( Compiler::valid_key( $key ) && is_array( $style ) ) {
						$out[ $block ][ $key ] = array(
							'label'      => (string) ( $style['label'] ?? $key ),
							'attributes' => self::clean( (array) ( $style['attributes'] ?? array() ) ),
							'source'     => $source,
						);
					}
				}
			}
		}
		return $out;
	}

	/**
	 * Drop attributes a style can't hold.
	 *
	 * @param array $attributes Attributes.
	 */
	public static function clean( array $attributes ): array {
		foreach ( self::EXCLUDE as $key ) {
			unset( $attributes[ $key ] );
		}
		return $attributes;
	}

	/**
	 * Style values under the block's own (own wins). Objects merge key by
	 * key; a token-or-custom value (`token` or `custom` key), a list or a
	 * scalar is one value and is never mixed.
	 *
	 * @param mixed $style Style value.
	 * @param mixed $own   Block's own value.
	 * @return mixed
	 */
	public static function merge( $style, $own ) {
		if ( null === $own ) {
			return $style;
		}
		if ( ! self::is_group( $style ) || ! self::is_group( $own ) ) {
			return $own;
		}
		foreach ( $style as $key => $value ) {
			$style[ $key ] = self::merge( $value, $own[ $key ] ?? null );
		}
		foreach ( $own as $key => $value ) {
			if ( ! array_key_exists( $key, $style ) ) {
				$style[ $key ] = $value;
			}
		}
		return $style;
	}

	/**
	 * A mergeable object: an associative array that isn't a design value.
	 *
	 * @param mixed $value Value.
	 */
	private static function is_group( $value ): bool {
		return is_array( $value ) && ! array_is_list( $value ) && ! array_key_exists( 'token', $value ) && ! array_key_exists( 'custom', $value );
	}

	/**
	 * `render_block_data`: merge a block's style into its attributes.
	 *
	 * @param array $block Parsed block.
	 */
	public static function apply( array $block ): array {
		$key  = $block['attrs']['blockStyle'] ?? '';
		$name = (string) ( $block['blockName'] ?? '' );
		if ( '' === $key || ! is_string( $key ) || ! Registry::has( $name ) ) {
			return $block;
		}
		$style = self::all()[ $name ][ $key ] ?? null;
		if ( $style ) {
			$block['attrs'] = self::merge( $style['attributes'], $block['attrs'] );
		}
		return $block;
	}

	/**
	 * REST: POST /mighty-press/v1/block-styles (create or update a site
	 * style), DELETE the same route with { block, key }.
	 */
	public static function routes(): void {
		$args = array(
			'block' => array(
				'type'              => 'string',
				'required'          => true,
				'pattern'           => '^[a-z0-9-]+/[a-z0-9-]+$',
				// MightyPress's own blocks and add-on blocks (standard 3.5).
				'validate_callback' => static fn( $value ) => is_string( $value ) && Registry::has( $value ),
			),
			'key'   => array(
				'type'    => 'string',
				'pattern' => '^[a-z0-9]+(?:-[a-z0-9]+)*$',
			),
		);
		register_rest_route(
			'mighty-press/v1',
			'/block-styles',
			array(
				array(
					'methods'             => 'POST',
					'callback'            => array( self::class, 'save' ),
					'permission_callback' => static fn() => current_user_can( 'edit_theme_options' ),
					'args'                => $args + array(
						'label'      => array(
							'type'     => 'string',
							'required' => true,
						),
						'attributes' => array(
							'type'     => 'object',
							'required' => true,
						),
					),
				),
				array(
					'methods'             => 'DELETE',
					'callback'            => array( self::class, 'delete' ),
					'permission_callback' => static fn() => current_user_can( 'edit_theme_options' ),
					'args'                => array(
						'block' => $args['block'],
						'key'   => $args['key'] + array( 'required' => true ),
					),
				),
			)
		);
	}

	/**
	 * Create (no key, or a new key) or update a site style.
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response|\WP_Error
	 */
	public static function save( $request ) {
		$block      = (string) $request['block'];
		$label      = trim( sanitize_text_field( (string) $request['label'] ) );
		$attributes = self::clean( (array) $request['attributes'] );
		if ( '' === $label || strlen( (string) wp_json_encode( $attributes ) ) > self::MAX_BYTES ) {
			return new \WP_Error( 'mighty_press_invalid_style', __( 'Give the style a name, and keep it under 20 KB.', 'mighty-press' ), array( 'status' => 400 ) );
		}
		$styles = get_option( self::OPTION, array() );
		$styles = is_array( $styles ) ? $styles : array();
		$key    = (string) ( $request['key'] ?? '' );
		if ( '' === $key ) {
			$base = sanitize_title( $label );
			$base = Compiler::valid_key( $base ) ? $base : 'style';
			$key  = $base;
			$all  = self::all()[ $block ] ?? array();
			for ( $i = 2; isset( $all[ $key ] ); $i++ ) {
				$key = $base . '-' . $i;
			}
		}
		$styles[ $block ][ $key ] = array(
			'label'      => $label,
			'attributes' => $attributes,
		);
		update_option( self::OPTION, $styles, true );
		return rest_ensure_response(
			array(
				'block' => $block,
				'key'   => $key,
				'style' => self::all()[ $block ][ $key ],
			)
		);
	}

	/**
	 * Delete a site style (theme styles can't be deleted).
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return \WP_REST_Response
	 */
	public static function delete( $request ) {
		$styles = get_option( self::OPTION, array() );
		$styles = is_array( $styles ) ? $styles : array();
		unset( $styles[ (string) $request['block'] ][ (string) $request['key'] ] );
		update_option( self::OPTION, $styles, true );
		return rest_ensure_response( array( 'deleted' => true ) );
	}
}
