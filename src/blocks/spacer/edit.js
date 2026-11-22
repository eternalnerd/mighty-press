import { __ } from '@wordpress/i18n';
import { PanelBody } from '@wordpress/components';
import map from '../../../schema/blocks/spacer.json';
import { useMightyBlockProps } from '../shared';
import { bindAttributes } from '../../utils/attributes';
import {
	InspectorTabs,
	SizeField,
	VisibilityPanel,
	AdvancedPanel,
} from '../../components';

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const blockProps = useMightyBlockProps( map, props, {
		'aria-hidden': true,
	} );

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Spacer', 'mighty-press' ) }>
						<SizeField
							label={ __( 'Height', 'mighty-press' ) }
							path="height"
							attrs={ attrs }
						/>
					</PanelBody>
				}
				advanced={
					<>
						<VisibilityPanel { ...props } />
						<AdvancedPanel { ...props } />
					</>
				}
			/>
			<div { ...blockProps } />
		</>
	);
}
