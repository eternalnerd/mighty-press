<?php
/**
 * Pattern: testimonials slider.
 *
 * @package MightyPress
 */

defined( 'ABSPATH' ) || exit;

$mighty_press_quote = static function ( int $n, string $quote, string $name, string $role ): array {
	return array(
		'slide',
		array( 'uniqueId' => 'p-test-s' . $n ),
		array(
			array(
				'testimonial',
				array(
					'uniqueId' => 'p-test-t' . $n,
					'quote'    => $quote,
					'name'     => $name,
					'role'     => $role,
					'rating'   => 5,
				),
			),
		),
	);
};

return array(
	'title'       => __( 'Testimonials', 'mighty-press' ),
	'description' => __( 'Quotes with star ratings in a slider: three at a time on wide screens, one on phones.', 'mighty-press' ),
	'keywords'    => array( 'testimonials', 'reviews', 'quotes', 'slider' ),
	'categories'  => array( 'testimonials' ),
	'blocks'      => array(
		array(
			'section',
			array( 'uniqueId' => 'p-test-1' ),
			array(
				array(
					'heading',
					array(
						'uniqueId'  => 'p-test-2',
						'content'   => __( 'What people say', 'mighty-press' ),
						'level'     => 2,
						'textAlign' => array( 'desktop' => 'center' ),
					),
				),
				array(
					'slider',
					array(
						'uniqueId' => 'p-test-3',
						'label'    => __( 'Testimonials', 'mighty-press' ),
						'perView'  => array(
							'desktop' => 3,
							'tablet'  => 2,
							'mobile'  => 1,
						),
					),
					array(
						$mighty_press_quote( 1, __( 'A short, specific quote about what changed for this person.', 'mighty-press' ), __( 'Alex Doe', 'mighty-press' ), __( 'Customer', 'mighty-press' ) ),
						$mighty_press_quote( 2, __( 'Another quote that answers a doubt a new visitor might have.', 'mighty-press' ), __( 'Sam Roe', 'mighty-press' ), __( 'Member', 'mighty-press' ) ),
						$mighty_press_quote( 3, __( 'A third voice, ideally from a different kind of customer.', 'mighty-press' ), __( 'Kim Poe', 'mighty-press' ), __( 'Partner', 'mighty-press' ) ),
						$mighty_press_quote( 4, __( 'A fourth quote, so the slider has something to slide to.', 'mighty-press' ), __( 'Lee Moe', 'mighty-press' ), __( 'Listener', 'mighty-press' ) ),
					),
				),
			),
		),
	),
);
