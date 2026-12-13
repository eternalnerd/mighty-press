import { __ } from '@wordpress/i18n';
import { useDispatch, useSelect } from '@wordpress/data';
import { createBlock } from '@wordpress/blocks';
import {
	useInnerBlocksProps,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import {
	Button,
	PanelBody,
	RangeControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import map from '../../../schema/blocks/slider.json';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	ResponsiveField,
	SizeField,
	ColorsPanel,
	AdvancedTab,
	MightyIcon,
} from '@mighty-press/editor';

const ALLOWED = [ 'mighty-press/slide' ];
const slideTemplate = () => [
	[ 'mighty-press/heading', { level: 3 } ],
	[ 'mighty-press/text', {} ],
];
const TEMPLATE = [
	[ 'mighty-press/slide', {}, slideTemplate() ],
	[ 'mighty-press/slide', {}, slideTemplate() ],
];

export default function Edit( props ) {
	const { attributes, setAttributes, clientId } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const count = useSelect(
		( select ) => select( blockEditorStore ).getBlockCount( clientId ),
		[ clientId ]
	);
	const { insertBlock } = useDispatch( blockEditorStore );
	const blockProps = useMightyBlockProps( map, props, {
		className: [ 'is-editor' ],
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: 'mighty-press-slider__track' },
		{
			allowedBlocks: ALLOWED,
			template: TEMPLATE,
			orientation: 'horizontal',
			renderAppender: false,
		}
	);
	const addSlide = () =>
		insertBlock(
			createBlock(
				'mighty-press/slide',
				{},
				slideTemplate().map( ( [ name, a ] ) => createBlock( name, a ) )
			),
			count,
			clientId
		);

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Slider', 'mighty-press' ) }>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __(
								'Name for screen readers',
								'mighty-press'
							) }
							placeholder={ __( 'Slides', 'mighty-press' ) }
							value={ attributes.label }
							onChange={ ( label ) => setAttributes( { label } ) }
						/>
						<ResponsiveField
							label={ __( 'Slides per view', 'mighty-press' ) }
							value={ attributes.perView }
							onChange={ ( perView ) =>
								setAttributes( { perView } )
							}
						>
							{ ( value, onChange, extra = {} ) => (
								<RangeControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									min={ 1 }
									max={ 6 }
									value={ value ?? extra.inherited ?? 1 }
									onChange={ ( next ) =>
										onChange( next ?? undefined )
									}
								/>
							) }
						</ResponsiveField>
						<SizeField
							label={ __( 'Gap', 'mighty-press' ) }
							path="gap"
							attrs={ attrs }
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Arrows', 'mighty-press' ) }
							checked={ !! attributes.arrows }
							onChange={ ( arrows ) =>
								setAttributes( { arrows } )
							}
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Dots', 'mighty-press' ) }
							checked={ !! attributes.dots }
							onChange={ ( dots ) => setAttributes( { dots } ) }
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Loop', 'mighty-press' ) }
							checked={ !! attributes.loop }
							onChange={ ( loop ) => setAttributes( { loop } ) }
						/>
						<RangeControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __(
								'Autoplay (seconds per slide)',
								'mighty-press'
							) }
							help={ __(
								'0 turns autoplay off. Visitors get a pause button; it never runs for people who prefer reduced motion.',
								'mighty-press'
							) }
							min={ 0 }
							max={ 30 }
							value={ attributes.autoplay || 0 }
							onChange={ ( autoplay ) =>
								setAttributes( { autoplay: autoplay || 0 } )
							}
						/>
					</PanelBody>
				}
				style={
					<ColorsPanel
						{ ...props }
						initialOpen
						fields={ [
							{
								key: 'controls',
								label: __( 'Arrows and dots', 'mighty-press' ),
							},
							{
								key: 'controlsBackground',
								label: __( 'Arrow background', 'mighty-press' ),
							},
						] }
					/>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<div { ...blockProps }>
				<div { ...innerBlocksProps } />
				<div className="mighty-press-slider__controls">
					{ attributes.arrows && (
						<span className="mighty-press-slider__arrow mighty-press-slider__prev">
							<MightyIcon name="chevron-left" />
						</span>
					) }
					<Button
						variant="secondary"
						size="compact"
						onClick={ addSlide }
					>
						{ __( 'Add slide', 'mighty-press' ) }
					</Button>
					{ attributes.arrows && (
						<span className="mighty-press-slider__arrow mighty-press-slider__next">
							<MightyIcon name="chevron-right" />
						</span>
					) }
				</div>
			</div>
		</>
	);
}
