import { __ } from '@wordpress/i18n';
import { useSelect } from '@wordpress/data';
import { store as coreStore } from '@wordpress/core-data';
import { PanelBody, SelectControl, ToggleControl } from '@wordpress/components';
import map from '../../../schema/blocks/brand.json';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	SizeField,
	TypographyPanel,
	ColorsPanel,
	AdvancedTab,
	ColorField,
	RangeField,
} from '@mighty-press/editor';

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const { title, tagline, logoUrl } = useSelect( ( select ) => {
		const core = select( coreStore );
		const site = core.getEntityRecord( 'root', 'site' ) || {};
		const base = core.getEntityRecord( 'root', '__unstableBase' ) || {};
		const logo = site.site_logo
			? core.getMedia( site.site_logo, { context: 'view' } )
			: null;
		return {
			title: site.title ?? base.name ?? '',
			tagline: site.description ?? base.description ?? '',
			logoUrl: logo?.source_url,
		};
	}, [] );
	const layout = attributes.layout === 'column' ? 'column' : 'row';
	const blockProps = useMightyBlockProps( map, props, {
		className: [
			`is-layout-${ layout }`,
			attributes.glow?.color ? 'has-glow' : '',
		],
	} );
	const toggle = ( key, label ) => (
		<ToggleControl
			__nextHasNoMarginBottom
			label={ label }
			checked={ !! attributes[ key ] }
			onChange={ ( value ) => setAttributes( { [ key ]: value } ) }
		/>
	);

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Brand', 'mighty-press' ) }>
						<p className="components-base-control__help">
							{ __(
								'Logo, title and tagline come from the site settings (Settings → General and the site logo).',
								'mighty-press'
							) }
						</p>
						{ toggle( 'showLogo', __( 'Logo', 'mighty-press' ) ) }
						{ toggle(
							'showTitle',
							__( 'Site title', 'mighty-press' )
						) }
						{ toggle(
							'showTagline',
							__( 'Tagline', 'mighty-press' )
						) }
						{ toggle(
							'linkHome',
							__( 'Link to the home page', 'mighty-press' )
						) }
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Layout', 'mighty-press' ) }
							value={ layout }
							options={ [
								{
									value: 'row',
									label: __(
										'Logo beside text',
										'mighty-press'
									),
								},
								{
									value: 'column',
									label: __(
										'Logo above text',
										'mighty-press'
									),
								},
							] }
							onChange={ ( next ) =>
								setAttributes( { layout: next } )
							}
						/>
						<SizeField
							label={ __( 'Logo width', 'mighty-press' ) }
							path="logoWidth"
							attrs={ attrs }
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
									key: 'title',
									label: __( 'Title', 'mighty-press' ),
								},
								{
									key: 'tagline',
									label: __( 'Tagline', 'mighty-press' ),
								},
							] }
						/>
						<PanelBody
							title={ __( 'Logo glow', 'mighty-press' ) }
							initialOpen={ false }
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
								max={ 80 }
								fallback={ 16 }
							/>
						</PanelBody>
						<TypographyPanel { ...props } initialOpen={ false } />
					</>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<div { ...blockProps }>
				{ attributes.showLogo && logoUrl && (
					<img
						className="mighty-press-brand__logo"
						src={ logoUrl }
						alt=""
					/>
				) }
				{ ( attributes.showTitle || attributes.showTagline ) && (
					<span className="mighty-press-brand__text">
						{ attributes.showTitle && (
							<span className="mighty-press-brand__title">
								{ title || __( 'Site title', 'mighty-press' ) }
							</span>
						) }
						{ attributes.showTagline && (
							<span className="mighty-press-brand__tagline">
								{ tagline || __( 'Tagline', 'mighty-press' ) }
							</span>
						) }
					</span>
				) }
			</div>
		</>
	);
}
