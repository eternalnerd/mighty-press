<?php
/**
 * Accordion front-end markup (standard 6.14). Items are native <details>, so
 * no script is needed; "one open at a time" uses the details `name` attribute.
 *
 * @package MightyPress
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Rendered items.
 * @var WP_Block $block      Block instance.
 */

use MightyPress\Blocks\Render;

$mighty_press_schema = '';
if ( ! empty( $attributes['faqSchema'] ) ) {
	$mighty_press_questions = array();
	foreach ( $block->inner_blocks as $mighty_press_item ) {
		$mighty_press_question = trim( wp_strip_all_tags( (string) ( $mighty_press_item->attributes['title'] ?? '' ) ) );
		$mighty_press_answer   = '';
		foreach ( $mighty_press_item->inner_blocks as $mighty_press_inner ) {
			$mighty_press_answer .= $mighty_press_inner->render();
		}
		$mighty_press_answer = trim( wp_strip_all_tags( $mighty_press_answer ) );
		if ( '' !== $mighty_press_question && '' !== $mighty_press_answer ) {
			$mighty_press_questions[] = array(
				'@type'          => 'Question',
				'name'           => $mighty_press_question,
				'acceptedAnswer' => array(
					'@type' => 'Answer',
					'text'  => $mighty_press_answer,
				),
			);
		}
	}
	if ( $mighty_press_questions ) {
		$mighty_press_schema = '<script type="application/ld+json">' . wp_json_encode(
			array(
				'@context'   => 'https://schema.org',
				'@type'      => 'FAQPage',
				'mainEntity' => $mighty_press_questions,
			),
			JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE
		) . '</script>';
	}
}

$mighty_press_icon = Render::tag( $attributes['iconStyle'] ?? '', array( 'chevron', 'plus', 'none' ), 'chevron' );

printf(
	'<div %1$s>%2$s</div>%3$s',
	Render::wrapper( 'accordion', $attributes, array( 'class' => 'is-icon-' . $mighty_press_icon ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$content, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered inner blocks.
	$mighty_press_schema // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- JSON with HTML characters hex-escaped.
);
