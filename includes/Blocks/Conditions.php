<?php
/**
 * Conditional visibility (standard 6.12): render a block only when its
 * conditions hold.
 *
 * @package MightyPress
 */

namespace MightyPress\Blocks;

use MightyPress\Tokens\Store;

/**
 * Evaluates `visibility.conditions` on every MightyPress-powered block before
 * it renders. Conditions are checked on the server, so a hidden block sends no
 * markup at all; full-page caches keep whatever they cached.
 */
final class Conditions {

	/** `from` / `until`: a day or a day and time, site time zone. */
	public const DATE_PATTERN = '/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?$/';

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		add_filter( 'pre_render_block', array( self::class, 'pre_render' ), 10, 2 );
	}

	/**
	 * `pre_render_block`: '' (render nothing) when a condition fails.
	 *
	 * @param string|null $pre    Earlier short-circuit value.
	 * @param array       $parsed Parsed block.
	 * @return string|null
	 */
	public static function pre_render( $pre, array $parsed ) {
		$conditions = $parsed['attrs']['visibility']['conditions'] ?? null;
		if ( null !== $pre || ! is_array( $conditions ) || ! Registry::has( (string) ( $parsed['blockName'] ?? '' ) ) ) {
			return $pre;
		}
		$context = array(
			'now'      => time(),
			'timezone' => wp_timezone(),
			'preset'   => Store::active_preset(),
			'loggedIn' => is_user_logged_in(),
			'option'   => array( self::class, 'option' ),
		);
		return self::passes( $conditions, $context ) ? null : '';
	}

	/**
	 * Whether every set condition holds. Unknown or malformed conditions are
	 * ignored (they never hide a block).
	 *
	 * @param array $conditions { from, until, presets: string[], user: in|out, option }.
	 * @param array $context    { now: int, timezone: DateTimeZone, preset: string, loggedIn: bool, option: callable( string ): ?bool }.
	 */
	public static function passes( array $conditions, array $context ): bool {
		$from = self::time( $conditions['from'] ?? null, $context['timezone'], false );
		if ( null !== $from && $context['now'] < $from ) {
			return false;
		}
		$until = self::time( $conditions['until'] ?? null, $context['timezone'], true );
		if ( null !== $until && $context['now'] > $until ) {
			return false;
		}
		$presets = $conditions['presets'] ?? null;
		if ( is_array( $presets ) && $presets && ! in_array( $context['preset'], array_map( 'strval', $presets ), true ) ) {
			return false;
		}
		$user = $conditions['user'] ?? null;
		if ( ( 'in' === $user && ! $context['loggedIn'] ) || ( 'out' === $user && $context['loggedIn'] ) ) {
			return false;
		}
		$option = $conditions['option'] ?? null;
		if ( is_string( $option ) && '' !== $option ) {
			$negate = str_starts_with( $option, '!' );
			$value  = ( $context['option'] )( ltrim( $option, '!' ) );
			if ( null !== $value && $value === $negate ) {
				return false;
			}
		}
		return true;
	}

	/**
	 * A date condition as a timestamp. A whole day means its start (`from`) or end (`until`).
	 *
	 * @param mixed         $value    `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM`.
	 * @param \DateTimeZone $timezone Site time zone.
	 * @param bool          $end      Use the end of a whole day.
	 */
	public static function time( $value, \DateTimeZone $timezone, bool $end ): ?int {
		if ( ! is_string( $value ) || ! preg_match( self::DATE_PATTERN, $value ) ) {
			return null;
		}
		$whole = 10 === strlen( $value );
		$date  = \DateTimeImmutable::createFromFormat( $whole ? '!Y-m-d' : '!Y-m-d\TH:i', $value, $timezone );
		if ( ! $date || $date->format( $whole ? 'Y-m-d' : 'Y-m-d\TH:i' ) !== $value ) {
			return null;
		}
		return $date->getTimestamp() + ( $whole && $end ? DAY_IN_SECONDS - 1 : ( $end ? 59 : 0 ) );
	}

	/**
	 * Switches add-ons offer for the "Only when" condition: key => { label, callback }.
	 * Filter: `mighty_press_visibility_options`.
	 */
	public static function options(): array {
		$out = array();
		foreach ( (array) apply_filters( 'mighty_press_visibility_options', array() ) as $key => $option ) {
			if ( is_string( $key ) && preg_match( '/^[a-z0-9_-]+$/', $key ) && is_array( $option ) && is_callable( $option['callback'] ?? null ) ) {
				$out[ $key ] = array(
					'label'    => (string) ( $option['label'] ?? $key ),
					'callback' => $option['callback'],
				);
			}
		}
		return $out;
	}

	/**
	 * Value of a registered switch, or null if unknown.
	 *
	 * @param string $key Switch key.
	 */
	public static function option( string $key ): ?bool {
		$option = self::options()[ $key ] ?? null;
		return $option ? (bool) call_user_func( $option['callback'] ) : null;
	}

	/**
	 * Editor data: switch labels and preset labels.
	 */
	public static function editor_data(): array {
		return array(
			'options' => array_map( static fn( $o ) => $o['label'], self::options() ),
			'presets' => array_map( static fn( $p ) => (string) ( $p['label'] ?? '' ), Store::presets() ),
		);
	}
}
