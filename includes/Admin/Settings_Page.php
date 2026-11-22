<?php
/**
 * Settings > MightyPress: site token overrides, import/export, reset.
 *
 * @package MightyPress
 */

namespace MightyPress\Admin;

use MightyPress\Tokens\Store;

/**
 * Admin page for this site's design token overrides (design standard 4.4).
 */
final class Settings_Page {

	public const SLUG = 'mighty-press';

	private const CAPABILITY = 'manage_options';

	/**
	 * Simple fields shown as inputs: category => keys (null = all keys).
	 */
	private const FIELDS = array(
		'color' => null,
		'font'  => null,
		'width' => array( 'content', 'wide' ),
	);

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		add_action( 'admin_menu', array( self::class, 'menu' ) );
		add_action( 'admin_post_mighty_press_save', array( self::class, 'handle_save' ) );
		add_action( 'admin_post_mighty_press_save_json', array( self::class, 'handle_save_json' ) );
		add_action( 'admin_post_mighty_press_import', array( self::class, 'handle_import' ) );
		add_action( 'admin_post_mighty_press_export', array( self::class, 'handle_export' ) );
		add_action( 'admin_post_mighty_press_reset', array( self::class, 'handle_reset' ) );
		add_filter( 'plugin_action_links_' . plugin_basename( MIGHTY_PRESS_FILE ), array( self::class, 'action_link' ) );
	}

	/**
	 * Add the menu item.
	 */
	public static function menu(): void {
		$hook = add_options_page(
			__( 'MightyPress', 'mighty-press' ),
			__( 'MightyPress', 'mighty-press' ),
			self::CAPABILITY,
			self::SLUG,
			array( self::class, 'render' )
		);
		add_action( 'admin_print_styles-' . $hook, array( self::class, 'styles' ) );
	}

	/**
	 * "Settings" link on the Plugins screen.
	 *
	 * @param array $links Links.
	 */
	public static function action_link( array $links ): array {
		array_unshift( $links, '<a href="' . esc_url( self::url() ) . '">' . esc_html__( 'Settings', 'mighty-press' ) . '</a>' );
		return $links;
	}

	/**
	 * Token CSS (for the preview) and page styles.
	 */
	public static function styles(): void {
		$sheet = Store::stylesheet();
		if ( isset( $sheet['url'] ) ) {
			wp_enqueue_style( 'mighty-press-tokens', $sheet['url'], array(), $sheet['version'] );
		} else {
			wp_register_style( 'mighty-press-tokens', false, array(), $sheet['version'] );
			wp_add_inline_style( 'mighty-press-tokens', $sheet['inline'] );
			wp_enqueue_style( 'mighty-press-tokens' );
		}
		wp_add_inline_style(
			'mighty-press-tokens',
			'.mighty-press-settings .mp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px 24px;max-width:1100px}'
			. '.mighty-press-settings .mp-field{display:flex;align-items:center;gap:8px}'
			. '.mighty-press-settings .mp-field label{flex:0 0 120px;font-weight:500}'
			. '.mighty-press-settings .mp-field input[type=text]{flex:1;min-width:0}'
			. '.mighty-press-settings .mp-field input[type=color]{flex:0 0 36px;width:36px;height:30px;padding:2px;border:1px solid #8c8f94;border-radius:4px;background:#fff;cursor:pointer}'
			. '.mighty-press-settings .mp-field.is-changed label::after{content:"";display:inline-block;width:6px;height:6px;margin-left:6px;border-radius:50%;background:#3858e9;vertical-align:middle}'
			. '.mighty-press-settings .mp-preview{max-width:1100px;margin:16px 0;padding:24px;border:1px solid #dcdcde;background:var(--mighty-press-color-background);color:var(--mighty-press-color-text);font-family:var(--mighty-press-font-body)}'
			. '.mighty-press-settings .mp-preview > * {margin:0 0 12px}'
			. '.mighty-press-settings .mp-preview .mp-swatches{display:flex;flex-wrap:wrap;gap:6px}'
			. '.mighty-press-settings .mp-preview .mp-swatch{width:32px;height:32px;border-radius:6px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}'
			. '.mighty-press-settings .mp-preview .mp-button{display:inline-block;padding:var(--mighty-press-space-3) var(--mighty-press-space-6);border-radius:var(--mighty-press-radius-md);background:var(--mighty-press-color-primary);color:var(--mighty-press-color-white);text-decoration:none}'
			. '.mighty-press-settings textarea{width:100%;max-width:1100px;font-family:monospace}'
			. '.mighty-press-settings .mp-actions{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-end}'
		);
	}

	/**
	 * Render the page.
	 */
	public static function render(): void {
		if ( ! current_user_can( self::CAPABILITY ) ) {
			return;
		}
		$base      = Store::base();
		$resolved  = Store::resolved();
		$overrides = Store::overrides();
		$notice    = isset( $_GET['mighty-press-notice'] ) ? sanitize_key( wp_unslash( $_GET['mighty-press-notice'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Display only.
		$messages  = array(
			'saved'    => __( 'Design tokens saved.', 'mighty-press' ),
			'imported' => __( 'Design tokens imported.', 'mighty-press' ),
			'reset'    => __( 'All overrides removed. This site now uses the base tokens.', 'mighty-press' ),
			'invalid'  => __( 'That JSON could not be read. Nothing was changed.', 'mighty-press' ),
		);
		?>
		<div class="wrap mighty-press-settings">
			<h1><?php esc_html_e( 'MightyPress design tokens', 'mighty-press' ); ?></h1>
			<p><?php esc_html_e( 'These values override the plugin’s base tokens on this site only. Blocks read them everywhere, so a change here restyles the whole site.', 'mighty-press' ); ?></p>

			<?php if ( isset( $messages[ $notice ] ) ) : ?>
				<div class="notice <?php echo 'invalid' === $notice ? 'notice-error' : 'notice-success'; ?> is-dismissible"><p><?php echo esc_html( $messages[ $notice ] ); ?></p></div>
			<?php endif; ?>

			<div class="mp-preview" id="mighty-press-preview" aria-label="<?php esc_attr_e( 'Preview', 'mighty-press' ); ?>">
				<p class="mighty-press-text-eyebrow" style="color:var(--mighty-press-color-primary)"><?php esc_html_e( 'Preview', 'mighty-press' ); ?></p>
				<h2 class="mighty-press-text-h2" style="color:var(--mighty-press-color-heading)"><?php esc_html_e( 'The quick brown fox', 'mighty-press' ); ?></h2>
				<p class="mighty-press-text-body"><?php esc_html_e( 'Body text uses the body font and size. Links look like this:', 'mighty-press' ); ?> <a href="#mighty-press-preview" style="color:var(--mighty-press-color-primary)"><?php esc_html_e( 'a link', 'mighty-press' ); ?></a>.</p>
				<p><a class="mp-button mighty-press-text-button" href="#mighty-press-preview"><?php esc_html_e( 'Button', 'mighty-press' ); ?></a></p>
				<div class="mp-swatches">
					<?php foreach ( array_keys( (array) ( $resolved['color'] ?? array() ) ) as $key ) : ?>
						<span class="mp-swatch" title="<?php echo esc_attr( $key ); ?>" style="background:var(--mighty-press-color-<?php echo esc_attr( $key ); ?>)"></span>
					<?php endforeach; ?>
				</div>
			</div>

			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="mighty_press_save" />
				<?php wp_nonce_field( 'mighty_press_save' ); ?>
				<?php foreach ( self::FIELDS as $category => $keys ) : ?>
					<h2><?php echo esc_html( self::category_label( $category ) ); ?></h2>
					<div class="mp-grid">
						<?php
						foreach ( (array) ( $base[ $category ] ?? array() ) as $key => $base_value ) :
							$key = (string) $key;
							if ( null !== $keys && ! in_array( $key, $keys, true ) ) {
								continue;
							}
							$value   = (string) ( $resolved[ $category ][ $key ] ?? '' );
							$changed = isset( $overrides[ $category ][ $key ] );
							$id      = 'mp-' . $category . '-' . $key;
							$var     = '--mighty-press-' . $category . '-' . $key;
							?>
							<div class="mp-field<?php echo $changed ? ' is-changed' : ''; ?>">
								<label for="<?php echo esc_attr( $id ); ?>"><?php echo esc_html( $key ); ?></label>
								<?php if ( 'color' === $category ) : ?>
									<input type="color" aria-label="<?php echo esc_attr( $key ); ?>" data-mp-sync="<?php echo esc_attr( $id ); ?>" value="<?php echo esc_attr( self::hex( $value ) ); ?>" />
								<?php endif; ?>
								<input type="text" class="regular-text" id="<?php echo esc_attr( $id ); ?>" name="tokens[<?php echo esc_attr( $category ); ?>][<?php echo esc_attr( $key ); ?>]" value="<?php echo esc_attr( $value ); ?>" placeholder="<?php echo esc_attr( (string) $base_value ); ?>" data-mp-var="<?php echo esc_attr( $var ); ?>" />
							</div>
						<?php endforeach; ?>
					</div>
				<?php endforeach; ?>
				<?php submit_button( __( 'Save tokens', 'mighty-press' ) ); ?>
			</form>

			<h2><?php esc_html_e( 'All overrides (JSON)', 'mighty-press' ); ?></h2>
			<p><?php esc_html_e( 'Every token can be overridden here, including type sizes, spacing and text styles. Only keys that differ from the base are kept.', 'mighty-press' ); ?></p>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="mighty_press_save_json" />
				<?php wp_nonce_field( 'mighty_press_save_json' ); ?>
				<textarea name="overrides" rows="12" aria-label="<?php esc_attr_e( 'Overrides JSON', 'mighty-press' ); ?>"><?php echo esc_textarea( (string) wp_json_encode( (object) $overrides, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES ) ); ?></textarea>
				<?php submit_button( __( 'Save JSON', 'mighty-press' ), 'secondary' ); ?>
			</form>

			<h2><?php esc_html_e( 'Import, export and reset', 'mighty-press' ); ?></h2>
			<div class="mp-actions">
				<p><a class="button" href="<?php echo esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=mighty_press_export' ), 'mighty_press_export' ) ); ?>"><?php esc_html_e( 'Export overrides', 'mighty-press' ); ?></a></p>
				<form method="post" enctype="multipart/form-data" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
					<input type="hidden" name="action" value="mighty_press_import" />
					<?php wp_nonce_field( 'mighty_press_import' ); ?>
					<label for="mp-import"><?php esc_html_e( 'Import a JSON export', 'mighty-press' ); ?></label><br />
					<input type="file" id="mp-import" name="import" accept="application/json,.json" required />
					<?php submit_button( __( 'Import', 'mighty-press' ), 'secondary', 'submit', false ); ?>
				</form>
				<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" onsubmit="return window.confirm(<?php echo esc_attr( wp_json_encode( __( 'Remove all overrides on this site?', 'mighty-press' ) ) ); ?>);">
					<input type="hidden" name="action" value="mighty_press_reset" />
					<?php wp_nonce_field( 'mighty_press_reset' ); ?>
					<?php submit_button( __( 'Reset to base tokens', 'mighty-press' ), 'delete', 'submit', false ); ?>
				</form>
			</div>
		</div>
		<script>
		( function () {
			var preview = document.getElementById( 'mighty-press-preview' );
			document.querySelectorAll( '.mighty-press-settings [data-mp-var]' ).forEach( function ( input ) {
				input.addEventListener( 'input', function () {
					if ( /[;{}<>\\]/.test( input.value ) ) { return; }
					preview.style.setProperty( input.dataset.mpVar, input.value || input.placeholder );
					var picker = document.querySelector( '[data-mp-sync="' + input.id + '"]' );
					if ( picker && /^#[0-9a-f]{6}$/i.test( input.value ) ) { picker.value = input.value; }
				} );
			} );
			document.querySelectorAll( '.mighty-press-settings [data-mp-sync]' ).forEach( function ( picker ) {
				picker.addEventListener( 'input', function () {
					var text = document.getElementById( picker.dataset.mpSync );
					text.value = picker.value;
					text.dispatchEvent( new Event( 'input' ) );
				} );
			} );
		} )();
		</script>
		<?php
	}

	/**
	 * Save the simple fields.
	 */
	public static function handle_save(): void {
		self::guard( 'mighty_press_save' );
		$posted    = isset( $_POST['tokens'] ) && is_array( $_POST['tokens'] ) ? wp_unslash( $_POST['tokens'] ) : array(); // phpcs:ignore WordPress.Security.NonceVerification.Missing, WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Sanitized by Compiler::clean() in save_overrides().
		$overrides = Store::overrides();
		foreach ( self::FIELDS as $category => $keys ) {
			foreach ( (array) ( $posted[ $category ] ?? array() ) as $key => $value ) {
				$key = (string) $key;
				if ( null !== $keys && ! in_array( $key, $keys, true ) ) {
					continue;
				}
				$value = trim( sanitize_text_field( (string) $value ) );
				if ( '' === $value ) {
					unset( $overrides[ $category ][ $key ] );
				} else {
					$overrides[ $category ][ $key ] = $value;
				}
			}
		}
		Store::save_overrides( $overrides );
		self::redirect( 'saved' );
	}

	/**
	 * Save the JSON textarea (replaces all overrides).
	 */
	public static function handle_save_json(): void {
		self::guard( 'mighty_press_save_json' );
		$json = isset( $_POST['overrides'] ) ? wp_unslash( $_POST['overrides'] ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Missing, WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Decoded then sanitized by Compiler::clean().
		$data = json_decode( (string) $json, true );
		if ( ! is_array( $data ) ) {
			self::redirect( 'invalid' );
		}
		Store::save_overrides( $data );
		self::redirect( 'saved' );
	}

	/**
	 * Import an exported file (replaces all overrides).
	 */
	public static function handle_import(): void {
		self::guard( 'mighty_press_import' );
		$file = isset( $_FILES['import']['tmp_name'] ) ? sanitize_text_field( $_FILES['import']['tmp_name'] ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Missing, WordPress.Security.ValidatedSanitizedInput.InputNotValidated -- Checked with is_uploaded_file().
		if ( '' === $file || ! is_uploaded_file( $file ) ) {
			self::redirect( 'invalid' );
		}
		$data = json_decode( (string) file_get_contents( $file ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reading an uploaded temp file.
		if ( is_array( $data ) && isset( $data['overrides'] ) && is_array( $data['overrides'] ) ) {
			$data = $data['overrides'];
		}
		if ( ! is_array( $data ) ) {
			self::redirect( 'invalid' );
		}
		Store::save_overrides( $data );
		self::redirect( 'imported' );
	}

	/**
	 * Download overrides as JSON.
	 */
	public static function handle_export(): void {
		if ( ! current_user_can( self::CAPABILITY ) ) {
			wp_die( esc_html__( 'You are not allowed to do that.', 'mighty-press' ), 403 );
		}
		check_admin_referer( 'mighty_press_export' );
		$host = (string) wp_parse_url( home_url(), PHP_URL_HOST );
		nocache_headers();
		header( 'Content-Type: application/json; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename="mighty-press-tokens-' . sanitize_file_name( $host ) . '.json"' );
		echo wp_json_encode(
			array(
				'plugin'    => 'mighty-press',
				'version'   => MIGHTY_PRESS_VERSION,
				'site'      => home_url(),
				'exported'  => gmdate( 'c' ),
				'overrides' => (object) Store::overrides(),
			),
			JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES
		);
		exit;
	}

	/**
	 * Remove all overrides.
	 */
	public static function handle_reset(): void {
		self::guard( 'mighty_press_reset' );
		delete_option( Store::OPTION );
		self::redirect( 'reset' );
	}

	/**
	 * Capability + nonce check for POST handlers.
	 *
	 * @param string $action Nonce action.
	 */
	private static function guard( string $action ): void {
		if ( ! current_user_can( self::CAPABILITY ) ) {
			wp_die( esc_html__( 'You are not allowed to do that.', 'mighty-press' ), 403 );
		}
		check_admin_referer( $action );
	}

	/**
	 * Back to the settings page with a notice.
	 *
	 * @param string $notice Notice key.
	 * @return never
	 */
	private static function redirect( string $notice ): void {
		wp_safe_redirect( add_query_arg( 'mighty-press-notice', $notice, self::url() ) );
		exit;
	}

	/**
	 * Settings page URL.
	 */
	private static function url(): string {
		return admin_url( 'options-general.php?page=' . self::SLUG );
	}

	/**
	 * Heading for a token category.
	 *
	 * @param string $category Category.
	 */
	private static function category_label( string $category ): string {
		$labels = array(
			'color' => __( 'Colors', 'mighty-press' ),
			'font'  => __( 'Fonts', 'mighty-press' ),
			'width' => __( 'Content widths', 'mighty-press' ),
		);
		return $labels[ $category ] ?? $category;
	}

	/**
	 * Best-effort #rrggbb for the color input.
	 *
	 * @param string $value Color value.
	 */
	private static function hex( string $value ): string {
		if ( preg_match( '/^#([0-9a-f]{6})$/i', $value ) ) {
			return strtolower( $value );
		}
		if ( preg_match( '/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i', $value, $m ) ) {
			return strtolower( '#' . $m[1] . $m[1] . $m[2] . $m[2] . $m[3] . $m[3] );
		}
		return '#000000';
	}
}
