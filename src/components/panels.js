/**
 * Shared Inspector panels. Every block composes these instead of building its
 * own controls (standard 6.3), so attribute groups stay identical (standard 5.4).
 */
import { __, sprintf } from '@wordpress/i18n';
import {
	PanelBody,
	SelectControl,
	TextControl,
	TextareaControl,
	ToggleControl,
	RangeControl,
	Button,
	CheckboxControl,
} from '@wordpress/components';
import { MediaUpload, MediaUploadCheck } from '@wordpress/block-editor';
import { bindAttributes } from '../utils/attributes';
import { HTML_ATTRIBUTE_NAME } from '../utils/wrapper';
import { textStyleOptions, canCustomCss, schemeOptions } from '../utils/tokens';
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
	{ value: 'custom', label: __( 'Your own image', 'mighty-press' ) },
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
 * @param {boolean}  props.scheme        Show the Color scheme field (blocks with a `scheme` attribute).
 */
export function ColorsPanel( {
	attributes,
	setAttributes,
	fields,
	initialOpen = false,
	scheme = false,
} ) {
	const attrs = bindAttributes( attributes, setAttributes );
	const schemes = scheme ? schemeOptions() : [];
	return (
		<PanelBody
			title={ __( 'Colors', 'mighty-press' ) }
			initialOpen={ initialOpen }
		>
			{ schemes.length > 0 && (
				<SelectField
					label={ __( 'Color scheme', 'mighty-press' ) }
					path="scheme"
					attrs={ attrs }
					options={ schemes }
				/>
			) }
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

/**
 * Choose or replace an image from the media library; stores { id, url }.
 *
 * @param {Object}   props
 * @param {Object}   props.value    Current { id, url }.
 * @param {Function} props.onChange Receives { id, url }.
 */
function ImagePicker( { value, onChange } ) {
	return (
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
						<Button variant="secondary" onClick={ open }>
							{ value?.url
								? __( 'Replace image', 'mighty-press' )
								: __( 'Choose image', 'mighty-press' ) }
						</Button>
					</div>
				) }
			/>
		</MediaUploadCheck>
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
					<ImagePicker value={ value } onChange={ onChange } />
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
					{ ! attrs.get( 'background.fixed' ) && (
						<ToggleControl
							__nextHasNoMarginBottom
							className="mighty-press-field"
							label={ __( 'Parallax', 'mighty-press' ) }
							help={ __(
								'The image drifts gently as the page scrolls. Still for visitors who prefer less motion, and in browsers that can’t do it.',
								'mighty-press'
							) }
							checked={ !! attrs.get( 'background.parallax' ) }
							onChange={ ( on ) =>
								attrs.set(
									'background.parallax',
									on || undefined
								)
							}
						/>
					) }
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
			{ texture === 'custom' && (
				<Field
					label={ __( 'Texture image', 'mighty-press' ) }
					help={ __(
						'A PNG with transparency (or SVG, if your site allows SVG uploads). Only its shape counts: it is painted in the texture color and repeated.',
						'mighty-press'
					) }
					value={ attrs.get( 'background.textureImage' ) }
					onChange={ ( v ) =>
						attrs.set( 'background.textureImage', v )
					}
				>
					{ ( value, onChange ) => (
						<ImagePicker value={ value } onChange={ onChange } />
					) }
				</Field>
			) }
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
						max={ 400 }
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
			<ConditionsControl attrs={ attrs } />
		</PanelBody>
	);
}

/**
 * "Show only when" conditions (standard 6.12), checked on the server.
 *
 * @param {Object} props
 * @param {Object} props.attrs Bound attributes.
 */
