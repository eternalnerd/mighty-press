<?php
/**
 * Token compiler checks. Loaded by tests/php/run.php.
 *
 * @package MightyPress
 */

use MightyPress\Tokens\Compiler;

$check( 'fluid: equal sizes are fixed', '1rem', Compiler::fluid( 1, 1 ) );
$check( 'fluid: clamp between 360px and 1280px', 'clamp(2rem, 1.6087rem + 1.7391vw, 3rem)', Compiler::fluid( 2, 3 ) );

$css = Compiler::to_css(
	array(
		'color'      => array(
			'primary' => '#123456',
			'bad'     => 'red;}body{x:y',
		),
		'font'       => array( 'body' => "'Inter', sans-serif" ),
		'size'       => array(
			'text' => array(
				'base' => array(
					'min' => 1,
					'max' => 1,
				),
			),
		),
		'textStyles' => array(
			'body' => array(
				'label'     => 'Body',
				'family'    => 'font.body',
				'size'      => 'size.text.base',
				'transform' => 'none',
				'weight'    => 'weight.missing',
			),
		),
	)
);
$check(
	'to_css: variables, unsafe value dropped, text style class',
	":root{--mighty-press-color-primary:#123456;--mighty-press-font-body:'Inter', sans-serif;--mighty-press-size-text-base:1rem;--mighty-press-text-body-family:var(--mighty-press-font-body);--mighty-press-text-body-size:var(--mighty-press-size-text-base);--mighty-press-text-body-transform:none;}:root .mighty-press-text-body{font-family:var(--mighty-press-text-body-family);font-size:var(--mighty-press-text-body-size);text-transform:var(--mighty-press-text-body-transform);}",
	$css
);

$merged = Compiler::merge(
	array(
		'color' => array(
			'primary' => '#000',
			'text'    => '#111',
		),
	),
	array(
		'color' => array(
			'primary' => '#f00',
			'evil'    => '}',
		),
		'$x'    => 'y',
	)
);
$check(
	'merge: overrides win, unsafe dropped',
	array(
		'color' => array(
			'primary' => '#f00',
			'text'    => '#111',
		),
	),
	$merged
);

$base = json_decode( file_get_contents( $root . '/tokens/base.json' ), true );
$full = Compiler::to_css( $base );
$check( 'base.json compiles with all text styles', count( $base['textStyles'] ), substr_count( $full, ':root .mighty-press-text-' ) );

// Color schemes (standard 4.5).
$schemed = array(
	'color'   => array(
		'background' => '#fff',
		'text'       => '#111',
	),
	'schemes' => array(
		'dark'  => array( 'color' => array( 'background' => '#000' ) ),
		'brand' => array(
			'label' => 'Brand',
			'color' => array( 'text' => '#f0f' ),
		),
		'bad!'  => array( 'color' => array( 'text' => '#bad' ) ),
	),
);
$light   = '--mighty-press-color-background:#fff;--mighty-press-color-text:#111;';
$dark    = '--mighty-press-color-background:#000;--mighty-press-color-text:#111;';
$check(
	'schemes: no schemes, no CSS',
	'',
	Compiler::schemes_css( array( 'color' => array( 'text' => '#111' ) ) )
);
$check(
	'schemes: system mode (classes, page attribute, no-JS media query, inverse)',
	':root .mighty-press-scheme-light{' . $light . 'color-scheme:light;}'
	. ':root .mighty-press-scheme-dark{' . $dark . 'color-scheme:dark;}'
	. ':root .mighty-press-scheme-brand{--mighty-press-color-background:#fff;--mighty-press-color-text:#f0f;}'
	. ':root[data-mighty-press-scheme=dark]{' . $dark . 'color-scheme:dark;}'
	. '@media (prefers-color-scheme:dark){:root:not([data-mighty-press-scheme]){' . $dark . 'color-scheme:dark;}}'
	. ':root:not([data-mighty-press-scheme=dark]) .mighty-press-scheme-inverse{' . $dark . 'color-scheme:dark;}'
	. ':root[data-mighty-press-scheme=dark] .mighty-press-scheme-inverse{' . $light . 'color-scheme:light;}',
	Compiler::schemes_css( $schemed, 'system' )
);
$check(
	'schemes: off mode keeps sections, inverse is dark, no page rules',
	false,
	str_contains( Compiler::schemes_css( $schemed, 'off' ), 'data-mighty-press-scheme' )
);
$check(
	'schemes: dark mode is the default without the attribute',
	true,
	str_contains( Compiler::schemes_css( $schemed, 'dark' ), ':root:not([data-mighty-press-scheme]){' . $dark )
);
$check(
	'schemes: no variables for the reserved schemes key',
	false,
	str_contains( Compiler::to_css( $schemed ), '--mighty-press-schemes-' )
);

