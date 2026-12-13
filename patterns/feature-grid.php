<?php
/**
 * Pattern: feature grid.
 *
 * @package MightyPress
 */

defined( 'ABSPATH' ) || exit;

$mighty_press_feature = static function ( int $n, string $icon, string $title, string $text ): array {
	return array(
		'column',
		array(
			'uniqueId' => 'p-feat-c' . $n,
			'spacing'  => array(
				'padding' => array(
					'desktop' => array(
						'top'    => array( 'token' => 'space.6' ),
						'right'  => array( 'token' => 'space.6' ),
						'bottom' => array( 'token' => 'space.6' ),
						'left'   => array( 'token' => 'space.6' ),
						'linked' => true,
					),
				),
			),
			'colors'   => array( 'background' => array( 'token' => 'color.surface' ) ),
			'border'   => array(
				'radius' => array(
					'desktop' => array(
						'top'    => array( 'token' => 'radius.lg' ),
						'right'  => array( 'token' => 'radius.lg' ),
						'bottom' => array( 'token' => 'radius.lg' ),
						'left'   => array( 'token' => 'radius.lg' ),
					),
				),
			),
		),
		array(
			array(
				'icon',
				array(
					'uniqueId' => 'p-feat-i' . $n,
					'icon'     => $icon,
					'size'     => 32,
					'shape'    => 'circle',
				),
			),
			array(
				'heading',
				array(
					'uniqueId' => 'p-feat-h' . $n,
					'content'  => $title,
					'level'    => 3,
				),
			),
			array(
				'text',
				array(
					'uniqueId' => 'p-feat-t' . $n,
					'content'  => $text,
				),
			),
		),
	);
};

return array(
	'title'       => __( 'Feature grid', 'mighty-press' ),
	'description' => __( 'A heading and three features with icons, two per row on tablets and stacked on phones.', 'mighty-press' ),
	'keywords'    => array( 'features', 'services', 'grid', 'icons' ),
	'categories'  => array( 'columns' ),
	'blocks'      => array(
		array(
			'section',
			array( 'uniqueId' => 'p-feat-1' ),
			array(
				array(
					'heading',
					array(
						'uniqueId'  => 'p-feat-2',
						'content'   => __( 'Why people choose us', 'mighty-press' ),
						'level'     => 2,
						'textAlign' => array( 'desktop' => 'center' ),
					),
				),
				array(
					'row',
					array(
						'uniqueId' => 'p-feat-3',
						'columns'  => 3,
						'layout'   => array(
							'desktop' => 'equal',
							'tablet'  => 'two',
							'mobile'  => 'stack',
						),
					),
					array(
						$mighty_press_feature( 1, 'star-filled', __( 'Quality', 'mighty-press' ), __( 'Say what makes this one stand out, in a sentence or two.', 'mighty-press' ) ),
						$mighty_press_feature( 2, 'people', __( 'People', 'mighty-press' ), __( 'Who is behind it, and why visitors can trust them.', 'mighty-press' ) ),
						$mighty_press_feature( 3, 'check', __( 'Simple', 'mighty-press' ), __( 'How easy it is to get started, step by step.', 'mighty-press' ) ),
					),
				),
			),
		),
	),
);
