/**
 * MightyPress filters on core's Query Loop block (standard 6.11): meta
 * conditions, a taxonomy-term meta condition, sorting by a meta field and a
 * date range, stored in
 * `query.mightyPress`. Query_Loop::args() applies them on the front end and
 * in the editor preview.
 */
import { __ } from '@wordpress/i18n';
import { addFilter } from '@wordpress/hooks';
import { createHigherOrderComponent } from '@wordpress/compose';
import { store as coreStore } from '@wordpress/core-data';
import { useSelect } from '@wordpress/data';
import { InspectorControls } from '@wordpress/block-editor';
import {
	Button,
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
	createSlotFill,
} from '@wordpress/components';

/**
 * Add-ons put their own controls at the end of the More filters panel
 * (standard 3.5): `<QueryFiltersFill>{ ( { settings, save } ) => … }</QueryFiltersFill>`
 * inside a registerPlugin() render. `save( { myKey } )` stores into
 * `query.mightyPress`; read it back in the `mighty_press_query_args` filter.
 */
const { Fill: QueryFiltersFill, Slot: QueryFiltersSlot } = createSlotFill(
	'MightyPressQueryFilters'
);
export { QueryFiltersFill };

/** Post meta behind the "Featured" toggle for post types without sticky posts. */
export const FEATURED_META = 'mighty_press_featured';

const COMPARE = [
	'=',
	'!=',
	'>',
	'>=',
	'<',
	'<=',
	'LIKE',
	'NOT LIKE',
	'EXISTS',
	'NOT EXISTS',
].map( ( value ) => ( { value, label: value } ) );

const TYPES = [
	{ value: 'CHAR', label: __( 'Text', 'mighty-press' ) },
	{ value: 'NUMERIC', label: __( 'Number', 'mighty-press' ) },
	{ value: 'DATE', label: __( 'Date', 'mighty-press' ) },
	{ value: 'DATETIME', label: __( 'Date and time', 'mighty-press' ) },
];

const DATE_HELP = __(
	'A date (2026–12–31) or today, tomorrow, yesterday, now, +3 days, -1 month.',
	'mighty-press'
);

/**
 * The filter panel.
 *
 * @param {Object}   props
 * @param {Object}   props.query    The Query Loop's query attribute.
 * @param {Function} props.setQuery Merge into the query attribute.
 */
