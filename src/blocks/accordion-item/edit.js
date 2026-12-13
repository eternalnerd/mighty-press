import { __ } from '@wordpress/i18n';
import { RichText, useInnerBlocksProps } from '@wordpress/block-editor';
import { PanelBody, ToggleControl } from '@wordpress/components';
import map from '../../../schema/blocks/accordion-item.json';
import {
	useMightyBlockProps,
	InspectorTabs,
	AdvancedTab,
	MightyIcon,
} from '@mighty-press/editor';

const TEMPLATE = [ [ 'mighty-press/text' ] ];

export default function Edit( props ) {
	const { attributes, setAttributes, context } = props;
	const style = context[ 'mighty-press/accordionIcon' ] || 'chevron';
	const blockProps = useMightyBlockProps( map, props );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: 'mighty-press-accordion-item__content' },
		{ template: TEMPLATE, templateLock: false }
	);

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Item', 'mighty-press' ) }>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'Open when the page loads',
								'mighty-press'
							) }
							checked={ !! attributes.open }
							onChange={ ( open ) => setAttributes( { open } ) }
						/>
					</PanelBody>
				}
				advanced={ <AdvancedTab { ...props } padding={ false } /> }
			/>
			<div { ...blockProps }>
				<div className="mighty-press-accordion-item__title">
					<RichText
						tagName="span"
						className="mighty-press-accordion-item__label"
						value={ attributes.title }
						allowedFormats={ [ 'core/bold', 'core/italic' ] }
						placeholder={ __(
							'Question or title',
							'mighty-press'
						) }
						onChange={ ( title ) => setAttributes( { title } ) }
					/>
					{ style !== 'none' && (
						<MightyIcon
							name={ style === 'plus' ? 'plus' : 'chevron-down' }
						/>
					) }
				</div>
				<div { ...innerBlocksProps } />
			</div>
		</>
	);
}
