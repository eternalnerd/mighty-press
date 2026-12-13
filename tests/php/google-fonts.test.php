<?php
/**
 * Google Fonts importer: URL building and stylesheet parsing (no network).
 *
 * @package MightyPress
 */

defined( 'ABSPATH' ) || define( 'ABSPATH', __DIR__ . '/' );
require_once __DIR__ . '/../../includes/Tokens/Google_Fonts.php';

use MightyPress\Tokens\Google_Fonts;

$check(
	'google fonts: weight list, sorted',
	'https://fonts.googleapis.com/css2?family=Open%20Sans:wght@400;700&display=swap',
	Google_Fonts::css_url( 'Open Sans', '700, 400', false )
);
$check(
	'google fonts: italics and a variable range',
	'https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,100..900;1,100..900&display=swap',
	Google_Fonts::css_url( 'Inter', '100..900', true )
);
$check(
	'google fonts: invalid family or weights',
	array( null, null, null ),
	array(
		Google_Fonts::css_url( 'Inter&x=1', '400', false ),
		Google_Fonts::css_url( 'Inter', '450', false ),
		Google_Fonts::css_url( 'Inter', '900..100', false ),
	)
);

$sample = "/* latin-ext */\n@font-face {\n  font-family: 'Inter';\n  font-style: normal;\n  font-weight: 400;\n  src: url(https://fonts.gstatic.com/s/inter/v1/a.woff2) format('woff2');\n  unicode-range: U+0100-02BA;\n}\n"
	. "/* latin */\n@font-face {\n  font-family: 'Inter';\n  font-style: normal;\n  font-weight: 400;\n  src: url(https://fonts.gstatic.com/s/inter/v1/b.woff2) format('woff2');\n  unicode-range: U+0000-00FF;\n}\n"
	. "/* latin */\n@font-face {\n  font-family: 'Inter';\n  font-style: normal;\n  font-weight: 700;\n  src: url(https://fonts.gstatic.com/s/inter/v1/b.woff2) format('woff2');\n  unicode-range: U+0000-00FF;\n}\n"
	. "/* latin */\n@font-face {\n  font-family: 'Evil';\n  font-style: normal;\n  font-weight: 400;\n  src: url(https://evil.example/x.woff2) format('woff2');\n}\n";
$check(
	'google fonts: parse keeps gstatic files and merges one file into a weight range',
	array(
		array(
			'subset'       => 'latin-ext',
			'style'        => 'normal',
			'weight'       => '400',
			'url'          => 'https://fonts.gstatic.com/s/inter/v1/a.woff2',
			'unicodeRange' => 'U+0100-02BA',
		),
		array(
			'subset'       => 'latin',
			'style'        => 'normal',
			'weight'       => '400 700',
			'url'          => 'https://fonts.gstatic.com/s/inter/v1/b.woff2',
			'unicodeRange' => 'U+0000-00FF',
		),
	),
	Google_Fonts::parse( $sample )
);
