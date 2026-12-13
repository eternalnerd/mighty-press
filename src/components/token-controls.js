import { __, sprintf } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import {
	Button,
	ColorPicker,
	Dropdown,
	GradientPicker,
	RangeControl,
	SelectControl,
	TextControl,
	// No stable unit input exists in WP 6.6; core blocks use this one too.
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis
	__experimentalUnitControl as UnitControl,
} from '@wordpress/components';
import { useSettings } from '@wordpress/block-editor';
import { tokenOptions, tokenColor } from '../utils/tokens';

const CUSTOM = '__custom';

/**
 * Token palette first, then a custom color (standard 6.2).
 *
 * With a token picked, an Opacity slider derives a translucent color from it
 * (`{ token, alpha }`, compiled to color-mix(); standard 5.1).
 *
 * @param {Object}   props
 * @param {Object}   props.value     { token, alpha? } | { custom }.
 * @param {Function} props.onChange  Change handler.
 * @param {Object}   props.inherited Value inherited from a larger device.
 * @param {boolean}  props.alpha     Offer the Opacity slider (default true).
 */
export function TokenColorPicker( {
	value,
	onChange,
	inherited,
	alpha = true,
} ) {
	const options = tokenOptions( 'color' );
	const current = value || inherited;
	const custom = value?.custom;
	const opacity = Number.isInteger( value?.alpha ) ? value.alpha : 100;
	return (
		<>
			<div className="mighty-press-color-picker">
				{ options.map( ( option ) => (
					<Button
						key={ option.token }
						className="mighty-press-swatch"
						label={ option.key }
						showTooltip
						isPressed={ current?.token === option.token }
						style={ { '--swatch': option.raw } }
						onClick={ () => onChange( { token: option.token } ) }
					/>
				) ) }
				<Dropdown
					popoverProps={ { placement: 'left-start' } }
					renderToggle={ ( { isOpen, onToggle } ) => (
						<Button
							className="mighty-press-swatch mighty-press-swatch--custom"
							label={ __( 'Custom color', 'mighty-press' ) }
							showTooltip
							isPressed={ !! custom }
							aria-expanded={ isOpen }
							style={
								custom ? { '--swatch': custom } : undefined
							}
							onClick={ onToggle }
						/>
					) }
					renderContent={ () => (
						<ColorPicker
							color={
								custom ||
								( current?.token &&
									tokenColor( current.token ) ) ||
								'#000000'
							}
							enableAlpha
							onChange={ ( hex ) => onChange( { custom: hex } ) }
						/>
					) }
				/>
			</div>
			{ alpha && value?.token && (
				<RangeControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					className="mighty-press-color-opacity"
					label={ __( 'Opacity', 'mighty-press' ) }
					value={ opacity }
					min={ 0 }
					max={ 100 }
					renderTooltipContent={ ( n ) => `${ n }%` }
					onChange={ ( next ) => {
						const n = Math.round( Number( next ?? 100 ) );
						onChange(
							n >= 100
								? { token: value.token }
								: {
										token: value.token,
										alpha: Math.max( 0, n ),
									}
						);
					} }
				/>
			) }
		</>
	);
}

/**
 * A gradient token's value with palette variables swapped for their colors,
 * so the swatch renders wherever the token stylesheet isn't loaded.
 *
 * @param {string} raw Token value.
 * @return {string} CSS gradient.
 */
const swatchGradient = ( raw ) =>
	String( raw ).replace(
		/var\(--mighty-press-color-([a-z0-9-]+)\)/g,
		( match, key ) => tokenColor( `color.${ key }` ) || match
	);

/**
 * Gradient tokens first, then a custom gradient built with WordPress's
 * gradient editor, which also offers the theme's gradients (standard 6.7).
 *
 * @param {Object}   props
 * @param {Object}   props.value    { token } | { custom }.
 * @param {Function} props.onChange Change handler.
 */
export function TokenGradientPicker( { value, onChange } ) {
	const options = tokenOptions( 'gradient' );
	const [ themeGradients = [] ] = useSettings( 'color.gradients.theme' );
	const custom = value?.custom;
	return (
		<div className="mighty-press-color-picker mighty-press-gradient-picker">
			{ options.map( ( option ) => (
				<Button
					key={ option.token }
					className="mighty-press-swatch"
					label={ option.key }
					showTooltip
					isPressed={ value?.token === option.token }
					style={ { '--swatch': swatchGradient( option.raw ) } }
					onClick={ () => onChange( { token: option.token } ) }
				/>
			) ) }
			<Dropdown
				popoverProps={ { placement: 'left-start' } }
				contentClassName="mighty-press-gradient-picker__popover"
				renderToggle={ ( { isOpen, onToggle } ) => (
					<Button
						className="mighty-press-swatch mighty-press-swatch--custom"
						label={ __( 'Custom gradient', 'mighty-press' ) }
						showTooltip
						isPressed={ !! custom }
						aria-expanded={ isOpen }
						style={ custom ? { '--swatch': custom } : undefined }
						onClick={ onToggle }
					/>
				) }
				renderContent={ () => (
					<GradientPicker
						__experimentalIsRenderedInSidebar
						value={ custom ?? null }
						gradients={ themeGradients }
						clearable={ false }
						onChange={ ( next ) =>
							onChange( next ? { custom: next } : undefined )
						}
					/>
				) }
			/>
		</div>
	);
}

