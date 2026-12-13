<?php
/**
 * Pattern: FAQ.
 *
 * @package MightyPress
 */

defined( 'ABSPATH' ) || exit;

$mighty_press_qa = static function ( int $n, string $question, string $answer ): array {
	return array(
		'accordion-item',
		array(
			'uniqueId' => 'p-faq-q' . $n,
			'title'    => $question,
		),
		array(
			array(
				'text',
				array(
					'uniqueId' => 'p-faq-a' . $n,
					'content'  => $answer,
				),
			),
		),
	);
};

return array(
	'title'       => __( 'FAQ', 'mighty-press' ),
	'description' => __( 'Frequently asked questions that open one at a time, with FAQ data for search engines.', 'mighty-press' ),
	'keywords'    => array( 'faq', 'questions', 'accordion', 'help' ),
	'categories'  => array( 'text' ),
	'blocks'      => array(
		array(
			'section',
			array(
				'uniqueId'   => 'p-faq-1',
				'innerWidth' => array( 'desktop' => array( 'custom' => '48rem' ) ),
			),
			array(
				array(
					'heading',
					array(
						'uniqueId'  => 'p-faq-2',
						'content'   => __( 'Frequently asked questions', 'mighty-press' ),
						'level'     => 2,
						'textAlign' => array( 'desktop' => 'center' ),
					),
				),
				array(
					'accordion',
					array(
						'uniqueId'  => 'p-faq-3',
						'single'    => true,
						'faqSchema' => true,
					),
					array(
						$mighty_press_qa( 1, __( 'How does it work?', 'mighty-press' ), __( 'Answer the question in two or three sentences.', 'mighty-press' ) ),
						$mighty_press_qa( 2, __( 'What does it cost?', 'mighty-press' ), __( 'Say what is included, and where to find prices.', 'mighty-press' ) ),
						$mighty_press_qa( 3, __( 'How do I get in touch?', 'mighty-press' ), __( 'Give the best way to reach you and when you answer.', 'mighty-press' ) ),
					),
				),
			),
		),
	),
);
