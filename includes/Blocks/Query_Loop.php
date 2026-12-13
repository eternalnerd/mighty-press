<?php
/**
 * Query Loop extension: meta filters, a filter by taxonomy-term meta,
 * sorting by a meta field and date ranges for core's Query Loop block, and the Post binding source for
 * MightyPress blocks inside it.
 *
 * @package MightyPress
 */

namespace MightyPress\Blocks;

/**
 * Design standard 6.11. Settings live in the core/query block's `query`
 * attribute under `mightyPress`, so core keeps post type, taxonomy, author,
 * sticky ("featured"), pagination and layout. The same settings drive the
 * front end (`query_loop_block_query_vars`) and the editor preview (core
 * sends extra query keys to REST: `rest_{post_type}_query`).
 */
final class Query_Loop {

	/** Post binding source. */
	public const POST_SOURCE = 'mighty-press/post';

	/** Allowed meta comparisons. */
	public const COMPARE = array( '=', '!=', '>', '>=', '<', '<=', 'LIKE', 'NOT LIKE', 'EXISTS', 'NOT EXISTS' );

	/** Allowed meta types. */
	public const TYPES = array( 'CHAR', 'NUMERIC', 'DATE', 'DATETIME' );

	/** Most meta conditions per loop. */
	private const MAX_CONDITIONS = 5;

