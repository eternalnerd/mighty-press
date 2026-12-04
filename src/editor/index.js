/**
 * Shared editor library: one script (`mighty-press-editor`) that every block's
 * editor script depends on, exposed as `window.mightyPress.editor`.
 *
 * Blocks import from '@mighty-press/editor'; webpack maps that to the global
 * and adds the script handle to the block's asset dependencies.
 */
export * from '../components';
export * from '../hooks';
export * from '../utils/attributes';
export * from '../utils/tokens';
export * from '../utils/wrapper';
export { useMightyBlockProps } from './block-props';
