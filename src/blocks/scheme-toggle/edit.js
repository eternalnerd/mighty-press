import { __ } from '@wordpress/i18n';
import { RichText } from '@wordpress/block-editor';
import { PanelBody, RangeControl, ToggleControl } from '@wordpress/components';
import map from '../../../schema/blocks/scheme-toggle.json';
import {
	useMightyBlockProps,
	InspectorTabs,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
} from '@mighty-press/editor';

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const blockProps = useMightyBlockProps( map, props );
	const hasDark = !! window.mightyPress?.hasDarkMode;

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody
						title={ __( 'Dark mode toggle', 'mighty-press' ) }
					>
						{ ! hasDark && (
							<p className="components-base-control__help">
								{ __(
									'This site has no dark mode yet, so visitors will not see the toggle. Add dark colors in Settings → MightyPress.',
									'mighty-press'
								) }
							</p>
						) }
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Show the label', 'mighty-press' ) }
							help={ __(
								'Hidden labels are still read by screen readers.',
								'mighty-press'
							) }
							checked={ !! attributes.showLabel }
							onChange={ ( showLabel ) =>
								setAttributes( { showLabel } )
							}
						/>
						<RangeControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Icon size (px)', 'mighty-press' ) }
							min={ 12 }
							max={ 64 }
							allowReset
							value={ attributes.size }
							onChange={ ( size ) => setAttributes( { size } ) }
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
									label: __( 'Icon', 'mighty-press' ),
								},
								{
									key: 'textHover',
									label: __(
										'Icon on hover',
										'mighty-press'
									),
								},
								{
									key: 'background',
									label: __( 'Background', 'mighty-press' ),
								},
							] }
						/>
						<BorderPanel { ...props } shadow={ false } />
					</>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<div { ...blockProps } aria-pressed="false">
				<svg
					className="mighty-press-scheme-toggle__moon"
					viewBox="0 0 24 24"
					width="1em"
					height="1em"
					aria-hidden="true"
				>
					<path
						fill="currentColor"
						d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z"
					/>
				</svg>
				<RichText
					tagName="span"
					className={
						'mighty-press-scheme-toggle__label' +
						( attributes.showLabel ? '' : ' is-visually-hidden' )
					}
					value={ attributes.label }
					allowedFormats={ [] }
					placeholder={ __( 'Dark mode', 'mighty-press' ) }
					onChange={ ( label ) => setAttributes( { label } ) }
				/>
			</div>
		</>
	);
}
