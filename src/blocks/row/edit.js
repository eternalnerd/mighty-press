import { __ } from '@wordpress/i18n';
import {
	useInnerBlocksProps,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import { useSelect, useDispatch } from '@wordpress/data';
import { useEffect } from '@wordpress/element';
import { PanelBody, RangeControl } from '@wordpress/components';
import map from '../../../schema/blocks/row.json';
import { useMightyBlockProps } from '../shared';
import { bindAttributes } from '../../utils/attributes';
import {
	InspectorTabs,
	SizeField,
	SelectField,
	ColorsPanel,
	AdvancedTab,
} from '../../components';

const LAYOUTS = {
	equal: __( 'Equal', 'mighty-press' ),
	stack: __( 'Stacked', 'mighty-press' ),
	two: __( 'Two per row', 'mighty-press' ),
	'1-2': '33 / 67',
	'2-1': '67 / 33',
	'1-3': '25 / 75',
	'3-1': '75 / 25',
	'1-2-1': '25 / 50 / 25',
	'1-1-2': '25 / 25 / 50',
	'2-1-1': '50 / 25 / 25',
};

function layoutOptions( count ) {
	let keys = [ 'equal', 'two', 'stack' ];
	if ( count === 2 ) {
		keys = [ 'equal', '1-2', '2-1', '1-3', '3-1', 'stack' ];
	} else if ( count === 3 ) {
		keys = [ 'equal', '1-2-1', '1-1-2', '2-1-1', 'stack' ];
	} else if ( count === 1 ) {
		keys = [ 'equal' ];
	}
	return keys.map( ( key ) => ( { value: key, label: LAYOUTS[ key ] } ) );
}

const ALLOWED = [ 'mighty-press/column' ];

export default function Edit( props ) {
	const { attributes, setAttributes, clientId } = props;
	const attrs = bindAttributes( attributes, setAttributes );

	const innerBlocks = useSelect(
		( select ) => select( blockEditorStore ).getBlocks( clientId ),
		[ clientId ]
	);
	const { replaceInnerBlocks } = useDispatch( blockEditorStore );
	const count = innerBlocks.length;

	// Keep `columns` in sync if a column is deleted or added from the canvas.
	useEffect( () => {
		if ( count > 0 && count !== attributes.columns ) {
			setAttributes( { columns: count } );
		}
	}, [ count ] ); // eslint-disable-line react-hooks/exhaustive-deps

	const setColumns = ( next ) => {
		const blocks =
			next > count
				? [
						...innerBlocks,
						...Array.from( { length: next - count }, () =>
							createBlock( 'mighty-press/column' )
						),
					]
				: innerBlocks.slice( 0, next );
		replaceInnerBlocks( clientId, blocks, false );
		setAttributes( { columns: next } );
	};

	const blockProps = useMightyBlockProps( map, props );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED,
		orientation: 'horizontal',
		renderAppender: false,
		template: Array.from( { length: attributes.columns || 2 }, () => [
			'mighty-press/column',
		] ),
	} );

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Layout', 'mighty-press' ) }>
						<RangeControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Columns', 'mighty-press' ) }
							min={ 1 }
							max={ 6 }
							value={ count || attributes.columns }
							onChange={ setColumns }
						/>
						<SelectField
							label={ __( 'Column layout', 'mighty-press' ) }
							path="layout"
							responsive
							attrs={ attrs }
							options={ layoutOptions( count ) }
						/>
						<SizeField
							label={ __(
								'Space between columns',
								'mighty-press'
							) }
							path="columnGap"
							attrs={ attrs }
						/>
						<SizeField
							label={ __( 'Space between rows', 'mighty-press' ) }
							path="rowGap"
							attrs={ attrs }
						/>
						<SelectField
							label={ __( 'Vertical alignment', 'mighty-press' ) }
							path="verticalAlign"
							attrs={ attrs }
							options={ [
								{
									value: 'stretch',
									label: __( 'Stretch', 'mighty-press' ),
								},
								{
									value: 'top',
									label: __( 'Top', 'mighty-press' ),
								},
								{
									value: 'center',
									label: __( 'Center', 'mighty-press' ),
								},
								{
									value: 'bottom',
									label: __( 'Bottom', 'mighty-press' ),
								},
							] }
						/>
					</PanelBody>
				}
				style={
					<ColorsPanel
						{ ...props }
						initialOpen
						fields={ [
							{
								key: 'text',
								label: __( 'Text color', 'mighty-press' ),
							},
							{
								key: 'background',
								label: __( 'Background color', 'mighty-press' ),
							},
						] }
					/>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<div { ...innerBlocksProps } />
		</>
	);
}
