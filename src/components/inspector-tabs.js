import { __ } from '@wordpress/i18n';
import { InspectorControls } from '@wordpress/block-editor';
import { TabPanel } from '@wordpress/components';
import { useContext, useState } from '@wordpress/element';
import { BlockStyleContext } from '../editor/block-styles';
import { BlockStylePanel } from './block-style-panel';
import { QuickSettings } from './quick-settings';

const TABS = [
	{ name: 'content', title: __( 'Content', 'mighty-press' ) },
	{ name: 'style', title: __( 'Style', 'mighty-press' ) },
	{ name: 'advanced', title: __( 'Advanced', 'mighty-press' ) },
];

// Remember the last tab across blocks, so switching blocks keeps your place.
let lastTab = 'content';

/**
 * Content / Style / Advanced tabs, in the block sidebar and the quick settings
 * pop-up (standard 6.1, 6.4).
 *
 * @param {Object}  props
 * @param {Element} props.content  Content tab.
 * @param {Element} props.style    Style tab.
 * @param {Element} props.advanced Advanced tab.
 */
export function InspectorTabs( { content, style, advanced } ) {
	const [ initial ] = useState( lastTab );
	// Saved block styles sit at the top of the Style tab (standard 6.8).
	const hasBlockStyle = !! useContext( BlockStyleContext );
	const panes = {
		content,
		style:
			style && hasBlockStyle ? (
				<>
					<BlockStylePanel />
					{ style }
				</>
			) : (
				style
			),
		advanced,
	};
	const tabs = TABS.filter( ( tab ) => panes[ tab.name ] );
	const initialTabName = tabs.some( ( t ) => t.name === initial )
		? initial
		: tabs[ 0 ]?.name;
	const renderTabs = () => (
		<TabPanel
			className="mighty-press-inspector-tabs"
			tabs={ tabs }
			initialTabName={ initialTabName }
			onSelect={ ( name ) => {
				lastTab = name;
			} }
		>
			{ ( tab ) => (
				<div className="mighty-press-inspector-tabs__pane">
					{ panes[ tab.name ] }
				</div>
			) }
		</TabPanel>
	);
	// The same settings in the sidebar and in the pop-up next to the block.
	return (
		<>
			<InspectorControls>{ renderTabs() }</InspectorControls>
			<QuickSettings>{ renderTabs() }</QuickSettings>
		</>
	);
}
