<?php
/**
 * Block patterns (standard 6.15): each file in patterns/ returns its title,
 * description, keywords and blocks; content is serialized with core's
 * serialize_blocks() so attribute encoding is always right.
 *
 * @package MightyPress
 */

namespace MightyPress;

defined( 'ABSPATH' ) || exit;

/**
 * Registers the bundled patterns.
 */
final class Patterns {

	public const CATEGORY = 'mighty-press';

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		add_action( 'init', array( self::class, 'register_patterns' ) );
	}

	/**
	 * Register the category and every pattern file.
	 */
	public static function register_patterns(): void {
		if ( ! function_exists( 'register_block_pattern' ) ) {
			return;
		}
		register_block_pattern_category( self::CATEGORY, array( 'label' => __( 'MightyPress', 'mighty-press' ) ) );
		$files = glob( MIGHTY_PRESS_DIR . 'patterns/*.php' );
		foreach ( is_array( $files ) ? $files : array() as $file ) {
			$pattern = include $file;
			if ( ! is_array( $pattern ) || empty( $pattern['blocks'] ) ) {
				continue;
			}
			$slug = basename( $file, '.php' );
			register_block_pattern(
				'mighty-press/' . $slug,
				array(
					'title'       => $pattern['title'],
					'description' => $pattern['description'] ?? '',
					'categories'  => array_merge( array( self::CATEGORY ), $pattern['categories'] ?? array() ),
					'keywords'    => $pattern['keywords'] ?? array(),
					'blockTypes'  => $pattern['blockTypes'] ?? array(),
					'content'     => self::serialize( $pattern['blocks'] ),
				)
			);
		}
	}

	/**
	 * Serialize a compact block tree: [ name, attributes, children ].
	 *
	 * @param array $blocks Blocks as [ name, attributes, children ] lists.
	 */
	public static function serialize( array $blocks ): string {
		return serialize_blocks( array_map( array( self::class, 'block' ), $blocks ) );
	}

	/**
	 * One compact block to the parsed-block array serialize_block() takes.
	 * Short names get the mighty-press/ namespace.
	 *
	 * @param array $block [ name, attributes, children ].
	 */
	private static function block( array $block ): array {
		$name  = (string) $block[0];
		$inner = array_map( array( self::class, 'block' ), $block[2] ?? array() );
		return array(
			'blockName'    => false === strpos( $name, '/' ) ? 'mighty-press/' . $name : $name,
			'attrs'        => $block[1] ?? array(),
			'innerBlocks'  => $inner,
			'innerHTML'    => '',
			'innerContent' => array_fill( 0, count( $inner ), null ),
		);
	}
}
