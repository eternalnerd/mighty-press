<?php
/**
 * Slide groups: end-date cleaning and the group query (no WordPress).
 *
 * @package MightyPress
 */

defined( 'ABSPATH' ) || define( 'ABSPATH', __DIR__ . '/' );
require_once __DIR__ . '/../../includes/Blocks/Slides.php';

use MightyPress\Blocks\Slides;

$check( 'slides: end date from a datetime-local value', '2027-01-31 18:30', Slides::sanitize_until( '2027-01-31T18:30' ) );
$check( 'slides: end date with a space kept', '2027-01-31 18:30', Slides::sanitize_until( ' 2027-01-31 18:30 ' ) );
$check( 'slides: seconds or junk clear the end date', array( '', '', '' ), array( Slides::sanitize_until( '2027-01-31 18:30:00' ), Slides::sanitize_until( 'tomorrow' ), Slides::sanitize_until( null ) ) );

$mighty_press_args = Slides::query_args( 7, '2026-12-21 09:00' );
$check( 'slides: only published slides of the group', array( 'mighty_press_slide', 'publish', array( 7 ), false ), array( $mighty_press_args['post_type'], $mighty_press_args['post_status'], $mighty_press_args['tax_query'][0]['terms'], $mighty_press_args['tax_query'][0]['include_children'] ) );
$check(
	'slides: Order field first, then newest',
	array(
		'menu_order' => 'ASC',
		'date'       => 'DESC',
	),
	$mighty_press_args['orderby']
);
$check( 'slides: capped', Slides::MAX, $mighty_press_args['posts_per_page'] );
$check( 'slides: no end date, an empty one, or one not yet passed', array( 'OR', 'NOT EXISTS', '', '2026-12-21 09:00', '>=' ), array( $mighty_press_args['meta_query']['relation'], $mighty_press_args['meta_query'][0]['compare'], $mighty_press_args['meta_query'][1]['value'], $mighty_press_args['meta_query'][2]['value'], $mighty_press_args['meta_query'][2]['compare'] ) );
