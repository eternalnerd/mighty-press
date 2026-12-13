import { registerBlockType } from '@wordpress/blocks';
import { paragraph as icon } from '@wordpress/icons';
import { textTransforms as transforms } from '@mighty-press/editor';
import metadata from './block.json';
import Edit from './edit';
import './style.scss';

registerBlockType( metadata.name, {
	icon,
	edit: Edit,
	transforms,
	save: () => null,
} );
