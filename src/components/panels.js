/**
 * Shared Inspector panels. Every block composes these instead of building its
 * own controls (standard 6.3), so attribute groups stay identical (standard 5.4).
 */
import { __ } from '@wordpress/i18n';
import {
	PanelBody,
	SelectControl,
	TextControl,
	TextareaControl,
	ToggleControl,
	RangeControl,
	Button,
} from '@wordpress/components';
import { MediaUpload, MediaUploadCheck } from '@wordpress/block-editor';
import { bindAttributes } from '../utils/attributes';
import { textStyleOptions, canCustomCss } from '../utils/tokens';
import { Field, ResponsiveField } from './fields';
import {
	TokenColorPicker,
	TokenGradientPicker,
	TokenSizeControl,
	TokenSelectControl,
} from './token-controls';
import { BoxControl } from './box-control';

const TRANSFORMS = [
	{ value: '', label: __( 'Default', 'mighty-press' ) },
	{ value: 'none', label: __( 'None', 'mighty-press' ) },
	{ value: 'uppercase', label: __( 'Uppercase', 'mighty-press' ) },
	{ value: 'lowercase', label: __( 'Lowercase', 'mighty-press' ) },
	{ value: 'capitalize', label: __( 'Capitalize', 'mighty-press' ) },
];

const TEXTURES = [
	{ value: 'dots', label: __( 'Dots', 'mighty-press' ) },
	{ value: 'grid', label: __( 'Grid', 'mighty-press' ) },
	{ value: 'lines', label: __( 'Diagonal lines', 'mighty-press' ) },
	{ value: 'crosshatch', label: __( 'Crosshatch', 'mighty-press' ) },
	{ value: 'grain', label: __( 'Grain', 'mighty-press' ) },
];

const selectProps = {
	__next40pxDefaultSize: true,
	__nextHasNoMarginBottom: true,
	hideLabelFromVision: true,
};

/* Generic field helpers --------------------------------------------------- */

export function ColorField( { label, path, attrs, responsive = false } ) {
	const Wrapper = responsive ? ResponsiveField : Field;
	return (
		<Wrapper
			label={ label }
			value={ attrs.get( path ) }
			onChange={ ( v ) => attrs.set( path, v ) }
		>
			{ ( value, onChange, extra = {} ) => (
				<TokenColorPicker
					value={ value }
					onChange={ onChange }
					inherited={ extra.inherited }
				/>
			) }
		</Wrapper>
	);
}

export function SizeField( {
	label,
	path,
	attrs,
	category = 'space',
	responsive = true,
} ) {
	const Wrapper = responsive ? ResponsiveField : Field;
	return (
		<Wrapper
			label={ label }
			value={ attrs.get( path ) }
			onChange={ ( v ) => attrs.set( path, v ) }
		>
			{ ( value, onChange, extra = {} ) => (
				<TokenSizeControl
					category={ category }
					value={ value }
					onChange={ onChange }
					inherited={ extra.inherited }
				/>
			) }
		</Wrapper>
	);
}

export function TokenSelectField( { label, path, attrs, category } ) {
	return (
		<Field
			label={ label }
			value={ attrs.get( path ) }
			onChange={ ( v ) => attrs.set( path, v ) }
		>
			{ ( value, onChange ) => (
				<TokenSelectControl
					category={ category }
					label={ label }
					value={ value }
					onChange={ onChange }
				/>
			) }
		</Field>
	);
}

export function SelectField( {
	label,
	path,
	attrs,
	options,
	responsive = false,
} ) {
	const Wrapper = responsive ? ResponsiveField : Field;
	return (
		<Wrapper
			label={ label }
			value={ attrs.get( path ) }
			onChange={ ( v ) => attrs.set( path, v ) }
		>
			{ ( value, onChange, extra = {} ) => (
				<SelectControl
					{ ...selectProps }
					label={ label }
					value={ value ?? '' }
					options={ [
						{
							value: '',
							label:
								extra.inherited !== undefined
									? __( 'Inherit', 'mighty-press' )
									: __( 'Default', 'mighty-press' ),
						},
						...options,
					] }
					onChange={ ( next ) => onChange( next || undefined ) }
				/>
			) }
		</Wrapper>
	);
}

export function RangeField( {
	label,
	path,
	attrs,
	min,
	max,
	step = 1,
	fallback,
} ) {
	return (
		<Field
			label={ label }
			value={ attrs.get( path ) }
			onChange={ ( v ) => attrs.set( path, v ) }
		>
			{ ( value, onChange ) => (
				<RangeControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					min={ min }
					max={ max }
					step={ step }
					value={ value ?? fallback }
					onChange={ ( next ) => onChange( next ?? undefined ) }
				/>
			) }
		</Field>
	);
}

