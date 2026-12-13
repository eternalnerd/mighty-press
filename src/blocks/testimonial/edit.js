import { __, sprintf } from '@wordpress/i18n';
import {
	RichText,
	MediaUpload,
	MediaUploadCheck,
} from '@wordpress/block-editor';
import {
	Button,
	PanelBody,
	RangeControl,
	SelectControl,
} from '@wordpress/components';
import map from '../../../schema/blocks/testimonial.json';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	SelectField,
	TypographyPanel,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
	MightyIcon,
} from '@mighty-press/editor';

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const layout = attributes.layout === 'side' ? 'side' : 'stacked';
	const rating = Math.min(
		5,
		Math.max( 0, Math.round( attributes.rating || 0 ) )
	);
	const blockProps = useMightyBlockProps( map, props, {
		className: [ `is-layout-${ layout }` ],
	} );

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Testimonial', 'mighty-press' ) }>
						<MediaUploadCheck>
							<MediaUpload
								allowedTypes={ [ 'image' ] }
								value={ attributes.imageId }
								onSelect={ ( media ) =>
									setAttributes( {
										imageId: media.id,
										imageUrl:
											media.sizes?.thumbnail?.url ||
											media.url,
									} )
								}
								render={ ( { open } ) => (
									<Button
										variant="secondary"
										onClick={ open }
									>
										{ attributes.imageUrl
											? __(
													'Replace photo',
													'mighty-press'
												)
											: __(
													'Add photo',
													'mighty-press'
												) }
									</Button>
								) }
							/>
						</MediaUploadCheck>
						{ attributes.imageUrl && (
							<Button
								variant="link"
								isDestructive
								onClick={ () =>
									setAttributes( {
										imageId: undefined,
										imageUrl: '',
									} )
								}
							>
								{ __( 'Remove photo', 'mighty-press' ) }
							</Button>
						) }
						<RangeControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Star rating', 'mighty-press' ) }
							help={ __( '0 hides the stars.', 'mighty-press' ) }
							min={ 0 }
							max={ 5 }
							value={ rating }
							onChange={ ( next ) =>
								setAttributes( { rating: next || 0 } )
							}
						/>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Layout', 'mighty-press' ) }
							value={ layout }
							options={ [
								{
									value: 'stacked',
									label: __( 'Stacked', 'mighty-press' ),
								},
								{
									value: 'side',
									label: __(
										'Photo beside the quote',
										'mighty-press'
									),
								},
							] }
							onChange={ ( next ) =>
								setAttributes( { layout: next } )
							}
						/>
						<SelectField
							label={ __( 'Text alignment', 'mighty-press' ) }
							path="textAlign"
							responsive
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
							] }
						/>
					</PanelBody>
				}
				style={
					<>
						<ColorsPanel
							{ ...props }
							scheme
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
									key: 'name',
									label: __( 'Name', 'mighty-press' ),
								},
								{
									key: 'rating',
									label: __( 'Stars', 'mighty-press' ),
								},
							] }
						/>
						<TypographyPanel { ...props } initialOpen={ false } />
						<BorderPanel { ...props } />
					</>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<figure { ...blockProps }>
				{ rating > 0 && (
					<div
						className="mighty-press-testimonial__rating"
						role="img"
						aria-label={ sprintf(
							/* translators: %d: number of stars. */
							__( 'Rated %d out of 5', 'mighty-press' ),
							rating
						) }
					>
						{ [ 1, 2, 3, 4, 5 ].map( ( n ) => (
							<MightyIcon
								key={ n }
								name={
									n <= rating ? 'star-filled' : 'star-empty'
								}
							/>
						) ) }
					</div>
				) }
				<blockquote className="mighty-press-testimonial__quote">
					<RichText
						identifier="quote"
						tagName="p"
						value={ attributes.quote }
						onChange={ ( quote ) => setAttributes( { quote } ) }
						placeholder={ __( 'What they said…', 'mighty-press' ) }
					/>
				</blockquote>
				<figcaption className="mighty-press-testimonial__author">
					{ attributes.imageUrl && (
						<img
							className="mighty-press-testimonial__avatar"
							src={ attributes.imageUrl }
							alt=""
						/>
					) }
					<span className="mighty-press-testimonial__meta">
						<RichText
							identifier="name"
							tagName="cite"
							className="mighty-press-testimonial__name"
							value={ attributes.name }
							allowedFormats={ [] }
							onChange={ ( name ) => setAttributes( { name } ) }
							placeholder={ __( 'Name', 'mighty-press' ) }
						/>
						<RichText
							identifier="role"
							tagName="span"
							className="mighty-press-testimonial__role"
							value={ attributes.role }
							allowedFormats={ [] }
							onChange={ ( role ) => setAttributes( { role } ) }
							placeholder={ __(
								'Role or company',
								'mighty-press'
							) }
						/>
					</span>
				</figcaption>
			</figure>
		</>
	);
}
