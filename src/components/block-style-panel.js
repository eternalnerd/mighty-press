import { __, _n, sprintf } from '@wordpress/i18n';
import apiFetch from '@wordpress/api-fetch';
import {
	Button,
	Notice,
	PanelBody,
	SelectControl,
	TextControl,
} from '@wordpress/components';
import { useDispatch, useSelect } from '@wordpress/data';
import { useContext, useState } from '@wordpress/element';
import { BlockStyleContext, STORE } from '../editor/block-styles';
import { mergeStyle, styleAttributes } from '../utils/block-styles';

/**
 * Block style picker and save/update/delete (standard 6.8). Shown at the top
 * of every MightyPress block's Style tab by InspectorTabs.
 */
export function BlockStylePanel() {
	const context = useContext( BlockStyleContext );
	const name = context?.name;
	const styles = useSelect(
		( select ) => ( name ? select( STORE ).getStyles( name ) : {} ),
		[ name ]
	);
	const { receiveStyle, removeStyle } = useDispatch( STORE );
	const [ label, setLabel ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	const [ confirming, setConfirming ] = useState( false );
	if ( ! context ) {
		return null;
	}
	const { attributes, setAttributes, style } = context;
	const key = attributes.blockStyle || '';
	const own = styleAttributes( attributes );
	const changes = Object.keys( own ).length;
	const canSave = !! window.mightyPress?.canSaveStyles;

	const clearOwn = () =>
		Object.fromEntries(
			Object.keys( own ).map( ( k ) => [ k, undefined ] )
		);

	const save = async ( styleKey, styleLabel, styleAttrs ) => {
		setBusy( true );
		setError( '' );
		try {
			const result = await apiFetch( {
				path: '/mighty-press/v1/block-styles',
				method: 'POST',
				data: {
					block: name,
					...( styleKey ? { key: styleKey } : {} ),
					label: styleLabel,
					attributes: styleAttrs,
				},
			} );
			receiveStyle( result.block, result.key, result.style );
			return result.key;
		} catch ( e ) {
			setError(
				e?.message ||
					__( 'The style could not be saved.', 'mighty-press' )
			);
			return null;
		} finally {
			setBusy( false );
		}
	};

	const options = [
		{ value: '', label: __( 'None', 'mighty-press' ) },
		...Object.entries( styles ).map( ( [ value, item ] ) => ( {
			value,
			label: item.label || value,
		} ) ),
	];
	if ( key && ! styles[ key ] ) {
		options.push( {
			value: key,
			label: sprintf(
				/* translators: %s: style key. */
				__( '%s (missing)', 'mighty-press' ),
				key
			),
		} );
	}

	return (
		<PanelBody
			title={ __( 'Block style', 'mighty-press' ) }
			initialOpen={ !! key }
			className="mighty-press-block-style-panel"
		>
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Block style', 'mighty-press' ) }
				value={ key }
				options={ options }
				onChange={ ( next ) => {
					setConfirming( false );
					setAttributes( { blockStyle: next || undefined } );
				} }
			/>
			{ key && style && changes > 0 && (
				<p className="mighty-press-block-style-panel__note">
					{ sprintf(
						/* translators: %d: number of changed settings. */
						_n(
							'This block changes %d setting from the style.',
							'This block changes %d settings from the style.',
							changes,
							'mighty-press'
						),
						changes
					) }
				</p>
			) }
			{ canSave && ! key && (
				<div className="mighty-press-block-style-panel__new">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'New style name', 'mighty-press' ) }
						value={ label }
						onChange={ setLabel }
					/>
					<Button
						variant="secondary"
						disabled={ busy || ! label.trim() || changes === 0 }
						onClick={ async () => {
							const saved = await save( '', label.trim(), own );
							if ( saved ) {
								setLabel( '' );
								setAttributes( {
									...clearOwn(),
									blockStyle: saved,
								} );
							}
						} }
					>
						{ __( 'Save as a style', 'mighty-press' ) }
					</Button>
				</div>
			) }
			{ canSave && key && style && (
				<div className="mighty-press-block-style-panel__actions">
					<Button
						variant="secondary"
						disabled={ busy || changes === 0 }
						onClick={ async () => {
							const saved = await save(
								key,
								style.label,
								mergeStyle( style.attributes || {}, own )
							);
							if ( saved ) {
								setAttributes( clearOwn() );
							}
						} }
					>
						{ __( 'Update style', 'mighty-press' ) }
					</Button>
					{ style.source === 'site' && (
						<Button
							variant="tertiary"
							isDestructive
							disabled={ busy }
							onClick={ async () => {
								if ( ! confirming ) {
									setConfirming( true );
									return;
								}
								setBusy( true );
								try {
									await apiFetch( {
										path: '/mighty-press/v1/block-styles',
										method: 'DELETE',
										data: { block: name, key },
									} );
									removeStyle( name, key );
									setAttributes( { blockStyle: undefined } );
								} catch ( e ) {
									setError( e?.message || '' );
								} finally {
									setBusy( false );
									setConfirming( false );
								}
							} }
						>
							{ confirming
								? __(
										'Click again to delete for every block',
										'mighty-press'
									)
								: __( 'Delete style', 'mighty-press' ) }
						</Button>
					) }
				</div>
			) }
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
		</PanelBody>
	);
}
