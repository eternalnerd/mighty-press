import { __ } from '@wordpress/i18n';
import {
	PanelBody,
	RangeControl,
	SelectControl,
	TextareaControl,
	ToggleControl,
} from '@wordpress/components';
import map from '../../../schema/blocks/marquee.json';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	SizeField,
	TypographyPanel,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
	MightyIcon,
} from '@mighty-press/editor';

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const items = ( attributes.items || [] ).filter(
		( item ) => typeof item === 'string' && item.trim()
	);
	const separator = attributes.separator || 'dot';
	const direction = attributes.direction === 'right' ? 'right' : 'left';
	const blockProps = useMightyBlockProps( map, props, {
		className: [
			'is-editor',
			`is-direction-${ direction }`,
			`is-separator-${ separator }`,
		],
	} );
	let mark = <span className="mighty-press-marquee__mark" />;
	if ( separator === 'star' ) {
		mark = <MightyIcon name="star-filled" />;
	} else if ( separator === 'none' ) {
		mark = null;
	}
	const shown = items.length
		? items
		: [ __( 'Add items in the sidebar', 'mighty-press' ) ];

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Marquee', 'mighty-press' ) }>
						<TextareaControl
							__nextHasNoMarginBottom
							label={ __(
								'Items (one per line)',
								'mighty-press'
							) }
							value={ ( attributes.items || [] ).join( '\n' ) }
							onChange={ ( text ) =>
								setAttributes( { items: text.split( '\n' ) } )
							}
						/>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Separator', 'mighty-press' ) }
							value={ separator }
							options={ [
								{
									value: 'dot',
									label: __( 'Dot', 'mighty-press' ),
								},
								{
									value: 'star',
									label: __( 'Star', 'mighty-press' ),
								},
								{
									value: 'line',
									label: __( 'Line', 'mighty-press' ),
								},
								{
									value: 'none',
									label: __( 'None', 'mighty-press' ),
								},
							] }
							onChange={ ( next ) =>
								setAttributes( { separator: next } )
							}
						/>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Direction', 'mighty-press' ) }
							value={ direction }
							options={ [
								{
									value: 'left',
									label: __( 'To the left', 'mighty-press' ),
								},
								{
									value: 'right',
									label: __( 'To the right', 'mighty-press' ),
								},
							] }
							onChange={ ( next ) =>
								setAttributes( { direction: next } )
							}
						/>
						<RangeControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Seconds per loop', 'mighty-press' ) }
							help={ __(
								'Higher is slower. Under reduced motion the items stand still.',
								'mighty-press'
							) }
							min={ 5 }
							max={ 300 }
							value={ attributes.speed || 30 }
							onChange={ ( speed ) =>
								setAttributes( { speed: speed || 30 } )
							}
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Pause on hover', 'mighty-press' ) }
							checked={ !! attributes.pauseOnHover }
							onChange={ ( pauseOnHover ) =>
								setAttributes( { pauseOnHover } )
							}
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
									key: 'text',
									label: __( 'Text', 'mighty-press' ),
								},
								{
									key: 'background',
									label: __( 'Background', 'mighty-press' ),
								},
								{
									key: 'separator',
									label: __( 'Separator', 'mighty-press' ),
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
				<div className="mighty-press-marquee__track">
					<ul className="mighty-press-marquee__group">
						{ shown.map( ( item, i ) => (
							<li
								key={ i }
								className="mighty-press-marquee__item"
							>
								{ item }
								{ mark && (
									<span
										className="mighty-press-marquee__separator"
										aria-hidden="true"
									>
										{ mark }
									</span>
								) }
							</li>
						) ) }
					</ul>
				</div>
			</div>
		</>
	);
}