// Font faces.
$check(
	'font_faces: valid face, variable weight range',
	'@font-face{font-family:"Geist";src:url("/f/geist.woff2") format("woff2");font-weight:100 900;font-style:normal;font-display:swap;}',
	Compiler::font_faces(
		array(
			array(
				'family' => 'Geist',
				'src'    => '/f/geist.woff2',
				'weight' => '100 900',
			),
		)
	)
);
$check(
	'font_faces: unicode range',
	'@font-face{font-family:"Inter";src:url("/f/inter-latin.woff2") format("woff2");font-weight:400;font-style:italic;font-display:swap;unicode-range:U+0000-00FF, U+0131, U+02??;}',
	Compiler::font_faces(
		array(
			array(
				'family'       => 'Inter',
				'src'          => '/f/inter-latin.woff2',
				'style'        => 'italic',
				'unicodeRange' => 'U+0000-00FF, U+0131, U+02??',
			),
			array(
				'family'       => 'Inter',
				'src'          => '/f/x.woff2',
				'unicodeRange' => 'U+0000;}body{',
			),
		)
	)
);
$check(
	'font_faces: unsafe family, src, weight, style or format are skipped',
	'',
	Compiler::font_faces(
		array(
			array(
				'family' => 'X"}body{',
				'src'    => '/a.woff2',
			),
			array(
				'family' => 'X',
				'src'    => '/a\\b.woff2',
			),
			array(
				'family' => 'X',
				'src'    => 'javascript:alert(1).woff2',
			),
			array(
				'family' => 'X',
				'src'    => '/a").woff2',
			),
			array(
				'family' => 'X',
				'src'    => '/a.woff2',
				'weight' => 'bold;',
			),
			array(
				'family' => 'X',
				'src'    => '/a.woff2',
				'style'  => 'oblique;',
			),
			array(
				'family' => 'X',
				'src'    => '/a.svg',
			),
		)
	)
);
$check(
	'to_css: font faces come first',
	0,
	strpos(
		Compiler::to_css(
			array( 'color' => array( 'a' => '#000' ) ),
			'system',
			array(
				array(
					'family' => 'G',
					'src'    => 'https://x.test/g.ttf',
				),
			)
		),
		'@font-face'
	)
);

// Block style merge, shared cases with tests/js/block-styles.test.mjs.
$cases = json_decode( file_get_contents( $root . '/tests/fixtures/block-styles.json' ), true );
foreach ( $cases['merge'] as $case ) {
	$check( 'block style merge: ' . $case['name'], $case['expected'], \MightyPress\Blocks\Block_Styles::merge( $case['style'], $case['own'] ) );
}

// Custom HTML attributes, shared cases with tests/js/html-attributes.test.mjs.
$html_case = json_decode( file_get_contents( $root . '/tests/fixtures/html-attributes.json' ), true );
$check( 'html attributes: allow-list and values', $html_case['expected'], \MightyPress\Blocks\Render::html_attributes( $html_case['input'] ) );

// Query Loop extension (standard 6.11).
$ql  = '\MightyPress\Blocks\Query_Loop';
$now = 1797328800; // 2026-12-15 10:00:00 UTC.
$check(
	'query loop: meta conditions, relative dates, invalid ones dropped',
	array(
		'post_type'  => 'event',
		'order'      => 'ASC',
		'meta_query' => array(
			'relation' => 'AND',
			array(
				'key'     => 'event_date',
				'compare' => '>=',
				'value'   => '2026-12-15',
				'type'    => 'DATE',
			),
			array(
				'key'     => 'listeners',
				'compare' => '>',
				'value'   => '100',
				'type'    => 'NUMERIC',
			),
			array(
				'key'     => 'live',
				'compare' => 'EXISTS',
			),
		),
	),
	$ql::args(
		array(
			'meta' => array(
				array(
					'key'     => 'event_date',
					'compare' => '>=',
					'value'   => 'today',
					'type'    => 'date',
				),
				array(
					'key'     => 'listeners',
					'compare' => '>',
					'value'   => '100',
					'type'    => 'NUMERIC',
				),
				array(
					'key'     => 'live',
					'compare' => 'exists',
					'value'   => 'ignored',
				),
				array(
					'key'   => '_edit_lock',
					'value' => '1',
				),
				array(
					'key'     => 'x',
					'compare' => 'REGEXP',
					'value'   => '.*',
				),
				array(
					'key'   => 'n',
					'value' => 'abc',
					'type'  => 'NUMERIC',
				),
				array(
					'key'   => 'd',
					'value' => 'next friday',
					'type'  => 'DATE',
				),
				array(
					'key'   => 'sql',
					'value' => array( 'a' ),
				),
			),
		),
		array(
			'post_type' => 'event',
			'order'     => 'ASC',
		),
		$now
	)
);
$check(
	'query loop: order by a meta field keeps posts without it',
	array(
		'order'      => 'asc',
		'orderby'    => array( 'mighty_press_order_value' => 'ASC' ),
		'meta_query' => array(
			'relation'           => 'AND',
			'mighty_press_order' => array(
				'relation'                 => 'OR',
				'mighty_press_order_value' => array(
					'key'     => 'start_time',
					'compare' => 'EXISTS',
					'type'    => 'NUMERIC',
				),
				array(
					'key'     => 'start_time',
					'compare' => 'NOT EXISTS',
				),
			),
		),
	),
	$ql::args(
		array(
			'orderByMeta' => array(
				'key'  => 'start_time',
				'type' => 'numeric',
			),
		),
		array( 'order' => 'asc' ),
		$now
	)
);
$check(
	'query loop: date range',
	array(
		'date_query' => array(
			array(
				'after'     => '2026-11-15 10:00:00',
				'before'    => '2026-12-31',
				'inclusive' => true,
			),
		),
	),
	$ql::args(
		array(
			'after'  => '-1 month',
			'before' => '2026-12-31',
			'meta'   => 'junk',
		),
		array(),
		$now
	)
);
$check( 'query loop: bad date', null, $ql::date( 'next friday; DROP', $now, 'Y-m-d' ) );
$check( 'query loop: nothing set changes nothing', array( 'posts_per_page' => 3 ), $ql::args( array(), array( 'posts_per_page' => 3 ), $now ) );