	/** Relative or absolute date: today, now, tomorrow, yesterday, +3 days, -1 month, 2026-12-31. */
	public const DATE_PATTERN = '/^(?:today|now|tomorrow|yesterday|[+-]\d{1,4} (?:day|week|month|year)s?|\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2}(?::\d{2})?)?)$/';

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		add_filter( 'query_loop_block_query_vars', array( self::class, 'front_end' ), 10, 2 );
		add_action( 'rest_api_init', array( self::class, 'rest_filters' ) );
		add_action( 'init', array( self::class, 'register_source' ) );
		add_action( 'init', array( self::class, 'register_featured' ) );
	}

	/** Post meta behind the "Featured" toggle (any post type). */
	public const FEATURED_META = 'mighty_press_featured';

	/**
	 * Register the Featured flag for every post type, editable in the post sidebar.
	 */
	public static function register_featured(): void {
		register_post_meta(
			'',
			self::FEATURED_META,
			array(
				'type'          => 'boolean',
				'single'        => true,
				'default'       => false,
				'show_in_rest'  => true,
				'auth_callback' => static fn( $allowed, $key, $post_id ) => current_user_can( 'edit_post', $post_id ),
			)
		);
	}

	/**
	 * `query_loop_block_query_vars`.
	 *
	 * @param array     $query WP_Query args.
	 * @param \WP_Block $block Post Template block.
	 */
	public static function front_end( array $query, $block ): array {
		$settings = $block->context['query']['mightyPress'] ?? null;
		return is_array( $settings ) ? self::filtered( $settings, $query ) : $query;
	}

	/**
	 * Editor preview: apply the same settings to REST post queries.
	 */
	public static function rest_filters(): void {
		foreach ( get_post_types( array( 'show_in_rest' => true ) ) as $type ) {
			add_filter(
				"rest_{$type}_query",
				static function ( $args, $request ) {
					$settings = $request->get_param( 'mightyPress' );
					return is_array( $settings ) ? self::filtered( $settings, $args ) : $args;
				},
				10,
				2
			);
		}
	}

	/**
	 * Query args from args(), then the `mighty_press_query_args` filter, so add-ons can read
	 * their own keys from `query.mightyPress` (standard 3.5). Runs for the
	 * page and the editor preview alike.
	 *
	 * @param array $settings `query.mightyPress`.
	 * @param array $query    WP_Query args.
	 */
	private static function filtered( array $settings, array $query ): array {
		$now  = time();
		$args = self::term_meta( $settings, self::args( $settings, $query, $now ), $now );
		return (array) apply_filters( 'mighty_press_query_args', $args, $settings, $query );
	}

	/** Most terms one term-meta filter matches. */
	private const MAX_TERMS = 200;

	/**
	 * The term-meta filter as { taxonomy, clause }: posts in terms of
	 * `taxonomy` whose term meta matches `clause` (same rules as post meta
	 * conditions). Null when unset or invalid. Pure: no WordPress calls.
	 *
	 * @param array $settings `query.mightyPress` (reads `termMeta`: { taxonomy, key, compare, value, type }).
	 * @param int   $now      Current timestamp.
	 * @return array{taxonomy: string, clause: array}|null
	 */
	public static function term_meta_clause( array $settings, int $now ): ?array {
		$filter   = $settings['termMeta'] ?? null;
		$taxonomy = is_array( $filter ) ? ( $filter['taxonomy'] ?? null ) : null;
		if ( ! is_string( $taxonomy ) || 1 !== preg_match( '/^[a-z0-9_-]{1,32}$/', $taxonomy ) ) {
			return null;
		}
		$clause = self::meta_clause( $filter, $now );
		return $clause ? array(
			'taxonomy' => $taxonomy,
			'clause'   => $clause,
		) : null;
	}

	/**
	 * Apply the term-meta filter: look up the matching terms, then keep
	 * posts in them (no matching term: no posts).
	 *
	 * @param array $settings `query.mightyPress`.
	 * @param array $query    WP_Query args.
	 * @param int   $now      Current timestamp.
	 */
	private static function term_meta( array $settings, array $query, int $now ): array {
		$filter = self::term_meta_clause( $settings, $now );
		if ( ! $filter || ! taxonomy_exists( $filter['taxonomy'] ) ) {
			return $query;
		}
		$terms = get_terms(
			array(
				'taxonomy'   => $filter['taxonomy'],
				'fields'     => 'ids',
				'hide_empty' => false,
				'number'     => self::MAX_TERMS,
				'meta_query' => array( $filter['clause'] ), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query -- the point of the feature.
			)
		);
		$terms = is_array( $terms ) && $terms ? array_map( 'intval', $terms ) : array( 0 );
		$tax   = isset( $query['tax_query'] ) && is_array( $query['tax_query'] ) ? $query['tax_query'] : array();
		// phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query -- the point of the feature.
		$query['tax_query'] = array_merge(
			array( 'relation' => 'AND' ),
			$tax ? array( $tax ) : array(),
			array(
				array(
					'taxonomy' => $filter['taxonomy'],
					'field'    => 'term_id',
					'terms'    => $terms,
				),
			)
		);
		return $query;
	}

	/**
	 * Merge `query.mightyPress` settings into WP_Query args.
	 *
	 * @param array $settings { meta: [ { key, compare, value, type } ], match: all|any, featured: bool, orderByMeta: { key, type }, after, before }.
	 * @param array $query    WP_Query args.
	 * @param int   $now      Current timestamp (for relative dates).
	 */
	public static function args( array $settings, array $query, int $now ): array {
		$meta = array();
		foreach ( array_slice( (array) ( $settings['meta'] ?? array() ), 0, self::MAX_CONDITIONS ) as $condition ) {
			$clause = is_array( $condition ) ? self::meta_clause( $condition, $now ) : null;
			if ( $clause ) {
				$meta[] = $clause;
			}
		}
		if ( count( $meta ) > 1 && 'any' === ( $settings['match'] ?? 'all' ) ) {
			$meta = array( array( 'relation' => 'OR' ) + $meta );
		}
		// REST query strings send booleans as "true" / "1".
		if ( in_array( $settings['featured'] ?? false, array( true, 'true', '1', 1 ), true ) ) {
			$meta[] = array(
				'key'   => self::FEATURED_META,
				'value' => '1',
			);
		}

		$order = $settings['orderByMeta'] ?? null;
		$key   = is_array( $order ) ? self::meta_key( $order['key'] ?? null ) : null;
		if ( $key ) {
			$type = self::type( $order['type'] ?? null );
			// A named clause sorts without dropping posts that lack the field.
			$meta['mighty_press_order'] = array(
				'relation'                 => 'OR',
				'mighty_press_order_value' => array(
					'key'     => $key,
					'compare' => 'EXISTS',
					'type'    => $type,
				),
				array(
					'key'     => $key,
					'compare' => 'NOT EXISTS',
				),
			);
			$direction                  = 'ASC' === strtoupper( (string) ( $query['order'] ?? 'DESC' ) ) ? 'ASC' : 'DESC';
			$query['orderby']           = array( 'mighty_press_order_value' => $direction );
		}

		if ( $meta ) {
			$existing            = isset( $query['meta_query'] ) && is_array( $query['meta_query'] ) ? array( $query['meta_query'] ) : array();
			$query['meta_query'] = array_merge( array( 'relation' => 'AND' ), $existing, $meta ); // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query -- the point of the feature.
		}

		$range = array();
		foreach ( array( 'after', 'before' ) as $edge ) {
			$value = $settings[ $edge ] ?? null;
			// A whole day stays a day, so WordPress includes all of it.
			$day  = is_string( $value ) && 1 === preg_match( '/^(?:today|tomorrow|yesterday|\d{4}-\d{2}-\d{2})$/', trim( $value ) );
			$date = self::date( $value, $now, $day ? 'Y-m-d' : 'Y-m-d H:i:s' );
			if ( null !== $date ) {
				$range[ $edge ] = $date;
			}
		}
		if ( $range ) {
			$range['inclusive']  = true;
			$query['date_query'] = array_merge( (array) ( $query['date_query'] ?? array() ), array( $range ) );
		}
		return $query;
	}

	/**
	 * One meta condition, or null when invalid.
	 *
	 * @param array $condition { key, compare, value, type }.
	 * @param int   $now       Current timestamp.
	 */
	private static function meta_clause( array $condition, int $now ): ?array {
		$key     = self::meta_key( $condition['key'] ?? null );
		$compare = strtoupper( (string) ( $condition['compare'] ?? '=' ) );
		if ( ! $key || ! in_array( $compare, self::COMPARE, true ) ) {
			return null;
		}
		$clause = array(
			'key'     => $key,
			'compare' => $compare,
		);
		if ( 'EXISTS' === $compare || 'NOT EXISTS' === $compare ) {
			return $clause;
		}
		$type  = self::type( $condition['type'] ?? null );
		$value = $condition['value'] ?? '';
		if ( ! is_scalar( $value ) ) {
			return null;
		}
		$value = (string) $value;
		if ( 'NUMERIC' === $type && ! is_numeric( $value ) ) {
			return null;
		}
		if ( 'DATE' === $type || 'DATETIME' === $type ) {
			$value = self::date( $value, $now, 'DATE' === $type ? 'Y-m-d' : 'Y-m-d H:i:s' );
			if ( null === $value ) {
				return null;
			}
		}
		return $clause + array(
			'value' => $value,
			'type'  => $type,
		);
	}

	/**
	 * A public meta key, or null. Keys starting with "_" are protected.
	 *
	 * @param mixed $key Key.
	 */
	private static function meta_key( $key ): ?string {
		return is_string( $key ) && 1 === preg_match( '/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/', $key ) ? $key : null;
	}

	/**
	 * A meta type, CHAR by default.
	 *
	 * @param mixed $type Type.
	 */
	private static function type( $type ): string {
		$type = strtoupper( (string) $type );
		return in_array( $type, self::TYPES, true ) ? $type : 'CHAR';
	}

	/**
	 * A relative or absolute date in the site's time zone, or null.
	 *
	 * @param mixed  $value  Date.
	 * @param int    $now    Current timestamp.
	 * @param string $format Output format.
	 */
	public static function date( $value, int $now, string $format ): ?string {
		if ( ! is_string( $value ) || 1 !== preg_match( self::DATE_PATTERN, trim( $value ) ) ) {
			return null;
		}
		$zone = function_exists( 'wp_timezone' ) ? wp_timezone() : new \DateTimeZone( 'UTC' );
		try {
			$value = trim( $value );
			$date  = 1 === preg_match( '/^\d{4}-/', $value )
				? new \DateTimeImmutable( $value, $zone )
				: ( new \DateTimeImmutable( '@' . $now ) )->setTimezone( $zone )->modify( $value );
		} catch ( \Exception $e ) {
			return null;
		}
		return $date ? $date->format( $format ) : null;
	}

	/**
	 * Register the Post source.
	 */
	public static function register_source(): void {
		if ( ! function_exists( 'register_block_bindings_source' ) ) {
			return;
		}
		register_block_bindings_source(
			self::POST_SOURCE,
			array(
				'label'              => __( 'Post', 'mighty-press' ),
				'get_value_callback' => array( self::class, 'post_value' ),
				'uses_context'       => array( 'postId', 'postType' ),
			)
		);
	}

	/** Post source fields. Twin: POST_FIELDS in src/editor/bindings.js. */
	public const POST_FIELDS = array( 'title', 'excerpt', 'date', 'link', 'author', 'image' );

	/**
	 * `get_value_callback` for the Post source: the current post in a Query
	 * Loop, or the post being viewed.
	 *
	 * @param array     $args  { field }.
	 * @param \WP_Block $block Block instance.
	 * @return string|null
	 */
	public static function post_value( array $args, $block ): ?string {
		$field   = $args['field'] ?? '';
		$post_id = (int) ( $block->context['postId'] ?? get_the_ID() );
		$post    = $post_id ? get_post( $post_id ) : null;
		if ( ! $post || ! in_array( $field, self::POST_FIELDS, true ) ) {
			return null;
		}
		if ( ( ! is_post_publicly_viewable( $post ) && ! current_user_can( 'read_post', $post->ID ) ) || post_password_required( $post ) ) {
			return null;
		}
		switch ( $field ) {
			case 'title':
				return get_the_title( $post );
			case 'excerpt':
				return wp_strip_all_tags( get_the_excerpt( $post ) );
			case 'date':
				return get_the_date( '', $post );
			case 'link':
				return (string) get_permalink( $post );
			case 'author':
				return get_the_author_meta( 'display_name', (int) $post->post_author );
			case 'image':
				return (string) get_the_post_thumbnail_url( $post, 'large' );
		}
		return null;
	}
}
