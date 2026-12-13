import { __, sprintf } from '@wordpress/i18n';
import { useEffect, useState } from '@wordpress/element';
import { useDispatch, useSelect } from '@wordpress/data';
import { createBlock } from '@wordpress/blocks';
import {
	RichText,
	useInnerBlocksProps,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import { Button, PanelBody } from '@wordpress/components';
import { plus } from '@wordpress/icons';
import map from '../../../schema/blocks/tabs.json';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	SelectField,
	SizeField,
	TypographyPanel,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
} from '@mighty-press/editor';

const ALLOWED = [ 'mighty-press/tab' ];
const TEMPLATE = [
	[ 'mighty-press/tab', { title: __( 'First tab', 'mighty-press' ) } ],
	[ 'mighty-press/tab', { title: __( 'Second tab', 'mighty-press' ) } ],
];

export default function Edit( props ) {
	const { attributes, setAttributes, clientId } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const [ active, setActive ] = useState( 0 );
	const { tabs, selectedTab } = useSelect(
		( select ) => {
			const editor = select( blockEditorStore );
			const children = editor.getBlocks( clientId );
			const selected = editor.getSelectedBlockClientId();
			const chain = selected
				? [ selected, ...editor.getBlockParents( selected ) ]
				: [];
			return {
				tabs: children,
				selectedTab: children.findIndex( ( child ) =>
					chain.includes( child.clientId )
				),
			};
		},
		[ clientId ]
	);
	const { updateBlockAttributes, insertBlock } =
		useDispatch( blockEditorStore );

	// Selecting something inside a tab (e.g. from List View) shows that tab.
	useEffect( () => {
		if ( selectedTab >= 0 ) {
			setActive( selectedTab );
		}
	}, [ selectedTab ] );

	const current = Math.min( active, Math.max( tabs.length - 1, 0 ) );
	const activeId = tabs[ current ]?.clientId;
	const blockProps = useMightyBlockProps( map, props, {
		className: [ 'is-editor' ],
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: 'mighty-press-tabs__panels' },
		{ allowedBlocks: ALLOWED, template: TEMPLATE, renderAppender: false }
	);

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Tabs', 'mighty-press' ) }>
						<SelectField
							label={ __( 'Tab position', 'mighty-press' ) }
							path="orientation"
							responsive
							attrs={ attrs }
							options={ [
								{
									value: 'horizontal',
									label: __( 'Above', 'mighty-press' ),
								},
								{
									value: 'vertical',
									label: __( 'Beside', 'mighty-press' ),
								},
							] }
						/>
						<SelectField
							label={ __( 'Tab alignment', 'mighty-press' ) }
							path="justify"
							attrs={ attrs }
							options={ [
								{
									value: 'left',
									label: __( 'Left', 'mighty-press' ),
								},
								{
									value: 'center',
									label: __( 'Center', 'mighty-press' ),
								},
								{
									value: 'right',
									label: __( 'Right', 'mighty-press' ),
								},
								{
									value: 'stretch',
									label: __( 'Fill', 'mighty-press' ),
								},
							] }
						/>
						<SizeField
							label={ __( 'Gap', 'mighty-press' ) }
							path="gap"
							attrs={ attrs }
						/>
					</PanelBody>
				}
				style={
					<>
						<ColorsPanel
							{ ...props }
							initialOpen
							fields={ [
								{
									key: 'tab',
									label: __( 'Tab text', 'mighty-press' ),
								},
								{
									key: 'tabActive',
									label: __(
										'Active tab text',
										'mighty-press'
									),
								},
								{
									key: 'indicator',
									label: __(
										'Active tab line',
										'mighty-press'
									),
								},
								{
									key: 'text',
									label: __( 'Panel text', 'mighty-press' ),
								},
								{
									key: 'background',
									label: __(
										'Panel background',
										'mighty-press'
									),
								},
							] }
						/>
						<TypographyPanel { ...props } initialOpen={ false } />
						<BorderPanel { ...props } />
					</>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<div { ...blockProps }>
				<div className="mighty-press-tabs__list" role="tablist">
					{ tabs.map( ( tab, index ) => (
						// eslint-disable-next-line jsx-a11y/click-events-have-key-events -- The title inside is a text field; keyboard users select tabs from List View.
						<div
							key={ tab.clientId }
							role="tab"
							tabIndex={ -1 }
							aria-selected={ index === current }
							className="mighty-press-tabs__tab"
							onClick={ () => setActive( index ) }
						>
							<RichText
								tagName="span"
								value={ tab.attributes.title }
								allowedFormats={ [
									'core/bold',
									'core/italic',
								] }
								placeholder={ sprintf(
									/* translators: %d: tab number. */
									__( 'Tab %d', 'mighty-press' ),
									index + 1
								) }
								onChange={ ( title ) =>
									updateBlockAttributes( tab.clientId, {
										title,
									} )
								}
							/>
						</div>
					) ) }
					<Button
						icon={ plus }
						size="small"
						label={ __( 'Add tab', 'mighty-press' ) }
						onClick={ () => {
							insertBlock(
								createBlock( 'mighty-press/tab', {}, [
									createBlock( 'mighty-press/text' ),
								] ),
								tabs.length,
								clientId,
								false
							);
							setActive( tabs.length );
						} }
					/>
				</div>
				<div { ...innerBlocksProps } />
				{ activeId && (
					<style>
						{ `[data-block="${ clientId }"] > .mighty-press-tabs__panels > [data-block]:not([data-block="${ activeId }"]) { display: none; }` }
					</style>
				) }
			</div>
		</>
	);
}