export function ConditionsControl( { attrs } ) {
	const data = window.mightyPress?.conditions || {};
	const presets = Object.entries( data.presets || {} );
	const options = Object.entries( data.options || {} );
	const path = ( key ) => `visibility.conditions.${ key }`;
	const chosen = attrs.get( path( 'presets' ) ) || [];
	return (
		<fieldset className="mighty-press-conditions">
			<legend>{ __( 'Show only when', 'mighty-press' ) }</legend>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				type="datetime-local"
				label={ __( 'From', 'mighty-press' ) }
				value={ attrs.get( path( 'from' ) ) || '' }
				onChange={ ( v ) =>
					attrs.set( path( 'from' ), v || undefined )
				}
			/>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				type="datetime-local"
				label={ __( 'Until', 'mighty-press' ) }
				value={ attrs.get( path( 'until' ) ) || '' }
				onChange={ ( v ) =>
					attrs.set( path( 'until' ), v || undefined )
				}
			/>
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Visitor', 'mighty-press' ) }
				value={ attrs.get( path( 'user' ) ) || '' }
				options={ [
					{ value: '', label: __( 'Anyone', 'mighty-press' ) },
					{ value: 'in', label: __( 'Logged in', 'mighty-press' ) },
					{
						value: 'out',
						label: __( 'Logged out', 'mighty-press' ),
					},
				] }
				onChange={ ( v ) =>
					attrs.set( path( 'user' ), v || undefined )
				}
			/>
			{ options.length > 0 && (
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Switch', 'mighty-press' ) }
					value={ attrs.get( path( 'option' ) ) || '' }
					options={ [
						{ value: '', label: __( 'Any', 'mighty-press' ) },
						...options.flatMap( ( [ key, label ] ) => [
							{
								value: key,
								label: sprintf(
									/* translators: %s: switch name. */
									__( '%s is on', 'mighty-press' ),
									label
								),
							},
							{
								value: '!' + key,
								label: sprintf(
									/* translators: %s: switch name. */
									__( '%s is off', 'mighty-press' ),
									label
								),
							},
						] ),
					] }
					onChange={ ( v ) =>
						attrs.set( path( 'option' ), v || undefined )
					}
				/>
			) }
			{ presets.length > 0 && (
				<div className="mighty-press-conditions__presets">
					<p>{ __( 'Style preset is one of', 'mighty-press' ) }</p>
					{ presets.map( ( [ key, label ] ) => (
						<CheckboxControl
							__nextHasNoMarginBottom
							key={ key }
							label={ label || key }
							checked={ chosen.includes( key ) }
							onChange={ ( on ) => {
								const next = on
									? [ ...chosen, key ]
									: chosen.filter( ( k ) => k !== key );
								attrs.set(
									path( 'presets' ),
									next.length ? next : undefined
								);
							} }
						/>
					) ) }
				</div>
			) }
		</fieldset>
	);
}

/**
 * Custom HTML attributes (`data-*`, `aria-*`, role, title, lang, dir,
 * tabindex) as name/value rows (standard 6.10).
 *
 * @param {Object}   props
 * @param {Array}    props.value    [ { name, value } ].
 * @param {Function} props.onChange Change handler.
 */
