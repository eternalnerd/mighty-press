import { registerBlockType } from '@wordpress/blocks';
import { heading as icon } from '@wordpress/icons';
import { headingTransforms as transforms } from '@mighty-press/editor';
import metadata from './block.json';
import Edit from './edit';
import './style.scss';

registerBlockType( metadata.name, {
	icon,
	edit: Edit,
	transforms,
	save: () => null,
} );
