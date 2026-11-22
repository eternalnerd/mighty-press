<?php
/**
 * Block registration.
 *
 * @package MightyPress
 */

namespace MightyPress\Blocks;

/**
 * Registers every block in build/blocks and the MightyPress block category.
 */
final class Registry {

	/**
	 * Loaded style maps.
	 *
	 * @var array<string, array>
	 */
	private static array $maps = array();

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		add_action( 'init', array( self::class, 'register_blocks' ) );
		add_filter( 'block_categories_all', array( self::class, 'category' ) );
	}

	/**
	 * Register blocks from their built block.json files.
	 */
	public static function register_blocks(): void {
		foreach ( (array) glob( MIGHTY_PRESS_DIR . 'build/blocks/*/block.json' ) as $file ) {
			register_block_type( dirname( $file ) );
		}
	}

	/**
	 * Put the MightyPress category first in the inserter.
	 *
	 * @param array $categories Categories.
	 */
	public static function category( array $categories ): array {
		array_unshift(
			$categories,
			array(
				'slug'  => 'mighty-press',
				'title' => __( 'MightyPress', 'mighty-press' ),
				'icon'  => null,
			)
		);
		return $categories;
	}

	/**
	 * Style map for a block (schema/blocks/{name}.json).
	 *
	 * @param string $name Short block name, e.g. "section".
	 */
	public static function map( string $name ): array {
		if ( ! isset( self::$maps[ $name ] ) ) {
			$file                = MIGHTY_PRESS_DIR . 'schema/blocks/' . sanitize_key( $name ) . '.json';
			$data                = is_readable( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : null; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local file.
			self::$maps[ $name ] = is_array( $data ) ? $data : array();
		}
		return self::$maps[ $name ];
	}
}
