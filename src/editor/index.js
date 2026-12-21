/**
 * Shared editor library: one script (`mighty-press-editor`) that every block's
 * editor script depends on, exposed as `window.mightyPress.editor`.
 *
 * Blocks import from '@mighty-press/editor'; webpack maps that to the global
 * and adds the script handle to the block's asset dependencies.
 */
import { registerPlugin } from '@wordpress/plugins';
import {
	DarkPreviewMenuItem,
	LayoutGuidesMenuItem,
	LayoutHoverOverlay,
} from '../components';
import './text-toolbar';
import './block-styles';
import './bindings';
import './query-loop';
import './featured';
import './slides';

export * from '../components';
export * from '../hooks';
export * from '../utils/attributes';
export * from '../utils/tokens';
export * from '../utils/wrapper';
export * from '../utils/block-styles';
export * from '../utils/blocks';
export * from '../utils/icons';
export {
	headingTransforms,
	textTransforms,
	buttonsTransforms,
} from '../utils/transforms';
export { generate, selector, validId } from '../css/generator';
export { QueryFiltersFill, FEATURED_META } from './query-loop';
export { BlockStyleContext, STORE as BLOCK_STYLES_STORE } from './block-styles';
export { useMightyBlockProps } from './block-props';

// Editor-wide UI that isn't tied to one block.
registerPlugin( 'mighty-press-layout-guides', {
	// No plugin icon: menu items would show it in place of the check mark.
	icon: null,
	render: LayoutGuidesMenuItem,
} );

registerPlugin( 'mighty-press-dark-preview', {
	icon: null,
	render: DarkPreviewMenuItem,
} );

registerPlugin( 'mighty-press-layout-hover', {
	icon: null,
	render: LayoutHoverOverlay,
} );
