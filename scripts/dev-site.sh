#!/usr/bin/env bash
# Local WordPress for development and e2e tests: WordPress + SQLite (no
# MySQL), served by PHP's built-in server. Idempotent: re-running keeps the
# existing site and database.
#
#   scripts/dev-site.sh            set up .wp-dev (if needed)
#   scripts/dev-site.sh --serve    set up, then serve on $WP_PORT (foreground)
#
# Environment:
#   WP_DEV_DIR   target folder        (default: .wp-dev in the repository)
#   WP_PORT      port                 (default: 8899)
#   WP_VERSION   WordPress version    (default: latest)
#   WP_PASSWORD  admin password       (default: random, saved to admin-password.txt)
#
# Needs: php (8.1+, with pdo_sqlite), curl, unzip.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="${WP_DEV_DIR:-$ROOT/.wp-dev}"
PORT="${WP_PORT:-8899}"
VERSION="${WP_VERSION:-latest}"
URL="http://127.0.0.1:$PORT"
WP="$DIR/wordpress"

mkdir -p "$DIR/downloads" "$DIR/db"

fetch() { # url file
	[ -s "$2" ] || curl -fsSL "$1" -o "$2"
}

if [ ! -f "$WP/wp-settings.php" ]; then
	if [ "$VERSION" = latest ]; then
		zip="$DIR/downloads/wordpress.zip"
		fetch https://wordpress.org/latest.zip "$zip"
	else
		zip="$DIR/downloads/wordpress-$VERSION.zip"
		fetch "https://wordpress.org/wordpress-$VERSION.zip" "$zip"
	fi
	unzip -q -o "$zip" -d "$DIR"
fi

SQLITE="$WP/wp-content/plugins/sqlite-database-integration"
if [ ! -f "$SQLITE/load.php" ]; then
	fetch https://downloads.wordpress.org/plugin/sqlite-database-integration.latest-stable.zip "$DIR/downloads/sqlite.zip"
	unzip -q -o "$DIR/downloads/sqlite.zip" -d "$WP/wp-content/plugins"
fi
if [ ! -f "$WP/wp-content/db.php" ]; then
	sed -e "s#{SQLITE_IMPLEMENTATION_FOLDER_PATH}#$SQLITE#" \
		-e "s#{SQLITE_PLUGIN}#sqlite-database-integration/load.php#g" \
		"$SQLITE/db.copy" > "$WP/wp-content/db.php"
fi

# The plugin under development and the example add-on, as symlinks.
ln -sfn "$ROOT" "$WP/wp-content/plugins/mighty-press"
ln -sfn "$ROOT/examples/acme-notice" "$WP/wp-content/plugins/acme-notice"

if [ ! -f "$WP/wp-config.php" ]; then
	salts=""
	for key in AUTH_KEY SECURE_AUTH_KEY LOGGED_IN_KEY NONCE_KEY AUTH_SALT SECURE_AUTH_SALT LOGGED_IN_SALT NONCE_SALT; do
		salts+="define( '$key', '$(php -r 'echo bin2hex(random_bytes(24));')' );"$'\n'
	done
	cat > "$WP/wp-config.php" <<PHP
<?php
define( 'DB_NAME', 'wp' );
define( 'DB_USER', '' );
define( 'DB_PASSWORD', '' );
define( 'DB_HOST', '' );
define( 'DB_CHARSET', 'utf8mb4' );
define( 'DB_COLLATE', '' );
define( 'DB_DIR', __DIR__ . '/../db/' );
define( 'DB_FILE', 'wp.sqlite' );
\$table_prefix = 'wp_';
$salts
define( 'WP_DEBUG', true );
define( 'WP_DEBUG_LOG', __DIR__ . '/../debug.log' );
define( 'WP_DEBUG_DISPLAY', false );
define( 'SCRIPT_DEBUG', false );
define( 'WP_HOME', '$URL' );
define( 'WP_SITEURL', '$URL' );
define( 'WP_ENVIRONMENT_TYPE', 'local' );
if ( ! defined( 'ABSPATH' ) ) { define( 'ABSPATH', __DIR__ . '/' ); }
require_once ABSPATH . 'wp-settings.php';
PHP
fi

# Tiny stand-in for WP-CLI: php .wp-dev/wp.php '<php code>'
cat > "$DIR/wp.php" <<PHP
<?php
// Tiny local stand-in for WP-CLI: php wp.php '<php code>'
\$_SERVER['HTTP_HOST'] = '127.0.0.1:$PORT';
define( 'WP_ADMIN', false );
require __DIR__ . '/wordpress/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/plugin.php';
wp_set_current_user( 1 );
eval( \$argv[1] );
PHP

if [ ! -s "$DIR/db/wp.sqlite" ]; then
	password="${WP_PASSWORD:-$(php -r 'echo bin2hex(random_bytes(12));')}"
	printf '%s' "$password" > "$DIR/admin-password.txt"
	chmod 600 "$DIR/admin-password.txt"
	MP_PASSWORD="$password" php -r '
		$_SERVER["HTTP_HOST"] = "127.0.0.1";
		define( "WP_INSTALLING", true );
		require $argv[1] . "/wp-load.php";
		require_once ABSPATH . "wp-admin/includes/upgrade.php";
		add_filter( "pre_wp_mail", "__return_false" );
		wp_install( "MightyPress Dev", "admin", "admin@example.com", false, "", getenv( "MP_PASSWORD" ) );
	' "$WP" > /dev/null
	echo "Installed WordPress in $WP (admin password in $DIR/admin-password.txt)"
fi

php "$DIR/wp.php" '
	update_option( "permalink_structure", "" );
	switch_theme( "twentytwentyfive" );
	$plugins = array( "sqlite-database-integration/load.php", "mighty-press/mighty-press.php", "acme-notice/acme-notice.php" );
	foreach ( $plugins as $p ) {
		if ( ! is_plugin_active( $p ) ) {
			// Silent for SQLite: its activation hook redirects and exits, which would end this script.
			$r = activate_plugin( $p, "", false, $p === $plugins[0] );
			if ( is_wp_error( $r ) ) { fwrite( STDERR, $p . ": " . $r->get_error_message() . "\n" ); exit( 1 ); }
		}
	}
	$missing = array_filter( $plugins, fn( $p ) => ! is_plugin_active( $p ) );
	if ( $missing ) { fwrite( STDERR, "Not active: " . implode( ", ", $missing ) . "\n" ); exit( 1 ); }
	echo "Ready: ", home_url(), " (WordPress ", get_bloginfo( "version" ), ")\n";
'

if [ "${1:-}" = "--serve" ]; then
	cd "$WP"
	exec php -S "127.0.0.1:$PORT"
fi
