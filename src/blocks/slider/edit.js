import { __, sprintf } from '@wordpress/i18n';
import { useDispatch, useSelect } from '@wordpress/data';
import { createBlock } from '@wordpress/blocks';
import { useEffect, useRef, useState } from '@wordpress/element';
import {
	useInnerBlocksProps,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import {
	Button,
	PanelBody,
	RangeControl,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import map from '../../../schema/blocks/slider.json';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	ResponsiveField,
	SizeField,
	ColorsPanel,
	AdvancedTab,
	MightyIcon,
} from '@mighty-press/editor';
import { useSlideGroup, GroupSettings, adminUrl } from './group';

const ALLOWED = [ 'mighty-press/slide' ];
// Group slides are previews: the page never saves or edits them.
const noop = () => {};
const slideTemplate = () => [
	[ 'mighty-press/heading', { level: 3 } ],
	[ 'mighty-press/text', {} ],
];
const TEMPLATE = [
	[ 'mighty-press/slide', {}, slideTemplate() ],
	[ 'mighty-press/slide', {}, slideTemplate() ],
];

/**
 * The slide wrappers in the editor track (block list markup), in order.
 *
 * @param {?Element} track Track element.
 * @return {Element[]} Slides.
 */
const slideElements = ( track ) =>
	track
		? Array.from(
				track.querySelectorAll(
					':scope > [data-type="mighty-press/slide"]'
				)
			)
		: [];

/**
 * Index of the slide nearest the track's scroll position.
 *
 * @param {Element} track Track element.
 * @return {number} Index (0 with no slides).
 */
function currentIndex( track ) {
	const slides = slideElements( track );
	if ( ! slides.length ) {
		return 0;
	}
	const start = slides[ 0 ].offsetLeft;
	let best = 0;
	slides.forEach( ( slide, i ) => {
		if (
			Math.abs( slide.offsetLeft - start - track.scrollLeft ) <
			Math.abs( slides[ best ].offsetLeft - start - track.scrollLeft )
		) {
			best = i;
		}
	} );
	return best;
}

export default function Edit( props ) {
	const { attributes, setAttributes, clientId } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const { count, slideIds, selectedSlide } = useSelect(
		( select ) => {
			const editor = select( blockEditorStore );
			const ids = editor.getBlockOrder( clientId );
			// The slide holding the selection (the slide itself or a block in it).
			const selected = editor.getSelectedBlockClientId();
			const path = selected
				? [ ...editor.getBlockParents( selected ), selected ]
				: [];
			return {
				count: ids.length,
				slideIds: ids,
				selectedSlide: path.find( ( id ) => ids.includes( id ) ),
			};
		},
		[ clientId ]
	);
	const { insertBlock, setBlockEditingMode, unsetBlockEditingMode } =
		useDispatch( blockEditorStore );
	const fromGroup = attributes.source === 'group';
	const slideGroup = useSlideGroup( attributes.slideGroup, fromGroup );
	// Editor-only view, never saved: every slide stacked instead of one row.
	const [ showAll, setShowAll ] = useState( false );
	const [ current, setCurrent ] = useState( 0 );
	// Scrolled to the end: with several slides per view the last ones share it.
	const [ atEnd, setAtEnd ] = useState( false );
	const trackRef = useRef();
	const blockProps = useMightyBlockProps( map, props, {
		className: [
			'is-editor',
			showAll && 'is-show-all',
			fromGroup && 'is-slide-group',
		].filter( Boolean ),
	} );
	if ( fromGroup ) {
		// The label on each group slide (editor-canvas.scss).
		blockProps.style = {
			...blockProps.style,
			'--mighty-press-slide-group-label': JSON.stringify(
				slideGroup.group
					? sprintf(
							/* translators: %s: slide group name. */
							__( 'Slide group: %s', 'mighty-press' ),
							slideGroup.group.name
						)
					: __( 'Slide group', 'mighty-press' )
			),
		};
	}
	const innerBlocksProps = useInnerBlocksProps(
		{
			className: 'mighty-press-slider__track',
			ref: trackRef,
			onScroll: ( { currentTarget: track } ) => {
				setCurrent( currentIndex( track ) );
				setAtEnd(
					track.scrollLeft + track.clientWidth >=
						track.scrollWidth - 1
				);
			},
		},
		fromGroup
			? {
					allowedBlocks: ALLOWED,
					orientation: 'horizontal',
					renderAppender: false,
					templateLock: 'all',
					// Controlled: shown here, saved with their own posts only.
					value: slideGroup.blocks,
					onChange: noop,
					onInput: noop,
				}
			: {
					allowedBlocks: ALLOWED,
					template: TEMPLATE,
					orientation: 'horizontal',
					renderAppender: false,
				}
	);

	// Group slides can't be selected or edited here; they're edited as slides.
	useEffect( () => {
		if ( ! fromGroup ) {
			return;
		}
		slideIds.forEach( ( id ) => setBlockEditingMode( id, 'disabled' ) );
		return () => slideIds.forEach( ( id ) => unsetBlockEditingMode( id ) );
	}, [ fromGroup, slideIds, setBlockEditingMode, unsetBlockEditingMode ] );
	const goTo = ( index ) => {
		const track = trackRef.current;
		const slides = slideElements( track );
		if ( ! slides.length ) {
			return;
		}
		const i = Math.max( 0, Math.min( index, slides.length - 1 ) );
		setCurrent( i );
		if ( ! showAll ) {
			track.scrollTo( {
				left: slides[ i ].offsetLeft - slides[ 0 ].offsetLeft,
			} );
		}
	};

	// Selecting a block on another slide (List View, keyboard) brings it into view.
	useEffect( () => {
		const track = trackRef.current;
		const slide =
			slideElements( track )[ slideIds.indexOf( selectedSlide ) ];
		if ( ! slide || showAll ) {
			return;
		}
		const box = track.getBoundingClientRect();
		const rect = slide.getBoundingClientRect();
		if ( rect.left < box.left - 1 || rect.right > box.right + 1 ) {
			goTo( slideIds.indexOf( selectedSlide ) );
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ selectedSlide ] );

	const addSlide = () =>
		insertBlock(
			createBlock(
				'mighty-press/slide',
				{},
				slideTemplate().map( ( [ name, a ] ) => createBlock( name, a ) )
			),
			count,
			clientId
		);

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Slider', 'mighty-press' ) }>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __(
								'Name for screen readers',
								'mighty-press'
							) }
							placeholder={ __( 'Slides', 'mighty-press' ) }
							value={ attributes.label }
							onChange={ ( label ) => setAttributes( { label } ) }
						/>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Slides', 'mighty-press' ) }
							value={ fromGroup ? 'group' : 'inner' }
							options={ [
								{
									value: 'inner',
									label: __( 'Added here', 'mighty-press' ),
								},
								{
									value: 'group',
									label: __(
										'From a slide group',
										'mighty-press'
									),
								},
							] }
							help={
								fromGroup
									? __(
											'Slides are edited under Slides in the admin menu and show in every slider set to this group.',
											'mighty-press'
										)
									: __(
											'Choose a slide group to reuse slides on several pages. Slides added here are then removed when you save.',
											'mighty-press'
										)
							}
							onChange={ ( source ) =>
								setAttributes( { source } )
							}
						/>
						{ fromGroup && (
							<GroupSettings
								groups={ slideGroup.groups }
								group={ slideGroup.group }
								value={ attributes.slideGroup }
								onChange={ ( next ) =>
									setAttributes( { slideGroup: next } )
								}
							/>
						) }
						<ResponsiveField
							label={ __( 'Slides per view', 'mighty-press' ) }
							value={ attributes.perView }
							onChange={ ( perView ) =>
								setAttributes( { perView } )
							}
						>
							{ ( value, onChange, extra = {} ) => (
								<RangeControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									min={ 1 }
									max={ 6 }
									value={ value ?? extra.inherited ?? 1 }
									onChange={ ( next ) =>
										onChange( next ?? undefined )
									}
								/>
							) }
						</ResponsiveField>
						<SizeField
							label={ __( 'Gap', 'mighty-press' ) }
							path="gap"
							attrs={ attrs }
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Arrows', 'mighty-press' ) }
							checked={ !! attributes.arrows }
							onChange={ ( arrows ) =>
								setAttributes( { arrows } )
							}
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Dots', 'mighty-press' ) }
							checked={ !! attributes.dots }
							onChange={ ( dots ) => setAttributes( { dots } ) }
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Loop', 'mighty-press' ) }
							checked={ !! attributes.loop }
							onChange={ ( loop ) => setAttributes( { loop } ) }
						/>
						<RangeControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __(
								'Autoplay (seconds per slide)',
								'mighty-press'
							) }
							help={ __(
								'0 turns autoplay off. Visitors get a pause button; it never runs for people who prefer reduced motion.',
								'mighty-press'
							) }
							min={ 0 }
							max={ 30 }
							value={ attributes.autoplay || 0 }
							onChange={ ( autoplay ) =>
								setAttributes( { autoplay: autoplay || 0 } )
							}
						/>
					</PanelBody>
				}
				style={
					<ColorsPanel
						{ ...props }
						initialOpen
						fields={ [
							{
								key: 'controls',
								label: __( 'Arrows and dots', 'mighty-press' ),
							},
							{
								key: 'controlsBackground',
								label: __( 'Arrow background', 'mighty-press' ),
							},
						] }
					/>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<div { ...blockProps }>
				<div { ...innerBlocksProps } />
				{ fromGroup && ! slideGroup.isLoading && ! count && (
					<p className="mighty-press-slider__empty">
						{ attributes.slideGroup
							? __(
									'This group has no slides showing yet. Add one, or check their end dates.',
									'mighty-press'
								)
							: __(
									'Choose a slide group in the block settings.',
									'mighty-press'
								) }
					</p>
				) }
				<div className="mighty-press-slider__controls">
					{ attributes.arrows && ! showAll && (
						<button
							type="button"
							className="mighty-press-slider__arrow mighty-press-slider__prev"
							aria-label={ __(
								'Previous slide',
								'mighty-press'
							) }
							disabled={ current === 0 }
							onClick={ () => goTo( current - 1 ) }
						>
							<MightyIcon name="chevron-left" />
						</button>
					) }
					{ ! showAll && count > 1 && (
						<div
							className="mighty-press-slider__pages"
							role="group"
							aria-label={ __( 'Slides', 'mighty-press' ) }
						>
							{ slideIds.map( ( id, i ) => (
								<Button
									key={ id }
									size="compact"
									variant={
										i === current ? 'primary' : 'tertiary'
									}
									aria-pressed={ i === current }
									label={ sprintf(
										/* translators: %d: slide number. */
										__( 'Show slide %d', 'mighty-press' ),
										i + 1
									) }
									showTooltip={ false }
									onClick={ () => goTo( i ) }
								>
									{ i + 1 }
								</Button>
							) ) }
						</div>
					) }
					{ attributes.arrows && ! showAll && (
						<button
							type="button"
							className="mighty-press-slider__arrow mighty-press-slider__next"
							aria-label={ __( 'Next slide', 'mighty-press' ) }
							disabled={ current >= count - 1 || atEnd }
							onClick={ () => goTo( current + 1 ) }
						>
							<MightyIcon name="chevron-right" />
						</button>
					) }
					{ fromGroup ? (
						<>
							{ slideGroup.posts[ current ] && (
								<Button
									variant="secondary"
									size="compact"
									href={ adminUrl.editSlide(
										slideGroup.posts[ current ].id
									) }
									target="_blank"
									rel="noreferrer"
								>
									{ sprintf(
										/* translators: %d: slide number. */
										__( 'Edit slide %d', 'mighty-press' ),
										current + 1
									) }
								</Button>
							) }
							{ attributes.slideGroup > 0 && (
								<Button
									variant="tertiary"
									size="compact"
									href={ adminUrl.newSlide(
										attributes.slideGroup
									) }
									target="_blank"
									rel="noreferrer"
								>
									{ __(
										'Add slide to group',
										'mighty-press'
									) }
								</Button>
							) }
						</>
					) : (
						<Button
							variant="secondary"
							size="compact"
							onClick={ addSlide }
						>
							{ __( 'Add slide', 'mighty-press' ) }
						</Button>
					) }
					{ count > 1 && (
						<Button
							variant="tertiary"
							size="compact"
							aria-pressed={ showAll }
							onClick={ () => setShowAll( ! showAll ) }
						>
							{ showAll
								? __( 'Show one at a time', 'mighty-press' )
								: __( 'Show all slides', 'mighty-press' ) }
						</Button>
					) }
				</div>
			</div>
		</>
	);
}
