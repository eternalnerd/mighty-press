<?php
/**
 * Pattern: hero.
 *
 * @package MightyPress
 */

defined( 'ABSPATH' ) || exit;

$mighty_press_pad = array(
	'desktop' => array(
		'top'    => array( 'token' => 'space.24' ),
		'bottom' => array( 'token' => 'space.24' ),
	),
	'mobile'  => array(
		'top'    => array( 'token' => 'space.16' ),
		'bottom' => array( 'token' => 'space.16' ),
	),
);

return array(
	'title'       => __( 'Hero', 'mighty-press' ),
	'description' => __( 'A tall opening section with an eyebrow, big heading, intro text and two buttons on a dark gradient.', 'mighty-press' ),
	'keywords'    => array( 'hero', 'banner', 'intro', 'header' ),
	'categories'  => array( 'banner', 'featured' ),
	'blocks'      => array(
		array(
			'section',
			array(
				'uniqueId'      => 'p-hero-1',
				'minHeight'     => array( 'desktop' => array( 'custom' => '70vh' ) ),
				'verticalAlign' => 'center',
				'scheme'        => 'dark',
				'colors'        => array( 'background' => array( 'token' => 'color.heading' ) ),
				'background'    => array(
					'gradient'       => array( 'token' => 'gradient.glow' ),
					'texture'        => 'dots',
					'textureOpacity' => 0.1,
				),
				'spacing'       => array( 'padding' => $mighty_press_pad ),
			),
			array(
				array(
					'text',
					array(
						'uniqueId'   => 'p-hero-2',
						'content'    => __( 'New this season', 'mighty-press' ),
						'typography' => array( 'preset' => 'eyebrow' ),
						'colors'     => array( 'text' => array( 'token' => 'color.accent' ) ),
						'textAlign'  => array( 'desktop' => 'center' ),
					),
				),
				array(
					'heading',
					array(
						'uniqueId'   => 'p-hero-3',
						'content'    => __( 'A big promise in a few words', 'mighty-press' ),
						'level'      => 1,
						'typography' => array( 'preset' => 'display' ),
						'textAlign'  => array( 'desktop' => 'center' ),
					),
				),
				array(
					'text',
					array(
						'uniqueId'   => 'p-hero-4',
						'content'    => __( 'One or two sentences that say who this is for and why it matters. Keep it short.', 'mighty-press' ),
						'typography' => array( 'preset' => 'lead' ),
						'textAlign'  => array( 'desktop' => 'center' ),
					),
				),
				array(
					'buttons',
					array(
						'uniqueId' => 'p-hero-5',
						'justify'  => array( 'desktop' => 'center' ),
					),
					array(
						array(
							'button',
							array(
								'uniqueId' => 'p-hero-6',
								'text'     => __( 'Get started', 'mighty-press' ),
								'url'      => '#',
								'size'     => 'large',
								'icon'     => 'arrow-right',
							),
						),
						array(
							'button',
							array(
								'uniqueId' => 'p-hero-7',
								'text'     => __( 'Learn more', 'mighty-press' ),
								'url'      => '#',
								'size'     => 'large',
								'variant'  => 'outline',
							),
						),
					),
				),
			),
		),
	),
);