export function BoxField( {
	label,
	path,
	attrs,
	category = 'space',
	corners = false,
} ) {
	return (
		<ResponsiveField
			label={ label }
			value={ attrs.get( path ) }
			onChange={ ( v ) => attrs.set( path, v ) }
		>
			{ ( value, onChange, { inherited } ) => (
				<BoxControl
					value={ value }
					onChange={ onChange }
					category={ category }
					corners={ corners }
					inherited={ inherited }
				/>
			) }
		</ResponsiveField>
	);
}

/* Panels ------------------------------------------------------------------ */

export function TypographyPanel( {
	attributes,
	setAttributes,
	defaultPreset,
	initialOpen = true,
} ) {
	const attrs = bindAttributes( attributes, setAttributes );
	return (
		<PanelBody
			title={ __( 'Typography', 'mighty-press' ) }
			initialOpen={ initialOpen }
		>
			<Field
				label={ __( 'Text style', 'mighty-press' ) }
				value={ attrs.get( 'typography.preset' ) }
				onChange={ ( v ) => attrs.set( 'typography.preset', v ) }
			>
				{ ( value, onChange ) => (
					<SelectControl
						{ ...selectProps }
						label={ __( 'Text style', 'mighty-press' ) }
						value={ value || defaultPreset }
						options={ textStyleOptions() }
						onChange={ ( next ) =>
							onChange(
								next === defaultPreset ? undefined : next
							)
						}
					/>
				) }
			</Field>
			<SizeField
				label={ __( 'Size', 'mighty-press' ) }
				path="typography.size"
				category="size.text"
				attrs={ attrs }
			/>
			<TokenSelectField
				label={ __( 'Font', 'mighty-press' ) }
				path="typography.family"
				category="font"
				attrs={ attrs }
			/>
			<TokenSelectField
				label={ __( 'Weight', 'mighty-press' ) }
				path="typography.weight"
				category="weight"
				attrs={ attrs }
			/>
			<TokenSelectField
				label={ __( 'Line height', 'mighty-press' ) }
				path="typography.lineHeight"
				category="leading"
				attrs={ attrs }
			/>
			<TokenSelectField
				label={ __( 'Letter spacing', 'mighty-press' ) }
				path="typography.letterSpacing"
				category="tracking"
				attrs={ attrs }
			/>
			<SelectField
				label={ __( 'Letter case', 'mighty-press' ) }
				path="typography.transform"
				options={ TRANSFORMS.slice( 1 ) }
				attrs={ attrs }
			/>
		</PanelBody>
	);
}

/**
 * @param {Object}   props
 * @param {Object}   props.attributes    Block attributes.
 * @param {Function} props.setAttributes Setter.
 * @param {Array}    props.fields        [ { key, label } ] under the `colors` group.
 * @param {boolean}  props.initialOpen   Open by default.
 */
export function ColorsPanel( {
	attributes,
	setAttributes,
	fields,
	initialOpen = false,
} ) {
	const attrs = bindAttributes( attributes, setAttributes );
	return (
		<PanelBody
			title={ __( 'Colors', 'mighty-press' ) }
			initialOpen={ initialOpen }
		>
			{ fields.map( ( { key, label } ) => (
				<ColorField
					key={ key }
					label={ label }
					path={ `colors.${ key }` }
					attrs={ attrs }
				/>
			) ) }
		</PanelBody>
	);
}

export function SpacingPanel( {
	attributes,
	setAttributes,
	padding = true,
	margin = true,
	initialOpen = false,
	children,
} ) {
	const attrs = bindAttributes( attributes, setAttributes );
	return (
		<PanelBody
			title={ __( 'Spacing', 'mighty-press' ) }
			initialOpen={ initialOpen }
		>
			{ padding && (
				<BoxField
					label={ __( 'Padding', 'mighty-press' ) }
					path="spacing.padding"
					attrs={ attrs }
				/>
			) }
			{ margin && (
				<BoxField
					label={ __( 'Margin', 'mighty-press' ) }
					path="spacing.margin"
					attrs={ attrs }
				/>
			) }
			{ children }
		</PanelBody>
	);
}

