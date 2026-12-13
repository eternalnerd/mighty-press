<?php
/**
 * Self-hosted updates from GitHub releases (standard 8.6).
 *
 * WordPress asks `update_plugins_{hostname}` for plugins whose header has
 * `Update URI: https://github.com/{owner}/{repo}`. This answers from the
 * repository's releases: the newest release whose tag (v1.2.3) is newer than
 * the installed version and that has a `mighty-press.zip` asset. Private
 * repositories need a token (read access to contents) in wp-config.php:
 *
 *   define( 'MIGHTY_PRESS_GITHUB_TOKEN', 'github_pat_…' );
 *
 * Optional: `MIGHTY_PRESS_UPDATE_REPO` ("owner/repo", default from the
 * Update URI header) and `MIGHTY_PRESS_UPDATE_PRERELEASES` (default: only
 * when the installed version is itself a pre-release).
 *
 * @package MightyPress
 */

namespace MightyPress;

defined( 'ABSPATH' ) || exit;

/**
 * GitHub release update checker.
 */
final class Updater {

	/** Release asset WordPress installs. */
	public const ASSET = 'mighty-press.zip';

	/** Cached lookup (site transient). */
	private const CACHE = 'mighty_press_update';

	/** How long a lookup is reused. */
	private const TTL = 6 * HOUR_IN_SECONDS;

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		add_filter( 'update_plugins_github.com', array( self::class, 'check' ), 10, 3 );
		add_filter( 'http_request_args', array( self::class, 'authorize_download' ), 10, 2 );
		add_action( 'upgrader_process_complete', array( self::class, 'flush' ) );
	}

	/**
	 * `update_plugins_github.com`: update data for this plugin, or false.
	 *
	 * @param array|false $update      Data from an earlier filter.
	 * @param array       $plugin_data Plugin headers.
	 * @param string      $plugin_file Plugin basename.
	 * @return array|false
	 */
	public static function check( $update, $plugin_data, $plugin_file ) {
		if ( plugin_basename( MIGHTY_PRESS_FILE ) !== $plugin_file ) {
			return $update;
		}
		$repo = self::repo( (string) ( $plugin_data['UpdateURI'] ?? '' ) );
		if ( null === $repo ) {
			return $update;
		}
		$release = self::latest( $repo );
		if ( ! $release ) {
			return $update;
		}
		return array(
			'id'           => 'https://github.com/' . $repo,
			'slug'         => 'mighty-press',
			'version'      => $release['version'],
			'url'          => $release['url'],
			'package'      => $release['package'],
			'requires_php' => '8.1',
		);
	}

	/**
	 * The repository as "owner/repo": the constant, else the Update URI.
	 *
	 * @param string $update_uri Update URI header.
	 */
	public static function repo( string $update_uri ): ?string {
		$repo = defined( 'MIGHTY_PRESS_UPDATE_REPO' ) ? (string) MIGHTY_PRESS_UPDATE_REPO : '';
		if ( '' === $repo && preg_match( '#^https://github\.com/([^/]+/[^/]+?)/?$#', $update_uri, $m ) ) {
			$repo = $m[1];
		}
		return 1 === preg_match( '#^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$#', $repo ) ? $repo : null;
	}

	/**
	 * Newest usable release, cached.
	 *
	 * @param string $repo "owner/repo".
	 * @return array{version: string, url: string, package: string}|null
	 */
	private static function latest( string $repo ): ?array {
		$cached = get_site_transient( self::CACHE );
		if ( is_array( $cached ) && ( $cached['repo'] ?? '' ) === $repo ) {
			return is_array( $cached['release'] ) ? $cached['release'] : null;
		}
		$response = wp_remote_get(
			'https://api.github.com/repos/' . $repo . '/releases?per_page=20',
			array(
				'timeout' => 10,
				'headers' => self::headers( 'application/vnd.github+json' ),
			)
		);
		$releases = 200 === wp_remote_retrieve_response_code( $response )
			? json_decode( (string) wp_remote_retrieve_body( $response ), true )
			: null;
		$release  = is_array( $releases ) ? self::pick( $releases, MIGHTY_PRESS_VERSION, self::prereleases() ) : null;
		// Failures are cached too (shorter), so a broken token doesn't slow every admin page.
		set_site_transient(
			self::CACHE,
			array(
				'repo'    => $repo,
				'release' => $release ?? false,
			),
			is_array( $releases ) ? self::TTL : HOUR_IN_SECONDS
		);
		return $release;
	}

	/**
	 * Whether pre-releases count as updates.
	 */
	private static function prereleases(): bool {
		return defined( 'MIGHTY_PRESS_UPDATE_PRERELEASES' )
			? (bool) MIGHTY_PRESS_UPDATE_PRERELEASES
			: str_contains( MIGHTY_PRESS_VERSION, '-' );
	}

	/**
	 * Choose the newest release newer than `$current`. Pure: no WordPress calls.
	 *
	 * @param array  $releases    GitHub API releases.
	 * @param string $current     Installed version.
	 * @param bool   $prereleases Include pre-releases.
	 * @return array{version: string, url: string, package: string}|null
	 */
	public static function pick( array $releases, string $current, bool $prereleases ): ?array {
		$best = null;
		foreach ( $releases as $release ) {
			if ( ! is_array( $release ) || ! empty( $release['draft'] ) || ( ! $prereleases && ! empty( $release['prerelease'] ) ) ) {
				continue;
			}
			$version = ltrim( (string) ( $release['tag_name'] ?? '' ), 'vV' );
			if ( 1 !== preg_match( '/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/', $version ) || version_compare( $version, $current, '<=' ) ) {
				continue;
			}
			if ( $best && version_compare( $version, $best['version'], '<=' ) ) {
				continue;
			}
			foreach ( (array) ( $release['assets'] ?? array() ) as $asset ) {
				if ( is_array( $asset ) && self::ASSET === ( $asset['name'] ?? '' ) && preg_match( '#^https://api\.github\.com/repos/[^\s"]+/releases/assets/\d+$#', (string) ( $asset['url'] ?? '' ) ) ) {
					$best = array(
						'version' => $version,
						'url'     => (string) ( $release['html_url'] ?? '' ),
						// The API URL works for private repositories (with the token).
						'package' => (string) $asset['url'],
					);
					break;
				}
			}
		}
		return $best;
	}

	/**
	 * `http_request_args`: send the token and ask for the file itself when
	 * WordPress downloads a release asset from this repository.
	 *
	 * @param array  $args Request args.
	 * @param string $url  Request URL.
	 */
	public static function authorize_download( $args, $url ) {
		// Cheap test first: this runs for every HTTP request.
		if ( ! is_string( $url ) || ! str_starts_with( $url, 'https://api.github.com/repos/' ) || ! str_contains( $url, '/releases/assets/' ) ) {
			return $args;
		}
		$repo = self::repo( (string) ( get_file_data( MIGHTY_PRESS_FILE, array( 'uri' => 'Update URI' ) )['uri'] ?? '' ) );
		if ( null === $repo || ! str_starts_with( $url, 'https://api.github.com/repos/' . $repo . '/releases/assets/' ) ) {
			return $args;
		}
		$args['headers'] = array_merge( (array) ( $args['headers'] ?? array() ), self::headers( 'application/octet-stream' ) );
		return $args;
	}

	/**
	 * API headers, with the token when one is set.
	 *
	 * @param string $accept Accept header.
	 */
	private static function headers( string $accept ): array {
		$headers = array(
			'Accept'               => $accept,
			'X-GitHub-Api-Version' => '2022-11-28',
		);
		if ( defined( 'MIGHTY_PRESS_GITHUB_TOKEN' ) && '' !== (string) MIGHTY_PRESS_GITHUB_TOKEN ) {
			$headers['Authorization'] = 'Bearer ' . MIGHTY_PRESS_GITHUB_TOKEN;
		}
		return $headers;
	}

	/**
	 * Forget the cached lookup (after an update, or from the settings page).
	 */
	public static function flush(): void {
		delete_site_transient( self::CACHE );
	}
}
