import { __ } from '@wordpress/i18n';
import { useSelect } from '@wordpress/data';
import {
	BlockControls,
	BlockAlignmentControl,
	MediaPlaceholder,
	MediaReplaceFlow,
	RichText,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextareaControl,
} from '@wordpress/components';
import { image as icon } from '@wordpress/icons';
import map from '../../../schema/blocks/image.json';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	SelectField,
	SizeField,
	ColorField,
	RangeField,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
	LinkToolbar,
} from '@mighty-press/editor';

export const ASPECT_RATIOS = [
	'auto',
	'1/1',
	'4/3',
	'3/2',
	'16/9',
	'21/9',
	'3/4',
	'2/3',
	'9/16',
];

/**
 * The URL of a picked image in the chosen size.
 *
 * @param {Object} media    Media object from the library.
 * @param {string} sizeSlug Size name.
 * @return {string} URL.
 */
const sizeUrl = ( media, sizeSlug ) =>
	media?.sizes?.[ sizeSlug ]?.url ||
	media?.media_details?.sizes?.[ sizeSlug ]?.source_url ||
	media?.url ||
	'';

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const { url, alt, caption, id, sizeSlug } = attributes;
	const imageSizes = useSelect(
		( select ) => select( blockEditorStore ).getSettings().imageSizes || [],
		[]
	);
	const media = useSelect(
		( select ) => ( id ? select( 'core' ).getMedia( id ) : null ),
		[ id ]
	);
	const hasGlow =
		!! attributes.glow?.color || attributes.glow?.size !== undefined;
	const blockProps = useMightyBlockProps( map, props, {
		className: [
			attributes.align && `align${ attributes.align }`,
			hasGlow && 'has-glow',
		],
	} );
	const onSelect = ( picked ) =>
		setAttributes( {
			id: picked?.id,
			url: sizeUrl( picked, sizeSlug || 'large' ),
			alt: picked?.alt || alt || '',
		} );

	const inspector = (
		<InspectorTabs
			content={
				<PanelBody title={ __( 'Image', 'mighty-press' ) }>
					<TextareaControl
						__nextHasNoMarginBottom
						label={ __( 'Alternative text', 'mighty-press' ) }
						help={ __(
							'Describe the image for people who can’t see it. Leave empty if it is decorative.',
							'mighty-press'
						) }
						value={ alt }
						onChange={ ( next ) => setAttributes( { alt: next } ) }
					/>
					{ id && imageSizes.length > 0 && (
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Resolution', 'mighty-press' ) }
							value={ sizeSlug || 'large' }
							options={ imageSizes.map( ( size ) => ( {
								value: size.slug,
								label: size.name,
							} ) ) }
							onChange={ ( next ) =>
								setAttributes( {
									sizeSlug: next,
									url: media ? sizeUrl( media, next ) : url,
								} )
							}
						/>
					) }
					<SelectField
						label={ __( 'Aspect ratio', 'mighty-press' ) }
						path="aspectRatio"
						responsive
						attrs={ attrs }
						options={ ASPECT_RATIOS.map( ( value ) => ( {
							value,
							label:
								value === 'auto'
									? __( 'Original', 'mighty-press' )
									: value.replace( '/', ':' ),
						} ) ) }
					/>
					<SelectField
						label={ __( 'Fit', 'mighty-press' ) }
						path="objectFit"
						attrs={ attrs }
						options={ [
							{
								value: 'cover',
								label: __( 'Fill and crop', 'mighty-press' ),
							},
							{
								value: 'contain',
								label: __( 'Fit inside', 'mighty-press' ),
							},
						] }
					/>
					<SizeField
						label={ __( 'Width', 'mighty-press' ) }
						path="width"
						category="width"
						attrs={ attrs }
					/>
				</PanelBody>
			}
			style={
				<>
					<BorderPanel { ...props } />
					<PanelBody
						title={ __( 'Glow', 'mighty-press' ) }
						initialOpen={ hasGlow }
					>
						<ColorField
							label={ __( 'Glow color', 'mighty-press' ) }
							path="glow.color"
							attrs={ attrs }
						/>
						<RangeField
							label={ __( 'Glow size (px)', 'mighty-press' ) }
							path="glow.size"
							attrs={ attrs }
							min={ 0 }
							max={ 120 }
							fallback={ 24 }
						/>
					</PanelBody>
					<ColorsPanel
						{ ...props }
						fields={ [
							{
								key: 'caption',
								label: __( 'Caption color', 'mighty-press' ),
							},
						] }
					/>
				</>
			}
			advanced={ <AdvancedTab { ...props } padding={ false } /> }
		/>
	);

	if ( ! url ) {
		return (
			<>
				{ inspector }
				<div { ...blockProps }>
					<MediaPlaceholder
						icon={ icon }
						labels={ { title: __( 'Image', 'mighty-press' ) } }
						accept="image/*"
						allowedTypes={ [ 'image' ] }
						onSelect={ onSelect }
						onSelectURL={ ( next ) =>
							setAttributes( { id: undefined, url: next } )
						}
					/>
				</div>
			</>
		);
	}

	return (
		<>
			{ inspector }
			<BlockControls group="block">
				<BlockAlignmentControl
					value={ attributes.align }
					onChange={ ( align ) => setAttributes( { align } ) }
					controls={ [ 'left', 'center', 'right', 'wide', 'full' ] }
				/>
			</BlockControls>
			<BlockControls group="other">
				<MediaReplaceFlow
					mediaId={ id }
					mediaURL={ url }
					allowedTypes={ [ 'image' ] }
					accept="image/*"
					onSelect={ onSelect }
					onSelectURL={ ( next ) =>
						setAttributes( { id: undefined, url: next } )
					}
				/>
			</BlockControls>
			<LinkToolbar
				url={ attributes.href }
				opensInNewTab={ attributes.opensInNewTab }
				onChange={ ( next ) =>
					setAttributes( {
						href: next.url,
						opensInNewTab: next.opensInNewTab,
					} )
				}
			/>
			<figure { ...blockProps }>
				<img
					className="mighty-press-image__img"
					src={ url }
					alt={ alt }
				/>
				<RichText
					identifier="caption"
					tagName="figcaption"
					className="mighty-press-image__caption"
					value={ caption }
					onChange={ ( next ) => setAttributes( { caption: next } ) }
					placeholder={ __( 'Add caption', 'mighty-press' ) }
					allowedFormats={ [
						'core/bold',
						'core/italic',
						'core/link',
					] }
				/>
			</figure>
		</>
	);
}
