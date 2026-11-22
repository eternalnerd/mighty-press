import { registerBlockType } from '@wordpress/blocks';
import { resizeCornerNE as icon } from '@wordpress/icons';
import metadata from './block.json';
import Edit from './edit';
import './style.scss';
import './editor.scss';

registerBlockType( metadata.name, {
	icon,
	edit: Edit,
	save: () => null,
} );