// Extension API (standard 3.5): which blocks and style maps may be registered.
$registry = \MightyPress\Blocks\Registry::class;
$example  = json_decode( file_get_contents( $root . '/examples/acme-notice/notice/style-map.json' ), true );
$check( 'extension: example add-on is valid', '', $registry::check( 'acme/notice', $example, false ) );
$check( 'extension: own block may use the prefix', '', $registry::check( 'mighty-press/heading', array( 'base' => 'mighty-press-heading' ), true ) );
$check( 'extension: reserved namespace', true, '' !== $registry::check( 'mighty-press/notice', $example, false ) );
$check( 'extension: reserved class prefix', true, '' !== $registry::check( 'acme/notice', array( 'base' => 'mighty-press-notice' ), false ) );
$check( 'extension: base required', true, '' !== $registry::check( 'acme/notice', array( 'rules' => array() ), false ) );
$check( 'extension: base must be a class name', true, '' !== $registry::check( 'acme/notice', array( 'base' => 'Acme Notice' ), false ) );
$check( 'extension: rules must be a list', true, '' !== $registry::check( 'acme/notice', array( 'base' => 'acme-notice', 'rules' => 'x' ), false ) );
$check( 'extension: bad block name', true, '' !== $registry::check( 'notice', $example, false ) );
$check( 'extension: no map', true, '' !== $registry::check( 'acme/notice', null, false ) );
foreach ( glob( $root . '/schema/blocks/*.json' ) as $file ) {
	$check( 'extension: own map ' . basename( $file ), '', $registry::check( 'mighty-press/' . basename( $file, '.json' ), json_decode( file_get_contents( $file ), true ), true ) );
}

