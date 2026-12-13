<?php
/**
 * Update checker: choosing a GitHub release (no network).
 *
 * @package MightyPress
 */

defined( 'ABSPATH' ) || define( 'ABSPATH', __DIR__ . '/' );
defined( 'HOUR_IN_SECONDS' ) || define( 'HOUR_IN_SECONDS', 3600 );
require_once __DIR__ . '/../../includes/Updater.php';

use MightyPress\Updater;

$mighty_press_asset    = static fn( int $id, string $name = 'mighty-press.zip' ) => array(
	'name' => $name,
	'url'  => 'https://api.github.com/repos/acme/mp/releases/assets/' . $id,
);
$mighty_press_releases = array(
	array(
		'tag_name'   => 'v0.2.0-beta.1',
		'prerelease' => true,
		'html_url'   => 'https://github.com/acme/mp/releases/tag/v0.2.0-beta.1',
		'assets'     => array( $mighty_press_asset( 3 ) ),
	),
	array(
		'tag_name' => 'v0.1.1',
		'html_url' => 'https://github.com/acme/mp/releases/tag/v0.1.1',
		'assets'   => array( $mighty_press_asset( 9, 'source.zip' ), $mighty_press_asset( 2 ) ),
	),
	array(
		'tag_name' => 'v0.3.0',
		'draft'    => true,
		'assets'   => array( $mighty_press_asset( 4 ) ),
	),
	array(
		'tag_name' => 'v0.4.0',
		'assets'   => array( $mighty_press_asset( 5, 'other.zip' ) ),
	),
	array(
		'tag_name' => 'nightly',
		'assets'   => array( $mighty_press_asset( 6 ) ),
	),
);

$check(
	'updater: newest stable release with the zip asset',
	array(
		'version' => '0.1.1',
		'url'     => 'https://github.com/acme/mp/releases/tag/v0.1.1',
		'package' => 'https://api.github.com/repos/acme/mp/releases/assets/2',
	),
	Updater::pick( $mighty_press_releases, '0.1.0', false )
);
$check(
	'updater: pre-releases when allowed (alpha installed)',
	'0.2.0-beta.1',
	Updater::pick( $mighty_press_releases, '0.1.0-alpha.4', true )['version'] ?? null
);
$check(
	'updater: nothing newer',
	null,
	Updater::pick( $mighty_press_releases, '0.2.0', true )
);
$check(
	'updater: repository from the Update URI',
	array( 'eternalnerd/mighty-press', null, null ),
	array(
		Updater::repo( 'https://github.com/eternalnerd/mighty-press' ),
		Updater::repo( 'https://example.com/x/y' ),
		Updater::repo( '' ),
	)
);
