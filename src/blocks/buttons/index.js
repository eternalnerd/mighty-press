import { registerBlockType } from '@wordpress/blocks';
import { InnerBlocks } from '@wordpress/block-editor';
import { buttons as icon } from '@wordpress/icons';
import { buttonsTransforms as transforms } from '@mighty-press/editor';
import metadata from './block.json';
import Edit from './edit';
import './style.scss';

registerBlockType( metadata.name, {
	icon,
	edit: Edit,
	transforms,
	save: () => <InnerBlocks.Content />,
} );
