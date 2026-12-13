<?php
/**
 * Settings > MightyPress: site token overrides, import/export, reset.
 *
 * @package MightyPress
 */

namespace MightyPress\Admin;

use MightyPress\Tokens\Compiler;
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
		add_action( 'admin_post_mighty_press_preset', array( self::class, 'handle_preset' ) );
		add_action( 'admin_post_mighty_press_preset_save', array( self::class, 'handle_preset_save' ) );
		add_action( 'admin_post_mighty_press_preset_delete', array( self::class, 'handle_preset_delete' ) );
		add_action( 'admin_post_mighty_press_settings', array( self::class, 'handle_settings' ) );
		add_action( 'admin_post_mighty_press_font_upload', array( self::class, 'handle_font_upload' ) );
		add_action( 'admin_post_mighty_press_font_delete', array( self::class, 'handle_font_delete' ) );
		add_action( 'admin_post_mighty_press_font_google', array( self::class, 'handle_font_google' ) );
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
			. '.mighty-press-settings .mp-contrast{max-width:1100px;margin-top:16px}'
			. '.mighty-press-settings .mp-contrast .is-pass{color:#007017}'
			. '.mighty-press-settings .mp-contrast .is-fail{color:#b32d2e;font-weight:600}'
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
		$base      = Store::defaults();
		$resolved  = Store::resolved();
		$overrides = Store::overrides();
		$presets   = Store::presets();
		$active    = Store::active_preset();
		$settings  = Store::settings();
		$has_dark  = ! empty( $resolved['schemes']['dark'] );
		$fonts     = Store::fonts();
		$post_url  = admin_url( 'admin-post.php' );
		$notice    = isset( $_GET['mighty-press-notice'] ) ? sanitize_key( wp_unslash( $_GET['mighty-press-notice'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Display only.
		$messages  = array(
			'saved'    => __( 'Design tokens saved.', 'mighty-press' ),
			'imported' => __( 'Design tokens imported.', 'mighty-press' ),
			'reset'    => __( 'All overrides removed. This site now uses the base tokens.', 'mighty-press' ),
			'invalid'  => __( 'That JSON could not be read. Nothing was changed.', 'mighty-press' ),
			'preset'   => __( 'Style preset switched.', 'mighty-press' ),
			'psaved'   => __( 'Preset saved and switched to. Your overrides are now part of it.', 'mighty-press' ),
			'pdeleted' => __( 'Preset deleted.', 'mighty-press' ),
			'pinvalid' => __( 'Give the preset a name made of letters or numbers.', 'mighty-press' ),
			'settings' => __( 'Settings saved.', 'mighty-press' ),
			'font'     => __( 'Font added.', 'mighty-press' ),
			'fdeleted' => __( 'Font removed.', 'mighty-press' ),
			'finvalid' => __( 'That font could not be added. Use a .woff2, .woff, .ttf or .otf file and a family name made of letters, numbers, spaces or dashes.', 'mighty-press' ),
			'gfont'    => __( 'Google font downloaded and added. It is served from this site.', 'mighty-press' ),
			'gfail'    => __( 'That Google font could not be added. Check the family name (as on fonts.google.com) and weights.', 'mighty-press' ),
		);
		?>
		<div class="wrap mighty-press-settings">
			<h1><?php esc_html_e( 'MightyPress design tokens', 'mighty-press' ); ?></h1>
			<p><?php esc_html_e( 'These values override the plugin’s base tokens on this site only. Blocks read them everywhere, so a change here restyles the whole site.', 'mighty-press' ); ?></p>

			<?php if ( isset( $messages[ $notice ] ) ) : ?>
				<div class="notice <?php echo in_array( $notice, array( 'invalid', 'pinvalid', 'finvalid', 'gfail' ), true ) ? 'notice-error' : 'notice-success'; ?> is-dismissible"><p><?php echo esc_html( $messages[ $notice ] ); ?></p></div>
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

			<h2><?php esc_html_e( 'Style preset', 'mighty-press' ); ?></h2>
			<p><?php esc_html_e( 'A preset is a complete look (colors, fonts, text styles…). Themes can ship presets; you can save your own. The overrides below are applied on top of the active preset.', 'mighty-press' ); ?></p>
			<div class="mp-actions">
				<form method="post" action="<?php echo esc_url( $post_url ); ?>">
					<input type="hidden" name="action" value="mighty_press_preset" />
					<?php wp_nonce_field( 'mighty_press_preset' ); ?>
					<label for="mp-preset"><?php esc_html_e( 'Active preset', 'mighty-press' ); ?></label><br />
					<select id="mp-preset" name="preset">
						<option value=""><?php esc_html_e( 'None (theme and plugin defaults)', 'mighty-press' ); ?></option>
						<?php foreach ( $presets as $key => $preset ) : ?>
							<option value="<?php echo esc_attr( (string) $key ); ?>" <?php selected( $active, (string) $key ); ?>>
								<?php echo esc_html( $preset['label'] . ( 'theme' === $preset['source'] ? ' ' . __( '(theme)', 'mighty-press' ) : '' ) ); ?>
							</option>
						<?php endforeach; ?>
					</select>
					<?php submit_button( __( 'Switch preset', 'mighty-press' ), 'secondary', 'submit', false ); ?>
				</form>
				<form method="post" action="<?php echo esc_url( $post_url ); ?>">
					<input type="hidden" name="action" value="mighty_press_preset_save" />
					<?php wp_nonce_field( 'mighty_press_preset_save' ); ?>
					<label for="mp-preset-name"><?php esc_html_e( 'Save the current look as a preset', 'mighty-press' ); ?></label><br />
					<input type="text" id="mp-preset-name" name="label" required placeholder="<?php esc_attr_e( 'Preset name', 'mighty-press' ); ?>" />
					<?php submit_button( __( 'Save preset', 'mighty-press' ), 'secondary', 'submit', false ); ?>
				</form>
				<?php if ( $active && 'site' === ( $presets[ $active ]['source'] ?? '' ) ) : ?>
					<form method="post" action="<?php echo esc_url( $post_url ); ?>" onsubmit="return window.confirm(<?php echo esc_attr( wp_json_encode( __( 'Delete this preset?', 'mighty-press' ) ) ); ?>);">
						<input type="hidden" name="action" value="mighty_press_preset_delete" />
						<input type="hidden" name="preset" value="<?php echo esc_attr( $active ); ?>" />
						<?php wp_nonce_field( 'mighty_press_preset_delete' ); ?>
						<?php submit_button( __( 'Delete this preset', 'mighty-press' ), 'delete', 'submit', false ); ?>
					</form>
				<?php endif; ?>
			</div>

			<h2><?php esc_html_e( 'Site', 'mighty-press' ); ?></h2>
			<form method="post" action="<?php echo esc_url( $post_url ); ?>">
				<input type="hidden" name="action" value="mighty_press_settings" />
				<?php wp_nonce_field( 'mighty_press_settings' ); ?>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><label for="mp-dark-mode"><?php esc_html_e( 'Dark mode', 'mighty-press' ); ?></label></th>
						<td>
							<select id="mp-dark-mode" name="darkMode">
								<option value="system" <?php selected( $settings['darkMode'], 'system' ); ?>><?php esc_html_e( 'Follow the visitor’s system setting', 'mighty-press' ); ?></option>
								<option value="light" <?php selected( $settings['darkMode'], 'light' ); ?>><?php esc_html_e( 'Light unless the visitor switches', 'mighty-press' ); ?></option>
								<option value="dark" <?php selected( $settings['darkMode'], 'dark' ); ?>><?php esc_html_e( 'Dark unless the visitor switches', 'mighty-press' ); ?></option>
								<option value="off" <?php selected( $settings['darkMode'], 'off' ); ?>><?php esc_html_e( 'Off (always light)', 'mighty-press' ); ?></option>
							</select>
							<p class="description">
								<?php
								echo esc_html(
									$has_dark
										? __( 'Dark colors are set under Dark colors below (the "schemes": { "dark": … } tokens).', 'mighty-press' )
										: __( 'No dark colors are defined yet. Fill them in under Dark colors below (or "schemes": { "dark": … } in the JSON, or the theme file).', 'mighty-press' )
								);
								?>
							</p>
						</td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Global styles', 'mighty-press' ); ?></th>
						<td>
							<label><input type="checkbox" name="globalStyles" value="1" <?php checked( $settings['globalStyles'] ); ?> /> <?php esc_html_e( 'Use the tokens for the whole site', 'mighty-press' ); ?></label>
							<p class="description"><?php esc_html_e( 'Page background, text, links, headings, buttons and fonts follow the tokens, and core blocks get the tokens as their color, gradient, font, size, spacing and shadow presets. Needed for dark mode to recolor the page itself.', 'mighty-press' ); ?></p>
						</td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Animations', 'mighty-press' ); ?></th>
						<td>
							<label><input type="checkbox" name="animations" value="1" <?php checked( $settings['animations'] ); ?> /> <?php esc_html_e( 'Allow animations', 'mighty-press' ); ?></label>
							<p class="description"><?php esc_html_e( 'Entrance and hover effects, animated background effects and parallax. Off: everything stands still for every visitor. Visitors who ask their device for less motion never get them either way.', 'mighty-press' ); ?></p>
						</td>
					</tr>
				</table>
				<?php submit_button( __( 'Save settings', 'mighty-press' ), 'secondary' ); ?>
			</form>

			<form method="post" action="<?php echo esc_url( $post_url ); ?>">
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
					<?php if ( 'color' === $category ) : ?>
						<h2><?php esc_html_e( 'Dark colors', 'mighty-press' ); ?></h2>
						<p class="description"><?php esc_html_e( 'Used when dark mode is on. Leave a color empty to keep its light value. Fill in at least the background, text and heading colors to turn dark mode on.', 'mighty-press' ); ?></p>
						<div class="mp-grid mp-grid--dark">
							<?php
							foreach ( (array) ( $base['color'] ?? array() ) as $key => $base_value ) :
								$key     = (string) $key;
								$value   = (string) ( $resolved['schemes']['dark']['color'][ $key ] ?? '' );
								$changed = isset( $overrides['schemes']['dark']['color'][ $key ] );
								$id      = 'mp-dark-' . $key;
								?>
								<div class="mp-field<?php echo $changed ? ' is-changed' : ''; ?>">
									<label for="<?php echo esc_attr( $id ); ?>"><?php echo esc_html( $key ); ?></label>
									<input type="color" aria-label="<?php echo esc_attr( sprintf( /* translators: %s: color key. */ __( 'Dark %s', 'mighty-press' ), $key ) ); ?>" data-mp-sync="<?php echo esc_attr( $id ); ?>" value="<?php echo esc_attr( self::hex( '' === $value ? (string) ( $resolved['color'][ $key ] ?? '' ) : $value ) ); ?>" />
									<input type="text" class="regular-text" id="<?php echo esc_attr( $id ); ?>" name="dark[<?php echo esc_attr( $key ); ?>]" value="<?php echo esc_attr( $value ); ?>" placeholder="<?php esc_attr_e( 'same as light', 'mighty-press' ); ?>" data-mp-dark="<?php echo esc_attr( $key ); ?>" />
								</div>
							<?php endforeach; ?>
						</div>
						<div id="mp-contrast" class="mp-contrast" aria-live="polite"></div>
					<?php endif; ?>
				<?php endforeach; ?>
				<?php submit_button( __( 'Save tokens', 'mighty-press' ) ); ?>
			</form>

			<h2><?php esc_html_e( 'Web fonts', 'mighty-press' ); ?></h2>
			<p><?php esc_html_e( 'Fonts added here (and by the theme) are loaded on every page and in the editor. Then use the family name in the font tokens, e.g. "Geist", system-ui, sans-serif.', 'mighty-press' ); ?></p>
			<?php if ( $fonts ) : ?>
				<table class="widefat striped" style="max-width:1100px">
					<thead><tr><th><?php esc_html_e( 'Family', 'mighty-press' ); ?></th><th><?php esc_html_e( 'Weight', 'mighty-press' ); ?></th><th><?php esc_html_e( 'Style', 'mighty-press' ); ?></th><th><?php esc_html_e( 'File', 'mighty-press' ); ?></th><th></th></tr></thead>
					<tbody>
					<?php foreach ( $fonts as $face ) : ?>
						<tr>
							<td style="font-family:'<?php echo esc_attr( (string) ( $face['family'] ?? '' ) ); ?>'"><?php echo esc_html( (string) ( $face['family'] ?? '' ) ); ?></td>
							<td><?php echo esc_html( (string) ( $face['weight'] ?? '400' ) ); ?></td>
							<td><?php echo esc_html( (string) ( $face['style'] ?? 'normal' ) ); ?></td>
							<td><code><?php echo esc_html( wp_basename( (string) ( $face['src'] ?? '' ) ) ); ?></code></td>
							<td>
								<?php if ( isset( $face['id'] ) ) : ?>
									<form method="post" action="<?php echo esc_url( $post_url ); ?>">
										<input type="hidden" name="action" value="mighty_press_font_delete" />
										<input type="hidden" name="font" value="<?php echo esc_attr( (string) $face['id'] ); ?>" />
										<?php wp_nonce_field( 'mighty_press_font_delete' ); ?>
										<button type="submit" class="button-link button-link-delete"><?php esc_html_e( 'Remove', 'mighty-press' ); ?></button>
									</form>
								<?php else : ?>
									<?php esc_html_e( 'From the theme', 'mighty-press' ); ?>
								<?php endif; ?>
							</td>
						</tr>
					<?php endforeach; ?>
					</tbody>
				</table>
			<?php endif; ?>
			<form method="post" enctype="multipart/form-data" action="<?php echo esc_url( $post_url ); ?>" class="mp-actions" style="margin-top:12px">
				<input type="hidden" name="action" value="mighty_press_font_upload" />
				<?php wp_nonce_field( 'mighty_press_font_upload' ); ?>
				<p><label for="mp-font-family"><?php esc_html_e( 'Family name', 'mighty-press' ); ?></label><br /><input type="text" id="mp-font-family" name="family" required /></p>
				<p><label for="mp-font-weight"><?php esc_html_e( 'Weight', 'mighty-press' ); ?></label><br /><input type="text" id="mp-font-weight" name="weight" value="400" size="8" /></p>
				<p><label for="mp-font-style"><?php esc_html_e( 'Style', 'mighty-press' ); ?></label><br />
					<select id="mp-font-style" name="style"><option value="normal"><?php esc_html_e( 'Normal', 'mighty-press' ); ?></option><option value="italic"><?php esc_html_e( 'Italic', 'mighty-press' ); ?></option></select></p>
				<p><label for="mp-font-file"><?php esc_html_e( 'Font file', 'mighty-press' ); ?></label><br /><input type="file" id="mp-font-file" name="font" accept=".woff2,.woff,.ttf,.otf" required /></p>
				<p><?php submit_button( __( 'Add font', 'mighty-press' ), 'secondary', 'submit', false ); ?></p>
			</form>
			<p class="description"><?php esc_html_e( 'Weight is one number (400) or a range for variable fonts (100 900).', 'mighty-press' ); ?></p>

			<h3><?php esc_html_e( 'Add a Google font', 'mighty-press' ); ?></h3>
			<p class="description"><?php esc_html_e( 'Downloads the font files once and serves them from this site, so visitors never connect to Google.', 'mighty-press' ); ?></p>
			<form method="post" action="<?php echo esc_url( $post_url ); ?>" class="mp-actions">
				<input type="hidden" name="action" value="mighty_press_font_google" />
				<?php wp_nonce_field( 'mighty_press_font_google' ); ?>
				<p><label for="mp-gfont-family"><?php esc_html_e( 'Google font family', 'mighty-press' ); ?></label><br /><input type="text" id="mp-gfont-family" name="family" placeholder="Inter" required /></p>
				<p><label for="mp-gfont-weights"><?php esc_html_e( 'Google font weights', 'mighty-press' ); ?></label><br /><input type="text" id="mp-gfont-weights" name="weights" value="400,700" size="12" /></p>
				<p><label><input type="checkbox" name="italic" value="1" /> <?php esc_html_e( 'Italics too', 'mighty-press' ); ?></label></p>
				<fieldset><legend><?php esc_html_e( 'Character sets', 'mighty-press' ); ?></legend>
					<?php foreach ( \MightyPress\Tokens\Google_Fonts::SUBSETS as $mighty_press_subset ) : ?>
						<label style="margin-right:8px"><input type="checkbox" name="subsets[]" value="<?php echo esc_attr( $mighty_press_subset ); ?>" <?php checked( in_array( $mighty_press_subset, array( 'latin', 'latin-ext' ), true ) ); ?> /> <?php echo esc_html( $mighty_press_subset ); ?></label>
					<?php endforeach; ?>
				</fieldset>
				<p><?php submit_button( __( 'Download and add', 'mighty-press' ), 'secondary', 'submit', false ); ?></p>
			</form>
			<p class="description"><?php esc_html_e( 'Weights: a list (400,700) or a variable range (100..900). Then use the family name in a font token.', 'mighty-press' ); ?></p>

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

			// Contrast check (WCAG 2.x): hex colors only; anything else is skipped.
			var labels = <?php echo wp_json_encode( self::contrast_labels() ); ?>;
			var out = document.getElementById( 'mp-contrast' );
			function value( scheme, key ) {
				var light = document.getElementById( 'mp-color-' + key );
				var dark = document.getElementById( 'mp-dark-' + key );
				var v = 'dark' === scheme && dark && dark.value ? dark.value : ( light ? ( light.value || light.placeholder ) : '' );
				return v.trim();
			}
			function luminance( hex ) {
				var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec( hex );
				if ( ! m ) { return null; }
				var h = m[1].length === 3 ? m[1].replace( /./g, '$&$&' ) : m[1];
				return [ 0, 2, 4 ].map( function ( i ) {
					var c = parseInt( h.substr( i, 2 ), 16 ) / 255;
					return c <= 0.03928 ? c / 12.92 : Math.pow( ( c + 0.055 ) / 1.055, 2.4 );
				} ).reduce( function ( sum, c, i ) { return sum + c * [ 0.2126, 0.7152, 0.0722 ][ i ]; }, 0 );
			}
			function ratio( a, b ) {
				var la = luminance( a ), lb = luminance( b );
				if ( null === la || null === lb ) { return null; }
				return ( Math.max( la, lb ) + 0.05 ) / ( Math.min( la, lb ) + 0.05 );
			}
			function cell( scheme, pair ) {
				var r = ratio( value( scheme, pair[0] ), value( scheme, pair[1] ) );
				if ( null === r ) { return '<td>' + labels.unknown + '</td>'; }
				var ok = r >= pair[2];
				return '<td class="' + ( ok ? 'is-pass' : 'is-fail' ) + '">' + r.toFixed( 2 ) + ':1 ' + ( ok ? labels.pass : labels.fail ) + '</td>';
			}
			function check() {
				if ( ! out ) { return; }
				var hasDark = Array.prototype.some.call( document.querySelectorAll( '[data-mp-dark]' ), function ( i ) { return i.value; } );
				var rows = labels.pairs.map( function ( pair ) {
					return '<tr><th scope="row">' + pair[3] + '</th>' + cell( 'light', pair ) + ( hasDark ? cell( 'dark', pair ) : '' ) + '</tr>';
				} ).join( '' );
				out.innerHTML = '<h3>' + labels.title + '</h3><table class="widefat striped"><thead><tr><th></th><th>' + labels.light + '</th>' + ( hasDark ? '<th>' + labels.dark + '</th>' : '' ) + '</tr></thead><tbody>' + rows + '</tbody></table><p class="description">' + labels.help + '</p>';
			}
			document.querySelectorAll( '.mighty-press-settings [data-mp-var], .mighty-press-settings [data-mp-dark]' ).forEach( function ( input ) {
				input.addEventListener( 'input', check );
			} );
			check();
		} )();
		</script>
		<?php
	}

	/**
	 * Labels and color pairs for the contrast check: [ foreground, background,
	 * minimum ratio, label ]. 4.5:1 for text (WCAG AA), 3:1 for headings.
	 */
	private static function contrast_labels(): array {
		return array(
			'title'   => __( 'Contrast check', 'mighty-press' ),
			'light'   => __( 'Light', 'mighty-press' ),
			'dark'    => __( 'Dark', 'mighty-press' ),
			'pass'    => __( 'passes', 'mighty-press' ),
			'fail'    => __( 'too low', 'mighty-press' ),
			'unknown' => __( 'not a hex color, not checked', 'mighty-press' ),
			'help'    => __( 'WCAG AA: at least 4.5:1 for body text and links, 3:1 for large headings. Updates as you type.', 'mighty-press' ),
			'pairs'   => array(
				array( 'text', 'background', 4.5, __( 'Text on background', 'mighty-press' ) ),
				array( 'text-muted', 'background', 4.5, __( 'Muted text on background', 'mighty-press' ) ),
				array( 'heading', 'background', 3, __( 'Headings on background', 'mighty-press' ) ),
				array( 'primary', 'background', 4.5, __( 'Links (primary) on background', 'mighty-press' ) ),
				array( 'white', 'primary', 4.5, __( 'Button text on primary', 'mighty-press' ) ),
				array( 'text', 'surface', 4.5, __( 'Text on surface', 'mighty-press' ) ),
			),
		);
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
		$dark = isset( $_POST['dark'] ) && is_array( $_POST['dark'] ) ? wp_unslash( $_POST['dark'] ) : array(); // phpcs:ignore WordPress.Security.NonceVerification.Missing, WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Sanitized below and by Compiler::clean().
		foreach ( $dark as $key => $value ) {
			$key   = (string) $key;
			$value = trim( sanitize_text_field( (string) $value ) );
			if ( '' === $value ) {
				unset( $overrides['schemes']['dark']['color'][ $key ] );
			} else {
				$overrides['schemes']['dark']['color'][ $key ] = $value;
			}
		}
		if ( empty( $overrides['schemes']['dark']['color'] ) ) {
			unset( $overrides['schemes']['dark']['color'] );
		}
		if ( empty( $overrides['schemes']['dark'] ) ) {
			unset( $overrides['schemes']['dark'] );
		}
		if ( empty( $overrides['schemes'] ) ) {
			unset( $overrides['schemes'] );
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
			// A full export: presets and settings first, so overrides are
			// compared against the right defaults.
			if ( isset( $data['presets'] ) && is_array( $data['presets'] ) ) {
				Store::replace_site_presets( $data['presets'] );
			}
			if ( isset( $data['preset'] ) && is_string( $data['preset'] ) ) {
				Store::activate_preset( $data['preset'] );
			}
			if ( isset( $data['settings'] ) && is_array( $data['settings'] ) ) {
				Store::save_settings( $data['settings'] );
			}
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
				'preset'    => Store::active_preset(),
				'presets'   => (object) Store::site_presets(),
				'settings'  => (object) get_option( Store::SETTINGS_OPTION, array() ),
			),
			JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES
		);
		exit;
	}

	/**
	 * Switch the active preset.
	 */
	public static function handle_preset(): void {
		self::guard( 'mighty_press_preset' );
		Store::activate_preset( isset( $_POST['preset'] ) ? sanitize_key( wp_unslash( $_POST['preset'] ) ) : '' ); // phpcs:ignore WordPress.Security.NonceVerification.Missing -- guard() checks the nonce.
		self::redirect( 'preset' );
	}

	/**
	 * Save the current look as a site preset.
	 */
	public static function handle_preset_save(): void {
		self::guard( 'mighty_press_preset_save' );
		$label = isset( $_POST['label'] ) ? sanitize_text_field( wp_unslash( $_POST['label'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Missing -- guard() checks the nonce.
		self::redirect( '' === Store::save_preset( $label ) ? 'pinvalid' : 'psaved' );
	}

	/**
	 * Delete a site preset.
	 */
	public static function handle_preset_delete(): void {
		self::guard( 'mighty_press_preset_delete' );
		Store::delete_preset( isset( $_POST['preset'] ) ? sanitize_key( wp_unslash( $_POST['preset'] ) ) : '' ); // phpcs:ignore WordPress.Security.NonceVerification.Missing -- guard() checks the nonce.
		self::redirect( 'pdeleted' );
	}

	/**
	 * Save dark mode, global styles and animation settings.
	 */
	public static function handle_settings(): void {
		self::guard( 'mighty_press_settings' );
		// phpcs:disable WordPress.Security.NonceVerification.Missing -- guard() checks the nonce.
		Store::save_settings(
			array(
				'darkMode'     => isset( $_POST['darkMode'] ) ? sanitize_key( wp_unslash( $_POST['darkMode'] ) ) : 'system',
				'globalStyles' => ! empty( $_POST['globalStyles'] ),
				'animations'   => ! empty( $_POST['animations'] ),
			)
		);
		// phpcs:enable
		self::redirect( 'settings' );
	}

	/**
	 * Add an uploaded web font (stored in uploads/mighty-press/fonts).
	 */
	public static function handle_font_upload(): void {
		self::guard( 'mighty_press_font_upload' );
		// phpcs:disable WordPress.Security.NonceVerification.Missing -- guard() checks the nonce.
		$face = array(
			'family' => isset( $_POST['family'] ) ? trim( sanitize_text_field( wp_unslash( $_POST['family'] ) ) ) : '',
			'weight' => isset( $_POST['weight'] ) ? trim( sanitize_text_field( wp_unslash( $_POST['weight'] ) ) ) : '400',
			'style'  => isset( $_POST['style'] ) && 'italic' === $_POST['style'] ? 'italic' : 'normal',
		);
		$tmp  = isset( $_FILES['font']['tmp_name'] ) ? sanitize_text_field( $_FILES['font']['tmp_name'] ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotValidated -- Checked with is_uploaded_file().
		$name = isset( $_FILES['font']['name'] ) ? sanitize_file_name( wp_unslash( $_FILES['font']['name'] ) ) : '';
		// phpcs:enable
		$ext = strtolower( pathinfo( $name, PATHINFO_EXTENSION ) );
		if ( '' === $tmp || ! is_uploaded_file( $tmp ) || ! self::is_font( $tmp, $ext ) ) {
			self::redirect( 'finvalid' );
		}
		$uploads = wp_upload_dir();
		$dir     = trailingslashit( $uploads['basedir'] ) . 'mighty-press/fonts';
		if ( ! empty( $uploads['error'] ) || ! wp_mkdir_p( $dir ) ) {
			self::redirect( 'finvalid' );
		}
		$file = wp_unique_filename( $dir, $name );
		// Test the face before keeping the file.
		$face['src'] = trailingslashit( $uploads['baseurl'] ) . 'mighty-press/fonts/' . rawurlencode( $file );
		if ( '' === Compiler::font_faces( array( $face ) ) || ! move_uploaded_file( $tmp, $dir . '/' . $file ) ) {
			self::redirect( 'finvalid' );
		}
		$face['id']   = wp_generate_uuid4();
		$face['file'] = $file;
		$fonts        = get_option( Store::FONTS_OPTION, array() );
		$fonts        = is_array( $fonts ) ? $fonts : array();
		$fonts[]      = $face;
		update_option( Store::FONTS_OPTION, array_values( $fonts ), true );
		self::redirect( 'font' );
	}

	/**
	 * Download a Google font family and add its faces.
	 */
	public static function handle_font_google(): void {
		self::guard( 'mighty_press_font_google' );
		// phpcs:disable WordPress.Security.NonceVerification.Missing -- guard() checks the nonce.
		$faces = \MightyPress\Tokens\Google_Fonts::import(
			isset( $_POST['family'] ) ? sanitize_text_field( wp_unslash( $_POST['family'] ) ) : '',
			isset( $_POST['weights'] ) ? sanitize_text_field( wp_unslash( $_POST['weights'] ) ) : '400',
			! empty( $_POST['italic'] ),
			isset( $_POST['subsets'] ) && is_array( $_POST['subsets'] ) ? array_map( 'sanitize_key', wp_unslash( $_POST['subsets'] ) ) : array()
		);
		// phpcs:enable
		if ( is_wp_error( $faces ) ) {
			self::redirect( 'gfail' );
		}
		$fonts = get_option( Store::FONTS_OPTION, array() );
		update_option( Store::FONTS_OPTION, array_merge( is_array( $fonts ) ? array_values( $fonts ) : array(), $faces ), true );
		self::redirect( 'gfont' );
	}

	/**
	 * Remove an uploaded web font and its file.
	 */
	public static function handle_font_delete(): void {
		self::guard( 'mighty_press_font_delete' );
		$id    = isset( $_POST['font'] ) ? sanitize_text_field( wp_unslash( $_POST['font'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Missing -- guard() checks the nonce.
		$fonts = get_option( Store::FONTS_OPTION, array() );
		$keep  = array();
		foreach ( is_array( $fonts ) ? $fonts : array() as $face ) {
			if ( ( $face['id'] ?? '' ) === $id ) {
				$uploads = wp_upload_dir( null, false );
				$path    = trailingslashit( $uploads['basedir'] ) . 'mighty-press/fonts/' . wp_basename( (string) ( $face['file'] ?? '' ) );
				if ( '' !== (string) ( $face['file'] ?? '' ) && is_file( $path ) ) {
					wp_delete_file( $path );
				}
				continue;
			}
			$keep[] = $face;
		}
		update_option( Store::FONTS_OPTION, $keep, true );
		self::redirect( 'fdeleted' );
	}

	/**
	 * Whether a file looks like a font of the given extension (magic bytes).
	 *
	 * @param string $path File.
	 * @param string $ext  Extension.
	 */
	private static function is_font( string $path, string $ext ): bool {
		$magic = array(
			'woff2' => array( 'wOF2' ),
			'woff'  => array( 'wOFF' ),
			'ttf'   => array( "\x00\x01\x00\x00", 'true' ),
			'otf'   => array( 'OTTO' ),
		);
		if ( ! isset( $magic[ $ext ] ) ) {
			return false;
		}
		$head = (string) file_get_contents( $path, false, null, 0, 4 ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Reading 4 bytes of an uploaded temp file.
		return in_array( $head, $magic[ $ext ], true );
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
