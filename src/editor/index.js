/**
 * Shared editor library: one script (`mighty-press-editor`) that every block's
 * editor script depends on, exposed as `window.mightyPress.editor`.
 *
 * Blocks import from '@mighty-press/editor'; webpack maps that to the global
 * and adds the script handle to the block's asset dependencies.
 */
import { registerPlugin } from '@wordpress/plugins';
import { LayoutGuidesMenuItem } from '../components';
import './text-toolbar';

export * from '../components';
export * from '../hooks';
export * from '../utils/attributes';
export * from '../utils/tokens';
export * from '../utils/wrapper';
export { useMightyBlockProps } from './block-props';

// Editor-wide UI that isn't tied to one block.
registerPlugin( 'mighty-press-layout-guides', {
	// No plugin icon: menu items would show it in place of the check mark.
	icon: null,
	render: LayoutGuidesMenuItem,
} );
