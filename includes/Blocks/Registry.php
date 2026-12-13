<?php
/**
 * Block registration: MightyPress's own blocks and add-on blocks (standard 3.5).
 *
 * @package MightyPress
 */

namespace MightyPress\Blocks;

/**
 * Registers every block in build/blocks, the MightyPress block category, and
 * blocks other plugins register through mighty_press_register_block().
 */
final class Registry {

	/**
	 * Attributes every MightyPress block has (standard 3.5). Added to add-on
	 * blocks that don't declare them. Twin: COMMON_ATTRIBUTES in src/utils/blocks.js.
	 */
	public const COMMON_ATTRIBUTES = array(
		'uniqueId'       => array( 'type' => 'string' ),
		'anchor'         => array( 'type' => 'string' ),
		'customCss'      => array( 'type' => 'string' ),
		'blockStyle'     => array( 'type' => 'string' ),
		'htmlAttributes' => array( 'type' => 'array' ),
		'visibility'     => array( 'type' => 'object' ),
		'spacing'        => array( 'type' => 'object' ),
		'motion'         => array( 'type' => 'object' ),
	);

	/** A style map's `base` class. Add-ons may not use the `mighty-press` prefix. */
	public const BASE_PATTERN = '/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/';

	/**
	 * Style maps of registered blocks, by full block name.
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
		add_filter( 'block_type_metadata', array( self::class, 'metadata' ) );
	}

	/**
	 * Register blocks from their built block.json files.
	 */
	public static function register_blocks(): void {
		foreach ( (array) glob( MIGHTY_PRESS_DIR . 'build/blocks/*/block.json' ) as $file ) {
			$dir = dirname( $file );
			self::add( $dir, MIGHTY_PRESS_DIR . 'schema/blocks/' . basename( $dir ) . '.json', array(), true );
		}
	}

	/**
	 * Register a block with a style map. Backs mighty_press_register_block().
	 *
	 * @param string       $path  Directory holding block.json, or the block.json file.
	 * @param array|string $map   Style map, or the path to its JSON file.
	 * @param array        $args  Extra register_block_type() arguments.
	 * @param bool         $own   MightyPress's own block (may use the reserved prefix).
	 * @return \WP_Block_Type|false
	 */
	public static function add( string $path, $map, array $args = array(), bool $own = false ) {
		$file     = str_ends_with( $path, '.json' ) ? $path : trailingslashit( $path ) . 'block.json';
		$metadata = is_readable( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : null; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local file.
		$name     = is_array( $metadata ) ? (string) ( $metadata['name'] ?? '' ) : '';
		$map      = self::load_map( $map );
		$error    = self::check( $name, $map, $own );
		if ( $error ) {
			_doing_it_wrong( 'mighty_press_register_block', esc_html( $error ), '0.1.0' );
			return false;
		}
		if ( \WP_Block_Type_Registry::get_instance()->is_registered( $name ) ) {
			_doing_it_wrong( 'mighty_press_register_block', esc_html( "Block \"{$name}\" is already registered." ), '0.1.0' );
			return false;
		}
		self::$maps[ $name ] = $map;
		$type                = register_block_type( $path, $args );
		if ( ! $type ) {
			unset( self::$maps[ $name ] );
		}
		return $type;
	}

	/**
	 * Why a block can't be registered, or '' if it can.
	 *
	 * @param string     $name Block name.
	 * @param array|null $map  Style map.
	 * @param bool       $own  MightyPress's own block.
	 */
	public static function check( string $name, ?array $map, bool $own ): string {
		if ( ! preg_match( '/^[a-z0-9-]+\/[a-z0-9-]+$/', $name ) ) {
			return 'block.json is missing or has no valid "name".';
		}
		if ( ! $own && str_starts_with( $name, 'mighty-press/' ) ) {
			return 'The "mighty-press/" block namespace is reserved for MightyPress.';
		}
		if ( ! is_array( $map ) || ! is_string( $map['base'] ?? null ) || ! preg_match( self::BASE_PATTERN, $map['base'] ) ) {
			return 'The style map needs a "base" class name.';
		}
		if ( ! $own && str_starts_with( $map['base'], 'mighty-press' ) ) {
			return 'The "mighty-press" class prefix is reserved for MightyPress.';
		}
		if ( isset( $map['rules'] ) && ! is_array( $map['rules'] ) ) {
			return 'The style map\'s "rules" must be a list.';
		}
		return '';
	}

	/**
	 * A style map from an array or a JSON file path.
	 *
	 * @param array|string $map Map or path.
	 */
	private static function load_map( $map ): ?array {
		if ( is_string( $map ) ) {
			$map = is_readable( $map ) ? json_decode( (string) file_get_contents( $map ), true ) : null; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local file.
		}
		return is_array( $map ) ? $map : null;
	}

	/**
	 * `block_type_metadata`: give registered blocks the common attributes
	 * they don't declare themselves.
	 *
	 * @param array $metadata block.json contents.
	 */
	public static function metadata( array $metadata ): array {
		if ( isset( self::$maps[ $metadata['name'] ?? '' ] ) ) {
			$metadata['attributes'] = (array) ( $metadata['attributes'] ?? array() ) + self::COMMON_ATTRIBUTES;
		}
		return $metadata;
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
	 * Style map for a block.
	 *
	 * @param string $name Block name; a short name ("section") means "mighty-press/section".
	 */
	public static function map( string $name ): array {
		return self::$maps[ str_contains( $name, '/' ) ? $name : 'mighty-press/' . $name ] ?? array();
	}

	/**
	 * Whether a block was registered with a style map (MightyPress's own or an add-on's).
	 *
	 * @param string $name Block name.
	 */
	public static function has( string $name ): bool {
		return isset( self::$maps[ $name ] );
	}

	/**
	 * Add-on blocks' style maps, by block name, for the editor (MightyPress's
	 * own blocks bundle theirs).
	 */
	public static function addon_maps(): array {
		return array_filter(
			self::$maps,
			static fn( string $name ): bool => ! str_starts_with( $name, 'mighty-press/' ),
			ARRAY_FILTER_USE_KEY
		);
	}

	/**
	 * Names of every registered MightyPress-powered block.
	 *
	 * @return string[]
	 */
	public static function names(): array {
		return array_keys( self::$maps );
	}
}
