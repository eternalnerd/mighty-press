import { registerBlockType } from '@wordpress/blocks';
import { starFilled as icon } from '@wordpress/icons';
import metadata from './block.json';
import Edit from './edit';
import './style.scss';

registerBlockType( metadata.name, {
	icon,
	edit: Edit,
	save: () => null,
} );
