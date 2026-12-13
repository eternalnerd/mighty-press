/**
 * Saved block styles in the editor (standard 6.8): a data store with every
 * style, and a BlockEdit wrapper that shows MightyPress blocks with their
 * style merged in while saving only what the block adds.
 */
import { createReduxStore, register, useSelect } from '@wordpress/data';
import { addFilter } from '@wordpress/hooks';
import { getBlockType } from '@wordpress/blocks';
import { createHigherOrderComponent } from '@wordpress/compose';
import { createContext, useCallback, useMemo } from '@wordpress/element';
import { mergeStyle, subtractStyle } from '../utils/block-styles';
import { isMightyBlock } from '../utils/blocks';

export const STORE = 'mighty-press/block-styles';

const store = createReduxStore( STORE, {
	reducer( state = window.mightyPress?.blockStyles || {}, action ) {
		switch ( action.type ) {
			case 'RECEIVE': {
				return {
					...state,
					[ action.block ]: {
						...( state[ action.block ] || {} ),
						[ action.key ]: action.style,
					},
				};
			}
			case 'REMOVE': {
				const items = { ...( state[ action.block ] || {} ) };
				delete items[ action.key ];
				return { ...state, [ action.block ]: items };
			}
		}
		return state;
	},
	actions: {
		receiveStyle: ( block, key, style ) => ( {
			type: 'RECEIVE',
			block,
			key,
			style,
		} ),
		removeStyle: ( block, key ) => ( { type: 'REMOVE', block, key } ),
	},
	selectors: {
		getStyles: ( state, block ) => state[ block ] || {},
		getStyle: ( state, block, key ) =>
			( key && state[ block ]?.[ key ] ) || null,
	},
} );
register( store );

/**
 * The block being edited, for the Block style panel: its name, its own
 * attributes and setter (not merged), and its style.
 */
export const BlockStyleContext = createContext( null );

const withBlockStyle = createHigherOrderComponent(
	( BlockEdit ) =>
		function MightyBlockStyleEdit( props ) {
			const { name, attributes, setAttributes } = props;
			const isOurs =
				isMightyBlock( name ) &&
				!! getBlockType( name )?.attributes?.blockStyle;
			const style = useSelect(
				( select ) =>
					isOurs
						? select( STORE ).getStyle(
								name,
								attributes.blockStyle
							)
						: null,
				[ isOurs, name, attributes?.blockStyle ]
			);
			const merged = useMemo(
				() =>
					style
						? mergeStyle( style.attributes || {}, attributes )
						: attributes,
				[ style, attributes ]
			);
			const setMerged = useCallback(
				( update ) => {
					if ( ! style ) {
						setAttributes( update );
						return;
					}
					const own = {};
					for ( const [ key, value ] of Object.entries( update ) ) {
						own[ key ] = subtractStyle(
							value,
							style.attributes?.[ key ]
						);
					}
					setAttributes( own );
				},
				[ style, setAttributes ]
			);
			const context = useMemo(
				() => ( { name, attributes, setAttributes, style } ),
				[ name, attributes, setAttributes, style ]
			);
			if ( ! isOurs ) {
				return <BlockEdit { ...props } />;
			}
			return (
				<BlockStyleContext.Provider value={ context }>
					<BlockEdit
						{ ...props }
						attributes={ merged }
						setAttributes={ setMerged }
					/>
				</BlockStyleContext.Provider>
			);
		},
	'withMightyPressBlockStyle'
);

addFilter( 'editor.BlockEdit', 'mighty-press/block-styles', withBlockStyle );
