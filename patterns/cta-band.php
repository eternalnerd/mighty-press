<?php
/**
 * Pattern: call-to-action band.
 *
 * @package MightyPress
 */

defined( 'ABSPATH' ) || exit;

return array(
	'title'       => __( 'Call to action band', 'mighty-press' ),
	'description' => __( 'A brand-colored band with a heading, one line of text and a button.', 'mighty-press' ),
	'keywords'    => array( 'cta', 'call to action', 'signup', 'band' ),
	'categories'  => array( 'call-to-action' ),
	'blocks'      => array(
		array(
			'section',
			array(
				'uniqueId' => 'p-cta-1',
				'scheme'   => 'inverse',
				'colors'   => array( 'background' => array( 'token' => 'color.primary' ) ),
			),
			array(
				array(
					'heading',
					array(
						'uniqueId'  => 'p-cta-2',
						'content'   => __( 'Ready when you are', 'mighty-press' ),
						'level'     => 2,
						'textAlign' => array( 'desktop' => 'center' ),
					),
				),
				array(
					'text',
					array(
						'uniqueId'  => 'p-cta-3',
						'content'   => __( 'One line that gives a last reason to act now.', 'mighty-press' ),
						'textAlign' => array( 'desktop' => 'center' ),
					),
				),
				array(
					'buttons',
					array(
						'uniqueId' => 'p-cta-4',
						'justify'  => array( 'desktop' => 'center' ),
					),
					array(
						array(
							'button',
							array(
								'uniqueId' => 'p-cta-5',
								'text'     => __( 'Get in touch', 'mighty-press' ),
								'url'      => '#',
								'size'     => 'large',
								'colors'   => array(
									'text'       => array( 'token' => 'color.primary' ),
									'background' => array( 'token' => 'color.white' ),
								),
							),
						),
					),
				),
			),
		),
	),
);
