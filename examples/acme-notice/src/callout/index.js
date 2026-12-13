/**
 * Callout editor script: JSX, built with wp-scripts. Imports from
 * '@mighty-press/editor' compile to the shared editor library, and the build
 * lists `mighty-press-editor` in index.asset.php (see webpack.config.js).
 */
import { __ } from '@wordpress/i18n';
import { registerBlockType } from '@wordpress/blocks';
import {
	InnerBlocks,
	RichText,
	useInnerBlocksProps,
} from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import {
	AdvancedTab,
	BorderPanel,
	ColorsPanel,
	InspectorTabs,
	SpacingPanel,
	useMightyBlockProps,
} from '@mighty-press/editor';
import metadata from './block.json';
import './style.css';

const TEMPLATE = [ [ 'mighty-press/text', { content: '' } ] ];

function Edit( props ) {
	const { attributes, setAttributes } = props;
	const blockProps = useMightyBlockProps( null, props, { role: 'note' } );
	const innerProps = useInnerBlocksProps(
		{ className: 'acme-callout__body' },
		{ template: TEMPLATE }
	);
	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Callout', 'acme-notice' ) }>
						<p>
							{ __(
								'Type the title, then add any blocks below it.',
								'acme-notice'
							) }
						</p>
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
									label: __( 'Title color', 'acme-notice' ),
								},
								{
									key: 'text',
									label: __( 'Text color', 'acme-notice' ),
								},
								{
									key: 'background',
									label: __( 'Background', 'acme-notice' ),
								},
							] }
						/>
						<SpacingPanel { ...props } />
						<BorderPanel { ...props } />
					</>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<div { ...blockProps }>
				<RichText
					tagName="p"
					className="acme-callout__title"
					identifier="title"
					value={ attributes.title }
					onChange={ ( title ) => setAttributes( { title } ) }
					placeholder={ __( 'Callout title', 'acme-notice' ) }
				/>
				<div { ...innerProps } />
			</div>
		</>
	);
}

registerBlockType( metadata.name, {
	icon: 'info-outline',
	edit: Edit,
	save: () => <InnerBlocks.Content />,
} );