// Conditional visibility (standard 6.12).
$cond = \MightyPress\Blocks\Conditions::class;
$utc  = new DateTimeZone( 'UTC' );
$ctx  = array(
	'now'      => $now, // 2026-12-15 10:00 UTC.
	'timezone' => $utc,
	'preset'   => 'night',
	'loggedIn' => false,
	'option'   => static fn( $key ) => array( 'on_air' => true, 'off' => false )[ $key ] ?? null,
);
$check( 'conditions: none', true, $cond::passes( array(), $ctx ) );
$check( 'conditions: from today', true, $cond::passes( array( 'from' => '2026-12-15' ), $ctx ) );
$check( 'conditions: from later today', false, $cond::passes( array( 'from' => '2026-12-15T11:00' ), $ctx ) );
$check( 'conditions: until today (whole day)', true, $cond::passes( array( 'until' => '2026-12-15' ), $ctx ) );
$check( 'conditions: until earlier today', false, $cond::passes( array( 'until' => '2026-12-15T09:59' ), $ctx ) );
$check( 'conditions: until this minute', true, $cond::passes( array( 'until' => '2026-12-15T10:00' ), $ctx ) );
$check( 'conditions: site time zone (11:00 Berlin is 10:00 UTC)', true, $cond::passes( array( 'from' => '2026-12-15T11:00' ), array( 'timezone' => new DateTimeZone( 'Europe/Berlin' ) ) + $ctx ) );
$check( 'conditions: bad date ignored', true, $cond::passes( array( 'from' => '2099-13-45', 'until' => 'tomorrow' ), $ctx ) );
$check( 'conditions: preset in list', true, $cond::passes( array( 'presets' => array( 'day', 'night' ) ), $ctx ) );
$check( 'conditions: preset not in list', false, $cond::passes( array( 'presets' => array( 'day' ) ), $ctx ) );
$check( 'conditions: logged in only', false, $cond::passes( array( 'user' => 'in' ), $ctx ) );
$check( 'conditions: logged out only', true, $cond::passes( array( 'user' => 'out' ), $ctx ) );
$check( 'conditions: switch on', true, $cond::passes( array( 'option' => 'on_air' ), $ctx ) );
$check( 'conditions: switch off required', false, $cond::passes( array( 'option' => '!on_air' ), $ctx ) );
$check( 'conditions: switch is off', false, $cond::passes( array( 'option' => 'off' ), $ctx ) );
$check( 'conditions: unknown switch ignored', true, $cond::passes( array( 'option' => 'nope' ), $ctx ) );
$check( 'conditions: all must hold', false, $cond::passes( array( 'from' => '2026-12-01', 'user' => 'in' ), $ctx ) );
$check(
	'query loop: match any',
	array( array( 'relation' => 'OR', array( 'key' => 'genre', 'compare' => '=', 'value' => 'jazz', 'type' => 'CHAR' ), array( 'key' => 'genre', 'compare' => '=', 'value' => 'soul', 'type' => 'CHAR' ) ) ),
	array_slice( $ql::args( array( 'match' => 'any', 'meta' => array( array( 'key' => 'genre', 'value' => 'jazz' ), array( 'key' => 'genre', 'value' => 'soul' ) ) ), array(), $now )['meta_query'], 1 )
);
$check(
	'query loop: featured flag',
	array( 'relation' => 'AND', array( 'key' => 'mighty_press_featured', 'value' => '1' ) ),
	$ql::args( array( 'featured' => true ), array(), $now )['meta_query']
);
$check( 'query loop: featured from REST ("true")', true, isset( $ql::args( array( 'featured' => 'true' ), array(), $now )['meta_query'] ) );
$check( 'query loop: featured must be true', false, isset( $ql::args( array( 'featured' => 'yes' ), array(), $now )['meta_query'] ) );

// Background state classes (standard 6.7, 6.16).
$bg = static fn( array $background ): string => \MightyPress\Blocks\Render::background_classes( array( 'background' => $background ) );
$check( 'background: custom texture needs an image', '', $bg( array( 'texture' => 'custom' ) ) );
$check( 'background: custom texture with an image', 'has-texture has-texture-custom', $bg( array( 'texture' => 'custom', 'textureImage' => array( 'url' => 'https://example.com/t.png' ) ) ) );
$check( 'background: unknown texture ignored', '', $bg( array( 'texture' => 'stripes' ) ) );
$check( 'background: parallax needs an image', '', $bg( array( 'parallax' => true ) ) );
$check( 'background: parallax', 'has-parallax', $bg( array( 'parallax' => true, 'image' => array( 'url' => 'x.jpg' ) ) ) );
$check( 'background: fixed wins over parallax', 'has-fixed-background', $bg( array( 'parallax' => true, 'fixed' => true, 'image' => array( 'url' => 'x.jpg' ) ) ) );

// Query Loop: filter by taxonomy-term meta (clause only; lookup needs WordPress).
$check(
	'query loop: term meta clause',
	array(
		'taxonomy' => 'genre',
		'clause'   => array(
			'key'     => 'tier',
			'compare' => '>=',
			'value'   => '2',
			'type'    => 'NUMERIC',
		),
	),
	MightyPress\Blocks\Query_Loop::term_meta_clause(
		array(
			'termMeta' => array(
				'taxonomy' => 'genre',
				'key'      => 'tier',
				'compare'  => '>=',
				'value'    => '2',
				'type'     => 'numeric',
			),
		),
		0
	)
);
$check(
	'query loop: term meta needs a valid taxonomy and condition',
	array( null, null, null ),
	array(
		MightyPress\Blocks\Query_Loop::term_meta_clause( array(), 0 ),
		MightyPress\Blocks\Query_Loop::term_meta_clause(
			array(
				'termMeta' => array(
					'taxonomy' => 'Genre; DROP',
					'key'      => 'tier',
				),
			),
			0
		),
		MightyPress\Blocks\Query_Loop::term_meta_clause(
			array(
				'termMeta' => array(
					'taxonomy' => 'genre',
					'key'      => '_private',
				),
			),
			0
		),
	)
);