export function HtmlAttributesControl( { value, onChange } ) {
	const rows = Array.isArray( value ) ? value : [];
	const update = ( index, patch ) =>
		onChange(
			rows.map( ( row, i ) =>
				i === index ? { ...row, ...patch } : row
			)
		);
	return (
		<fieldset className="mighty-press-html-attributes">
			<legend>{ __( 'HTML attributes', 'mighty-press' ) }</legend>
			{ rows.map( ( row, index ) => {
				const name = ( row.name || '' ).trim().toLowerCase();
				const invalid =
					name !== '' && ! HTML_ATTRIBUTE_NAME.test( name );
				return (
					<div
						key={ index }
						className="mighty-press-html-attributes__row"
					>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Attribute name', 'mighty-press' ) }
							hideLabelFromVision
							placeholder="data-name"
							value={ row.name || '' }
							onChange={ ( next ) =>
								update( index, { name: next } )
							}
							help={
								invalid
									? __(
											'Not allowed: use data-*, aria-*, role, title, lang, dir or tabindex.',
											'mighty-press'
										)
									: undefined
							}
						/>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Attribute value', 'mighty-press' ) }
							hideLabelFromVision
							placeholder={ __( 'value', 'mighty-press' ) }
							value={ row.value || '' }
							onChange={ ( next ) =>
								update( index, { value: next } )
							}
						/>
						<Button
							size="small"
							icon="no-alt"
							label={ __( 'Remove attribute', 'mighty-press' ) }
							onClick={ () =>
								onChange(
									rows.filter( ( _, i ) => i !== index )
								)
							}
						/>
					</div>
				);
			} ) }
			<Button
				variant="secondary"
				size="compact"
				onClick={ () =>
					onChange( [ ...rows, { name: '', value: '' } ] )
				}
			>
				{ __( 'Add HTML attribute', 'mighty-press' ) }
			</Button>
		</fieldset>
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
			<HtmlAttributesControl
				value={ attributes.htmlAttributes }
				onChange={ ( htmlAttributes ) =>
					setAttributes( {
						htmlAttributes: htmlAttributes.length
							? htmlAttributes
							: undefined,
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
/**
 * Hover effect and entrance animation (standard 6.16), for every block.
 *
 * @param {Object}   props
 * @param {Object}   props.attributes    Block attributes.
 * @param {Function} props.setAttributes Setter.
 */
export function MotionPanel( { attributes, setAttributes } ) {
	const attrs = bindAttributes( attributes, setAttributes );
	const entrance = attrs.get( 'motion.entrance' );
	const off = window.mightyPress?.animations === false;
	return (
		<PanelBody
			title={ __( 'Motion', 'mighty-press' ) }
			initialOpen={ !! attributes.motion }
		>
			{ off && (
				<p className="components-base-control__help">
					{ __(
						'Animations are turned off for this site (Settings → MightyPress), so visitors won’t see these.',
						'mighty-press'
					) }
				</p>
			) }
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'On hover', 'mighty-press' ) }
				value={ attrs.get( 'motion.hover' ) || '' }
				options={ [
					{ value: '', label: __( 'Nothing', 'mighty-press' ) },
					{ value: 'lift', label: __( 'Lift', 'mighty-press' ) },
					{ value: 'grow', label: __( 'Grow', 'mighty-press' ) },
					{ value: 'glow', label: __( 'Glow', 'mighty-press' ) },
					{ value: 'dim', label: __( 'Dim', 'mighty-press' ) },
				] }
				onChange={ ( v ) =>
					attrs.set( 'motion.hover', v || undefined )
				}
			/>
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'When it scrolls into view', 'mighty-press' ) }
				help={ __(
					'Plays once on the page. Visitors who prefer less motion see the block straight away.',
					'mighty-press'
				) }
				value={ entrance || '' }
				options={ [
					{ value: '', label: __( 'Nothing', 'mighty-press' ) },
					{ value: 'fade', label: __( 'Fade in', 'mighty-press' ) },
					{
						value: 'fade-up',
						label: __( 'Fade up', 'mighty-press' ),
					},
					{
						value: 'fade-down',
						label: __( 'Fade down', 'mighty-press' ),
					},
					{
						value: 'fade-left',
						label: __( 'Fade in from the right', 'mighty-press' ),
					},
					{
						value: 'fade-right',
						label: __( 'Fade in from the left', 'mighty-press' ),
					},
					{ value: 'zoom', label: __( 'Zoom in', 'mighty-press' ) },
				] }
				onChange={ ( v ) =>
					attrs.set( 'motion.entrance', v || undefined )
				}
			/>
			{ entrance && (
				<RangeControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Delay (ms)', 'mighty-press' ) }
					help={ __(
						'Stagger blocks side by side: 0, 150, 300…',
						'mighty-press'
					) }
					min={ 0 }
					max={ 3000 }
					step={ 50 }
					allowReset
					value={ attrs.get( 'motion.delay' ) }
					onChange={ ( v ) =>
						attrs.set( 'motion.delay', v || undefined )
					}
				/>
			) }
		</PanelBody>
	);
}

export function AdvancedTab( props ) {
	return (
		<>
			<SpacingPanel { ...props } initialOpen />
			<VisibilityPanel { ...props } />
			<MotionPanel { ...props } />
			<AdvancedPanel { ...props } />
		</>
	);
}
