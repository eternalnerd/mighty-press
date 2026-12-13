<?php
/**
 * Strips custom CSS from saves by users who can't post unfiltered HTML.
 *
 * @package MightyPress
 */

namespace MightyPress\Blocks;

/**
 * Enforces design standard 8.1: `customCss` needs the `unfiltered_html` capability.
 */
final class Security {

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		add_filter( 'wp_insert_post_data', array( self::class, 'filter_post' ), 10, 1 );
	}

	/**
	 * Remove customCss attributes when the current user lacks unfiltered_html.
	 *
	 * @param array $data Slashed post data.
	 */
	public static function filter_post( array $data ): array {
		if ( current_user_can( 'unfiltered_html' ) ) {
			return $data;
		}
		$content = wp_unslash( $data['post_content'] ?? '' );
		if ( ! str_contains( $content, 'customCss' ) ) {
			return $data;
		}
		$data['post_content'] = wp_slash( serialize_blocks( self::strip( parse_blocks( $content ) ) ) );
		return $data;
	}

	/**
	 * Recursively remove customCss from MightyPress blocks, add-on blocks included.
	 *
	 * @param array $blocks Parsed blocks.
	 */
	private static function strip( array $blocks ): array {
		foreach ( $blocks as &$block ) {
			$name = (string) $block['blockName'];
			if ( str_starts_with( $name, 'mighty-press/' ) || Registry::has( $name ) ) {
				unset( $block['attrs']['customCss'] );
			}
			if ( ! empty( $block['innerBlocks'] ) ) {
				$block['innerBlocks'] = self::strip( $block['innerBlocks'] );
			}
		}
		return $blocks;
	}
}