export function BorderPanel( {
	attributes,
	setAttributes,
	style = true,
	shadow = true,
} ) {
	const attrs = bindAttributes( attributes, setAttributes );
	return (
		<PanelBody
			title={ __( 'Border & shadow', 'mighty-press' ) }
			initialOpen={ false }
		>
			<Field
				label={ __( 'Border width', 'mighty-press' ) }
				value={ attrs.get( 'border.width' ) }
				onChange={ ( v ) => attrs.set( 'border.width', v ) }
			>
				{ ( value, onChange ) => (
					<TextControl
						{ ...selectProps }
						label={ __( 'Border width', 'mighty-press' ) }
						placeholder="1px"
						value={ value?.custom ?? '' }
						onChange={ ( next ) =>
							onChange( next ? { custom: next } : undefined )
						}
					/>
				) }
			</Field>
			{ style && (
				<SelectField
					label={ __( 'Border style', 'mighty-press' ) }
					path="border.style"
					attrs={ attrs }
					options={ [
						{ value: 'none', label: __( 'None', 'mighty-press' ) },
						{
							value: 'solid',
							label: __( 'Solid', 'mighty-press' ),
						},
						{
							value: 'dashed',
							label: __( 'Dashed', 'mighty-press' ),
						},
						{
							value: 'dotted',
							label: __( 'Dotted', 'mighty-press' ),
						},
						{
							value: 'double',
							label: __( 'Double', 'mighty-press' ),
						},
					] }
				/>
			) }
			{ style && (
				<ColorField
					label={ __( 'Border color', 'mighty-press' ) }
					path="border.color"
					attrs={ attrs }
				/>
			) }
			<BoxField
				label={ __( 'Corner radius', 'mighty-press' ) }
				path="border.radius"
				category="radius"
				corners
				attrs={ attrs }
			/>
			{ shadow && (
				<TokenSelectField
					label={ __( 'Shadow', 'mighty-press' ) }
					path="shadow"
					category="shadow"
					attrs={ attrs }
				/>
			) }
		</PanelBody>
	);
}

export function BackgroundPanel( { attributes, setAttributes } ) {
	const attrs = bindAttributes( attributes, setAttributes );
	const image = attrs.get( 'background.image' );
	const texture = attrs.get( 'background.texture' );
	return (
		<PanelBody
			title={ __( 'Background', 'mighty-press' ) }
			initialOpen={ false }
		>
			<ColorField
				label={ __( 'Background color', 'mighty-press' ) }
				path="colors.background"
				attrs={ attrs }
			/>
			<Field
				label={ __( 'Gradient', 'mighty-press' ) }
				value={ attrs.get( 'background.gradient' ) }
				onChange={ ( v ) => attrs.set( 'background.gradient', v ) }
			>
				{ ( value, onChange ) => (
					<TokenGradientPicker
						value={ value }
						onChange={ onChange }
					/>
				) }
			</Field>
			<Field
				label={ __( 'Background image', 'mighty-press' ) }
				value={ image }
				onChange={ ( v ) => attrs.set( 'background.image', v ) }
			>
				{ ( value, onChange ) => (
					<MediaUploadCheck>
						<MediaUpload
							allowedTypes={ [ 'image' ] }
							value={ value?.id }
							onSelect={ ( media ) =>
								onChange( { id: media.id, url: media.url } )
							}
							render={ ( { open } ) => (
								<div className="mighty-press-media">
									{ value?.url && (
										<img
											src={ value.url }
											alt=""
											className="mighty-press-media__preview"
										/>
									) }
									<Button
										variant="secondary"
										onClick={ open }
									>
										{ value?.url
											? __(
													'Replace image',
													'mighty-press'
												)
											: __(
													'Choose image',
													'mighty-press'
												) }
									</Button>
								</div>
							) }
						/>
					</MediaUploadCheck>
				) }
			</Field>
			{ image?.url && (
				<>
					<SelectField
						label={ __( 'Image position', 'mighty-press' ) }
						path="background.position"
						attrs={ attrs }
						options={ [
							{
								value: 'center center',
								label: __( 'Center', 'mighty-press' ),
							},
							{
								value: 'top center',
								label: __( 'Top', 'mighty-press' ),
							},
							{
								value: 'bottom center',
								label: __( 'Bottom', 'mighty-press' ),
							},
							{
								value: 'center left',
								label: __( 'Left', 'mighty-press' ),
							},
							{
								value: 'center right',
								label: __( 'Right', 'mighty-press' ),
							},
						] }
					/>
					<SelectField
						label={ __( 'Image size', 'mighty-press' ) }
						path="background.size"
						attrs={ attrs }
						options={ [
							{
								value: 'cover',
								label: __( 'Cover', 'mighty-press' ),
							},
							{
								value: 'contain',
								label: __( 'Contain', 'mighty-press' ),
							},
							{
								value: 'auto',
								label: __( 'Original size', 'mighty-press' ),
							},
						] }
					/>
					<SelectField
						label={ __( 'Repeat', 'mighty-press' ) }
						path="background.repeat"
						attrs={ attrs }
						options={ [
							{
								value: 'no-repeat',
								label: __( 'No repeat', 'mighty-press' ),
							},
							{
								value: 'repeat',
								label: __( 'Repeat', 'mighty-press' ),
							},
						] }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						className="mighty-press-field"
						label={ __( 'Fixed while scrolling', 'mighty-press' ) }
						help={ __(
							'The image stays put and the page scrolls past it. Scrolls normally on iPhone and iPad, which can’t do this.',
							'mighty-press'
						) }
						checked={ !! attrs.get( 'background.fixed' ) }
						onChange={ ( on ) =>
							attrs.set( 'background.fixed', on || undefined )
						}
					/>
				</>
			) }
			<ColorField
				label={ __( 'Overlay color', 'mighty-press' ) }
				path="background.overlayColor"
				attrs={ attrs }
			/>
			{ attrs.get( 'background.overlayColor' ) && (
				<RangeField
					label={ __( 'Overlay opacity', 'mighty-press' ) }
					path="background.overlayOpacity"
					attrs={ attrs }
					min={ 0 }
					max={ 1 }
					step={ 0.05 }
					fallback={ 0.5 }
				/>
			) }
			<SelectField
				label={ __( 'Texture', 'mighty-press' ) }
				path="background.texture"
				attrs={ attrs }
				options={ TEXTURES }
			/>
			{ texture && (
				<>
					<ColorField
						label={ __( 'Texture color', 'mighty-press' ) }
						path="background.textureColor"
						attrs={ attrs }
					/>
					<RangeField
						label={ __( 'Texture opacity', 'mighty-press' ) }
						path="background.textureOpacity"
						attrs={ attrs }
						min={ 0 }
						max={ 1 }
						step={ 0.05 }
						fallback={ 0.15 }
					/>
					<RangeField
						label={ __( 'Texture scale (px)', 'mighty-press' ) }
						path="background.textureScale"
						attrs={ attrs }
						min={ 4 }
						max={ 200 }
						fallback={ 24 }
					/>
				</>
			) }
		</PanelBody>
	);
}