/**
 * Stepped slider over a token scale, with a custom unit input (standard 6.2).
 *
 * @param {Object}   props
 * @param {string}   props.category  Token path, e.g. "space" or "size.text".
 * @param {Object}   props.value     { token } | { custom }.
 * @param {Function} props.onChange  Change handler.
 * @param {Object}   props.inherited Inherited value, shown as a hint.
 */
export function TokenSizeControl( { category, value, onChange, inherited } ) {
	const options = tokenOptions( category );
	const [ customMode, setCustomMode ] = useState( !! value?.custom );
	const shown = value || inherited;
	const index = shown?.token
		? options.findIndex( ( o ) => o.token === shown.token )
		: -1;

	if ( customMode ) {
		return (
			<div className="mighty-press-size-control">
				<UnitControl
					__next40pxDefaultSize
					value={ value?.custom ?? '' }
					onChange={ ( next ) =>
						onChange( next ? { custom: next } : undefined )
					}
					units={ [
						{ value: 'px', label: 'px' },
						{ value: 'rem', label: 'rem' },
						{ value: 'em', label: 'em' },
						{ value: '%', label: '%' },
						{ value: 'vh', label: 'vh' },
						{ value: 'vw', label: 'vw' },
					] }
				/>
				<Button
					variant="link"
					onClick={ () => {
						setCustomMode( false );
						onChange( undefined );
					} }
				>
					{ __( 'Use scale', 'mighty-press' ) }
				</Button>
			</div>
		);
	}

	return (
		<div
			className={
				'mighty-press-size-control' + ( index < 0 ? ' is-unset' : '' )
			}
		>
			<RangeControl
				__next40pxDefaultSize
				min={ 0 }
				max={ Math.max( options.length - 1, 0 ) }
				step={ 1 }
				withInputField={ false }
				value={ index >= 0 ? index : undefined }
				renderTooltipContent={ ( i ) => options[ i ]?.key }
				onChange={ ( i ) =>
					onChange(
						options[ i ] ? { token: options[ i ].token } : undefined
					)
				}
			/>
			<span className="mighty-press-size-control__value">
				{ index >= 0
					? sprintf(
							/* translators: 1: token name, 2: value. */
							__( '%1$s · %2$s', 'mighty-press' ),
							options[ index ].key,
							options[ index ].value
						)
					: __( 'Default', 'mighty-press' ) }
				{ ! value && inherited && (
					<em> { __( '(inherited)', 'mighty-press' ) }</em>
				) }
			</span>
			<Button variant="link" onClick={ () => setCustomMode( true ) }>
				{ __( 'Custom', 'mighty-press' ) }
			</Button>
		</div>
	);
}

/**
 * Dropdown of tokens plus "Custom…" with a text input.
 *
 * @param {Object}   props
 * @param {string}   props.category Token path.
 * @param {string}   props.label    Accessible label.
 * @param {Object}   props.value    { token } | { custom }.
 * @param {Function} props.onChange Change handler.
 */
export function TokenSelectControl( { category, label, value, onChange } ) {
	const options = tokenOptions( category );
	let selected = '';
	if ( value?.custom !== undefined ) {
		selected = CUSTOM;
	} else if ( value?.token ) {
		selected = value.token;
	}
	const [ customMode, setCustomMode ] = useState( selected === CUSTOM );
	const mode = customMode ? CUSTOM : selected;

	return (
		<div className="mighty-press-token-select">
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ label }
				hideLabelFromVision
				value={ mode }
				options={ [
					{ value: '', label: __( 'Default', 'mighty-press' ) },
					...options.map( ( o ) => ( {
						value: o.token,
						label: `${ o.key } (${ o.value })`,
					} ) ),
					{ value: CUSTOM, label: __( 'Custom…', 'mighty-press' ) },
				] }
				onChange={ ( next ) => {
					setCustomMode( next === CUSTOM );
					if ( next === CUSTOM ) {
						return;
					}
					onChange( next ? { token: next } : undefined );
				} }
			/>
			{ mode === CUSTOM && (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Custom value', 'mighty-press' ) }
					hideLabelFromVision
					placeholder={ __( 'Custom value', 'mighty-press' ) }
					value={ value?.custom ?? '' }
					onChange={ ( next ) =>
						onChange( next ? { custom: next } : undefined )
					}
				/>
			) }
		</div>
	);
}
