<?php
/**
 * Pattern: site header.
 *
 * @package MightyPress
 */

defined( 'ABSPATH' ) || exit;

return array(
	'title'       => __( 'Sticky header', 'mighty-press' ),
	'description' => __( 'Logo and site title, the site navigation and a dark mode toggle, sticking to the top with a blurred background.', 'mighty-press' ),
	'keywords'    => array( 'header', 'navigation', 'menu', 'logo' ),
	'categories'  => array( 'header' ),
	'blockTypes'  => array( 'core/template-part/header' ),
	'blocks'      => array(
		array(
			'section',
			array(
				'uniqueId'     => 'p-head-1',
				'tagName'      => 'header',
				'sticky'       => array( 'desktop' => 'on' ),
				'backdropBlur' => 12,
				'colors'       => array(
					'background' => array(
						'token' => 'color.background',
						'alpha' => 85,
					),
				),
				'spacing'      => array(
					'padding' => array(
						'desktop' => array(
							'top'    => array( 'token' => 'space.3' ),
							'bottom' => array( 'token' => 'space.3' ),
						),
					),
				),
				'border'       => array(
					'width' => array( 'custom' => '0 0 1px' ),
					'style' => 'solid',
					'color' => array( 'token' => 'color.border' ),
				),
			),
			array(
				array(
					'row',
					array(
						'uniqueId'      => 'p-head-2',
						'columns'       => 2,
						'layout'        => array(
							'desktop' => '1-2',
							'mobile'  => 'equal',
						),
						'verticalAlign' => 'center',
					),
					array(
						array(
							'column',
							array( 'uniqueId' => 'p-head-3' ),
							array( array( 'brand', array( 'uniqueId' => 'p-head-4' ) ) ),
						),
						array(
							'column',
							array( 'uniqueId' => 'p-head-5' ),
							array(
								array(
									'core/navigation',
									array(
										'overlayMenu' => 'mobile',
										'layout'      => array(
											'type'           => 'flex',
											'justifyContent' => 'right',
										),
									),
								),
								array( 'scheme-toggle', array( 'uniqueId' => 'p-head-6' ) ),
							),
						),
					),
				),
			),
		),
	),
);