export function VisibilityPanel( { attributes, setAttributes } ) {
	const attrs = bindAttributes( attributes, setAttributes );
	const toggles = [
		[ 'hideOnDesktop', __( 'Hide on desktop', 'mighty-press' ) ],
		[ 'hideOnTablet', __( 'Hide on tablet', 'mighty-press' ) ],
		[ 'hideOnMobile', __( 'Hide on mobile', 'mighty-press' ) ],
	];
	return (
		<PanelBody
			title={ __( 'Visibility', 'mighty-press' ) }
			initialOpen={ false }
		>
			{ toggles.map( ( [ key, label ] ) => (
				<ToggleControl
					__nextHasNoMarginBottom
					key={ key }
					label={ label }
					checked={ !! attrs.get( `visibility.${ key }` ) }
					onChange={ ( on ) =>
						attrs.set( `visibility.${ key }`, on || undefined )
					}
				/>
			) ) }
		</PanelBody>
	);
}

export function AdvancedPanel( { attributes, setAttributes } ) {
	return (
		<PanelBody title={ __( 'Advanced', 'mighty-press' ) } initialOpen>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'HTML anchor', 'mighty-press' ) }
				help={ __(
					'Lets you link to this block with #anchor.',
					'mighty-press'
				) }
				value={ attributes.anchor || '' }
				onChange={ ( anchor ) =>
					setAttributes( {
						anchor: anchor.replace( /[^\w-]/g, '-' ) || undefined,
					} )
				}
			/>
			{ canCustomCss() && (
				<TextareaControl
					__nextHasNoMarginBottom
					className="mighty-press-custom-css"
					label={ __( 'Custom CSS', 'mighty-press' ) }
					help={ __(
						'Use "selector" to target this block, e.g. selector:hover { opacity: .8 }',
						'mighty-press'
					) }
					value={ attributes.customCss || '' }
					onChange={ ( customCss ) =>
						setAttributes( { customCss: customCss || undefined } )
					}
				/>
			) }
		</PanelBody>
	);
}

/**
 * The standard Advanced tab: spacing, visibility, anchor and custom CSS.
 *
 * @param {Object} props Block edit props plus spacing options.
 */
export function AdvancedTab( props ) {
	return (
		<>
			<SpacingPanel { ...props } initialOpen />
			<VisibilityPanel { ...props } />
			<AdvancedPanel { ...props } />
		</>
	);
}