export function QueryLoopFilters( { query, setQuery } ) {
	const settings = query?.mightyPress || {};
	const meta = Array.isArray( settings.meta ) ? settings.meta : [];
	const order = settings.orderByMeta || {};
	const termMeta = settings.termMeta || {};
	const taxonomies = useSelect(
		( select ) =>
			(
				select( coreStore ).getTaxonomies( {
					type: query?.postType || 'post',
					per_page: -1,
					// "edit" context is refused (403) for some post types.
					context: 'view',
				} ) || []
			).filter( ( taxonomy ) => taxonomy.visibility?.show_ui !== false ),
		[ query?.postType ]
	);
	const setTermMeta = ( patch ) =>
		save( { termMeta: { ...termMeta, ...patch } } );
	const termNeedsValue = ! [ 'EXISTS', 'NOT EXISTS' ].includes(
		termMeta.compare
	);
	const save = ( patch ) => {
		const next = { ...settings, ...patch };
		for ( const [ key, value ] of Object.entries( next ) ) {
			const empty =
				value === undefined ||
				value === '' ||
				( Array.isArray( value ) && ! value.length ) ||
				( key === 'orderByMeta' && ! value?.key ) ||
				( key === 'termMeta' && ! value?.taxonomy );
			if ( empty ) {
				delete next[ key ];
			}
		}
		setQuery( {
			mightyPress: Object.keys( next ).length ? next : undefined,
		} );
	};
	const setCondition = ( index, patch ) =>
		save( {
			meta: meta.map( ( row, i ) =>
				i === index ? { ...row, ...patch } : row
			),
		} );

	return (
		<PanelBody
			title={ __( 'More filters', 'mighty-press' ) }
			initialOpen={ !! query?.mightyPress }
			className="mighty-press-query-filters"
		>
			<p className="mighty-press-query-filters__heading">
				{ __( 'Custom fields', 'mighty-press' ) }
			</p>
			{ meta.map( ( row, index ) => {
				const needsValue = ! [ 'EXISTS', 'NOT EXISTS' ].includes(
					row.compare
				);
				return (
					<div
						key={ index }
						className="mighty-press-query-filters__condition"
					>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Field name', 'mighty-press' ) }
							value={ row.key || '' }
							onChange={ ( key ) =>
								setCondition( index, { key } )
							}
						/>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Comparison', 'mighty-press' ) }
							value={ row.compare || '=' }
							options={ COMPARE }
							onChange={ ( compare ) =>
								setCondition( index, { compare } )
							}
						/>
						{ needsValue && (
							<>
								<SelectControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __( 'Compare as', 'mighty-press' ) }
									value={ row.type || 'CHAR' }
									options={ TYPES }
									onChange={ ( type ) =>
										setCondition( index, { type } )
									}
								/>
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __( 'Value', 'mighty-press' ) }
									help={
										[ 'DATE', 'DATETIME' ].includes(
											row.type
										)
											? DATE_HELP
											: undefined
									}
									value={ row.value ?? '' }
									onChange={ ( value ) =>
										setCondition( index, { value } )
									}
								/>
							</>
						) }
						<Button
							variant="tertiary"
							isDestructive
							size="compact"
							onClick={ () =>
								save( {
									meta: meta.filter(
										( _, i ) => i !== index
									),
								} )
							}
						>
							{ __( 'Remove condition', 'mighty-press' ) }
						</Button>
					</div>
				);
			} ) }
			{ meta.length > 1 && (
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Match', 'mighty-press' ) }
					value={ settings.match === 'any' ? 'any' : 'all' }
					options={ [
						{
							value: 'all',
							label: __( 'All conditions', 'mighty-press' ),
						},
						{
							value: 'any',
							label: __( 'Any condition', 'mighty-press' ),
						},
					] }
					onChange={ ( match ) =>
						save( { match: match === 'any' ? 'any' : undefined } )
					}
				/>
			) }
			{ meta.length < 5 && (
				<Button
					variant="secondary"
					size="compact"
					onClick={ () =>
						save( {
							meta: [
								...meta,
								{
									key: '',
									compare: '=',
									value: '',
									type: 'CHAR',
								},
							],
						} )
					}
				>
					{ __( 'Add condition', 'mighty-press' ) }
				</Button>
			) }
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				className="mighty-press-query-filters__field"
				label={ __( 'Sort by custom field', 'mighty-press' ) }
				help={ __(
					'Uses the Order setting for direction. Posts without the field come last or first.',
					'mighty-press'
				) }
				value={ order.key || '' }
				onChange={ ( key ) =>
					save( { orderByMeta: { ...order, key } } )
				}
			/>
			{ order.key && (
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Sort as', 'mighty-press' ) }
					value={ order.type || 'CHAR' }
					options={ TYPES }
					onChange={ ( type ) =>
						save( { orderByMeta: { ...order, type } } )
					}
				/>
			) }
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				className="mighty-press-query-filters__field"
				label={ __( 'Published after', 'mighty-press' ) }
				help={ DATE_HELP }
				value={ settings.after || '' }
				onChange={ ( after ) => save( { after } ) }
			/>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				className="mighty-press-query-filters__field"
				label={ __( 'Published before', 'mighty-press' ) }
				value={ settings.before || '' }
				onChange={ ( before ) => save( { before } ) }
			/>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Featured only', 'mighty-press' ) }
				help={ __(
					"Posts marked Featured in their sidebar. For posts, core's Sticky posts setting does the same.",
					'mighty-press'
				) }
				checked={ !! settings.featured }
				onChange={ ( featured ) =>
					save( { featured: featured || undefined } )
				}
			/>
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				className="mighty-press-query-filters__field"
				label={ __( 'Filter by a term field', 'mighty-press' ) }
				help={ __(
					'Only posts in terms (categories, tags…) whose custom field matches.',
					'mighty-press'
				) }
				value={ termMeta.taxonomy || '' }
				options={ [
					{ label: __( 'None', 'mighty-press' ), value: '' },
					...taxonomies.map( ( taxonomy ) => ( {
						label: taxonomy.name,
						value: taxonomy.slug,
					} ) ),
				] }
				onChange={ ( taxonomy ) =>
					taxonomy
						? setTermMeta( { taxonomy } )
						: save( { termMeta: undefined } )
				}
			/>
			{ termMeta.taxonomy && (
				<div className="mighty-press-query-filters__condition">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Term field name', 'mighty-press' ) }
						value={ termMeta.key || '' }
						onChange={ ( key ) => setTermMeta( { key } ) }
					/>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Term comparison', 'mighty-press' ) }
						value={ termMeta.compare || '=' }
						options={ COMPARE }
						onChange={ ( compare ) => setTermMeta( { compare } ) }
					/>
					{ termNeedsValue && (
						<>
							<SelectControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __(
									'Term compare as',
									'mighty-press'
								) }
								value={ termMeta.type || 'CHAR' }
								options={ TYPES }
								onChange={ ( type ) => setTermMeta( { type } ) }
							/>
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __( 'Term value', 'mighty-press' ) }
								value={ termMeta.value ?? '' }
								onChange={ ( value ) =>
									setTermMeta( { value } )
								}
							/>
						</>
					) }
				</div>
			) }
			<QueryFiltersSlot fillProps={ { settings, save } } />
		</PanelBody>
	);
}

const withFilters = createHigherOrderComponent(
	( BlockEdit ) =>
		function MightyQueryLoopEdit( props ) {
			if ( props.name !== 'core/query' ) {
				return <BlockEdit { ...props } />;
			}
			const { attributes, setAttributes } = props;
			return (
				<>
					<BlockEdit { ...props } />
					{ ! attributes.query?.inherit && (
						<InspectorControls>
							<QueryLoopFilters
								query={ attributes.query }
								setQuery={ ( patch ) =>
									setAttributes( {
										query: {
											...attributes.query,
											...patch,
										},
									} )
								}
							/>
						</InspectorControls>
					) }
				</>
			);
		},
	'withMightyPressQueryFilters'
);

addFilter( 'editor.BlockEdit', 'mighty-press/query-loop', withFilters );
