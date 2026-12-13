import { useInnerBlocksProps } from '@wordpress/block-editor';
import map from '../../../schema/blocks/tab.json';
import {
	useMightyBlockProps,
	InspectorTabs,
	AdvancedTab,
} from '@mighty-press/editor';

const TEMPLATE = [ [ 'mighty-press/text', {} ] ];

export default function Edit( props ) {
	const blockProps = useMightyBlockProps( map, props, { role: 'tabpanel' } );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		template: TEMPLATE,
		templateLock: false,
	} );
	return (
		<>
			<InspectorTabs advanced={ <AdvancedTab { ...props } /> } />
			<div { ...innerBlocksProps } />
		</>
	);
}
