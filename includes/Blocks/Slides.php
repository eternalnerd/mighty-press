<?php
/**
 * Slides and slide groups (standard 6.14): slides kept in their own list,
 * reused by any Slider set to "From a slide group".
 *
 * Each slide is a post holding one Slide block, edited with the same blocks
 * as everywhere else. Order is the slide's "Order" field (menu_order), then
 * date. A slide shows while published (a future date schedules it) and until
 * its optional end date.
 *
 * @package MightyPress
 */

namespace MightyPress\Blocks;

defined( 'ABSPATH' ) || exit;

/**
 * Slide post type, Slide groups taxonomy and group rendering.
 */
final class Slides {

	/** Post type. */
	public const POST_TYPE = 'mighty_press_slide';

	/** Taxonomy. */
	public const TAXONOMY = 'mighty_press_slide_group';

	/** Post meta: last moment the slide shows ("Y-m-d H:i", site time); empty = no end. */
	public const UNTIL_META = 'mighty_press_slide_until';

	/** Most slides one group shows. */
	public const MAX = 50;

	/**
	 * Groups being rendered, so a slide that contains its own group's slider
	 * doesn't loop forever.
	 *
	 * @var int[]
	 */
	private static array $rendering = array();

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		add_action( 'init', array( self::class, 'register_types' ) );
		add_action( 'pre_get_posts', array( self::class, 'admin_order' ) );
		add_filter( 'manage_' . self::POST_TYPE . '_posts_columns', array( self::class, 'columns' ) );
		add_action( 'manage_' . self::POST_TYPE . '_posts_custom_column', array( self::class, 'column' ), 10, 2 );
		add_filter( 'manage_edit-' . self::POST_TYPE . '_sortable_columns', array( self::class, 'sortable' ) );
	}

	/**
	 * Register the post type, taxonomy and end-date meta.
	 */
	public static function register_types(): void {
		register_post_type(
			self::POST_TYPE,
			array(
				'labels'              => array(
					'name'               => __( 'Slides', 'mighty-press' ),
					'singular_name'      => __( 'Slide', 'mighty-press' ),
					'add_new_item'       => __( 'Add slide', 'mighty-press' ),
					'edit_item'          => __( 'Edit slide', 'mighty-press' ),
					'new_item'           => __( 'New slide', 'mighty-press' ),
					'search_items'       => __( 'Search slides', 'mighty-press' ),
					'not_found'          => __( 'No slides found.', 'mighty-press' ),
					'not_found_in_trash' => __( 'No slides found in Trash.', 'mighty-press' ),
					'all_items'          => __( 'All slides', 'mighty-press' ),
					'menu_name'          => __( 'Slides', 'mighty-press' ),
				),
				'description'         => __( 'Slides that Sliders set to "From a slide group" show.', 'mighty-press' ),
				'public'              => false,
				'show_ui'             => true,
				'show_in_menu'        => true,
				'show_in_rest'        => true,
				'rest_base'           => 'mighty-press-slides',
				'menu_icon'           => 'dashicons-images-alt2',
				'menu_position'       => 21,
				'exclude_from_search' => true,
				'publicly_queryable'  => false,
				'has_archive'         => false,
				'rewrite'             => false,
				'supports'            => array( 'title', 'editor', 'revisions', 'page-attributes', 'custom-fields' ),
				'template'            => array( array( 'mighty-press/slide' ) ),
				// One Slide block per post; anything goes inside it.
				'template_lock'       => 'insert',
			)
		);

		register_taxonomy(
			self::TAXONOMY,
			self::POST_TYPE,
			array(
				'labels'            => array(
					'name'          => __( 'Slide groups', 'mighty-press' ),
					'singular_name' => __( 'Slide group', 'mighty-press' ),
					'add_new_item'  => __( 'Add slide group', 'mighty-press' ),
					'edit_item'     => __( 'Edit slide group', 'mighty-press' ),
					'search_items'  => __( 'Search slide groups', 'mighty-press' ),
					'not_found'     => __( 'No slide groups found.', 'mighty-press' ),
					'all_items'     => __( 'All slide groups', 'mighty-press' ),
					'menu_name'     => __( 'Slide groups', 'mighty-press' ),
				),
				'public'            => false,
				'show_ui'           => true,
				'show_in_rest'      => true,
				'rest_base'         => 'mighty-press-slide-groups',
				'show_admin_column' => true,
				'hierarchical'      => true,
				'rewrite'           => false,
			)
		);

		register_post_meta(
			self::POST_TYPE,
			self::UNTIL_META,
			array(
				'type'              => 'string',
				'single'            => true,
				'default'           => '',
				'show_in_rest'      => true,
				'sanitize_callback' => array( self::class, 'sanitize_until' ),
				'auth_callback'     => static fn( $allowed, $key, $post_id ) => current_user_can( 'edit_post', $post_id ),
			)
		);
	}

	/**
	 * Keep an end date only in "Y-m-d H:i" form (a `datetime-local` value with
	 * a space or a T); anything else clears it.
	 *
	 * @param mixed $value Raw value.
	 */
	public static function sanitize_until( $value ): string {
		$value = str_replace( 'T', ' ', trim( (string) $value ) );
		return 1 === preg_match( '/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/', $value ) ? $value : '';
	}

	/**
	 * The slides list in wp-admin sorts like the slider does.
	 *
	 * @param \WP_Query $query Query.
	 */
	public static function admin_order( $query ): void {
		if ( is_admin() && $query->is_main_query() && self::POST_TYPE === $query->get( 'post_type' ) && ! $query->get( 'orderby' ) ) {
			$query->set(
				'orderby',
				array(
					'menu_order' => 'ASC',
					'date'       => 'DESC',
				)
			);
		}
	}

	/**
	 * Slides list: Order and Show until columns after the title.
	 *
	 * @param array $columns Columns.
	 */
	public static function columns( $columns ): array {
		$out = array();
		foreach ( (array) $columns as $key => $label ) {
			$out[ $key ] = $label;
			if ( 'title' === $key ) {
				$out['mighty_press_order'] = __( 'Order', 'mighty-press' );
				$out['mighty_press_until'] = __( 'Show until', 'mighty-press' );
			}
		}
		return $out;
	}

	/**
	 * Slides list column values.
	 *
	 * @param string $column  Column key.
	 * @param int    $post_id Slide.
	 */
	public static function column( $column, $post_id ): void {
		if ( 'mighty_press_order' === $column ) {
			echo (int) get_post_field( 'menu_order', $post_id );
		} elseif ( 'mighty_press_until' === $column ) {
			$until = (string) get_post_meta( $post_id, self::UNTIL_META, true );
			echo '' === $until ? '&mdash;' : esc_html( $until );
		}
	}

	/**
	 * Slides list: sort by Order.
	 *
	 * @param array $columns Sortable columns.
	 */
	public static function sortable( $columns ): array {
		$columns['mighty_press_order'] = 'menu_order';
		return (array) $columns;
	}

	/**
	 * WP_Query args for a group's showing slides. Pure: no WordPress calls.
	 *
	 * @param int    $group Term ID.
	 * @param string $now   Current site time, "Y-m-d H:i".
	 */
	public static function query_args( int $group, string $now ): array {
		return array(
			'post_type'              => self::POST_TYPE,
			'post_status'            => 'publish',
			'posts_per_page'         => self::MAX,
			'orderby'                => array(
				'menu_order' => 'ASC',
				'date'       => 'DESC',
			),
			'no_found_rows'          => true,
			'ignore_sticky_posts'    => true,
			'update_post_term_cache' => false,
			'tax_query'              => array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query -- One small taxonomy.
				array(
					'taxonomy'         => self::TAXONOMY,
					'field'            => 'term_id',
					'terms'            => array( $group ),
					'include_children' => false,
				),
			),
			'meta_query'             => array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query -- End dates on a short list.
				'relation' => 'OR',
				array(
					'key'     => self::UNTIL_META,
					'compare' => 'NOT EXISTS',
				),
				array(
					'key'   => self::UNTIL_META,
					'value' => '',
				),
				array(
					'key'     => self::UNTIL_META,
					'value'   => $now,
					'compare' => '>=',
					'type'    => 'CHAR',
				),
			),
		);
	}

	/**
	 * Render a group's slides: each post's Slide block, in order.
	 *
	 * @param int $group Term ID.
	 * @return array{html: string, count: int}
	 */
	public static function render_group( int $group ): array {
		$none = array(
			'html'  => '',
			'count' => 0,
		);
		if ( $group <= 0 || in_array( $group, self::$rendering, true ) || ! term_exists( $group, self::TAXONOMY ) ) {
			return $none;
		}
		self::$rendering[] = $group;
		$html              = '';
		$count             = 0;
		$query             = new \WP_Query( self::query_args( $group, current_time( 'Y-m-d H:i' ) ) );
		foreach ( $query->posts as $post ) {
			foreach ( parse_blocks( $post->post_content ) as $block ) {
				if ( 'mighty-press/slide' === $block['blockName'] ) {
					$html .= render_block( $block );
					++$count;
					break;
				}
			}
		}
		array_pop( self::$rendering );
		return array(
			'html'  => $html,
			'count' => $count,
		);
	}
}
